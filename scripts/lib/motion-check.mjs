/**
 * motion-check — the judgement half of scripts/check-motion.mjs.
 *
 * Three invariants from the design guardrails (1 Dec 2026), checked in source:
 *
 *   1. Every `:hover` rule in CSS sits inside `@media (hover: hover)`, so a tap
 *      on a phone never leaves a hover state behind. Tailwind's `hover:` is
 *      guarded by `future.hoverOnlyWhenSupported` in tailwind.config.ts, which
 *      this also checks; an arbitrary variant such as `has-[a:hover]:` is not
 *      covered by that setting, so it is flagged.
 *   2. Every duration and easing in a transition or animation is a token
 *      (`var(--dur-…)`, `var(--ease-…)`), in CSS, in inline `style` props and in
 *      `.style.transition =` assignments. `0s`, `0.01ms` (the reduced-motion
 *      reset) and `linear` (constant speed, not a curve) are allowed.
 *   3. No Tailwind `duration-150` / `ease-out` style classes: plain `transition`
 *      already takes the state-change token, and another purpose is named with
 *      an arbitrary value, `duration-[var(--dur-press)]`.
 *
 * Pure: each function takes source text and returns findings
 * `{ file, line, rule, text }`, so the tests can prove the check fails on a
 * fixture with drift and passes on its repaired copy.
 */
import postcss from 'postcss'

const MOTION_PROPS = /^(transition|transition-duration|transition-timing-function|transition-delay|animation|animation-duration|animation-timing-function|animation-delay)$/
const ALLOWED_TIMES = new Set(['0s', '0ms', '0.01ms'])

/** Remove every `var(...)`, including nested ones, so only raw text is left. */
export function stripVars(value) {
  let out = ''
  let depth = 0
  for (let i = 0; i < value.length; i++) {
    if (depth === 0 && value.startsWith('var(', i)) { depth = 1; i += 3; continue }
    if (depth > 0) {
      if (value[i] === '(') depth++
      else if (value[i] === ')') depth--
      continue
    }
    out += value[i]
  }
  return out
}

/** Raw durations and easings left in a motion value once tokens are removed. */
export function rawMotionValues(value) {
  const raw = stripVars(value)
  const found = []
  for (const m of raw.matchAll(/(?<![\w.-])(\d*\.?\d+)(ms|s)\b/g)) {
    if (!ALLOWED_TIMES.has(m[0])) found.push(m[0])
  }
  for (const m of raw.matchAll(/\b(cubic-bezier\([^)]*\)|steps\([^)]*\)|ease-in-out|ease-in|ease-out|ease)\b/g)) {
    found.push(m[1])
  }
  return found
}

function insideHoverMedia(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (p.type === 'atrule' && p.name === 'media' && /hover\s*:\s*hover/.test(p.params)) return true
  }
  return false
}

function inKeyframes(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (p.type === 'atrule' && /keyframes$/.test(p.name)) return true
  }
  return false
}

export function checkCss(source, file) {
  const findings = []
  const root = postcss.parse(source, { from: file })
  root.walkRules(rule => {
    if (inKeyframes(rule)) return
    const hovers = rule.selectors.filter(s => s.includes(':hover'))
    if (hovers.length && !insideHoverMedia(rule)) {
      findings.push({ file, line: rule.source.start.line, rule: 'hover-unguarded', text: hovers.join(', ') })
    }
  })
  root.walkDecls(decl => {
    if (!MOTION_PROPS.test(decl.prop)) return
    const raw = rawMotionValues(decl.value)
    if (raw.length) {
      findings.push({ file, line: decl.source.start.line, rule: 'motion-raw-value', text: `${decl.prop}: ${decl.value} (raw: ${raw.join(', ')})` })
    }
  })
  return findings
}

const STYLE_MOTION = /\b(transition|animation|transitionDuration|transitionTimingFunction|animationDuration|animationTimingFunction)\s*[:=]\s*(.+)$/

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length
}

/** Every string a JSX className is built from: "…", '…' and `…` (template). */
function classStrings(source) {
  const out = []
  const re = /className=(?:"([^"]*)"|'([^']*)'|\{`([^`]*)`\})/g
  for (const m of source.matchAll(re)) out.push({ text: m[1] ?? m[2] ?? m[3], index: m.index })
  return out
}

export function checkTsx(source, file) {
  const findings = []
  const lines = source.split('\n')
  lines.forEach((line, i) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('{/*')) return
    let m = line.match(STYLE_MOTION)
    if (!m) return
    // A ternary split over lines (`? 'a'` / `: 'b'`) belongs to this property.
    let rest = m[2]
    for (let j = i + 1; j < lines.length && /^\s*[?:]/.test(lines[j]); j++) rest += ' ' + lines[j].trim()
    m = [m[0], m[1], rest]
    // Only string values: every quoted or template literal after the property
    // (a ternary has two). Template holes are code, not CSS, so drop them.
    const literals = [...m[2].matchAll(/(['"`])(.*?)\1/g)].map(l => l[2])
    if (!literals.length) return
    const raw = literals.flatMap(l => rawMotionValues(l.replace(/\$\{[^}]*\}/g, '')))
    if (raw.length) {
      findings.push({ file, line: i + 1, rule: 'motion-raw-value', text: `${m[1]}: ${trimmed} (raw: ${raw.join(', ')})` })
    }
  })
  for (const { text, index } of classStrings(source)) {
    for (const cls of text.split(/\s+/)) {
      if (/^(?:[\w-]+:)*(duration|delay)-\d+$/.test(cls) || /^(?:[\w-]+:)*ease-(in|out|in-out|linear)$/.test(cls)) {
        findings.push({ file, line: lineOf(source, index), rule: 'motion-tailwind-class', text: cls })
      }
      if (/\[[^\]]*:hover[^\]]*\]:/.test(cls)) {
        findings.push({ file, line: lineOf(source, index), rule: 'hover-unguarded', text: cls })
      }
    }
  }
  return findings
}

export function checkTailwindConfig(source, file) {
  return /hoverOnlyWhenSupported\s*:\s*true/.test(source)
    ? []
    : [{ file, line: 1, rule: 'hover-unguarded', text: 'tailwind.config must set future.hoverOnlyWhenSupported: true' }]
}
