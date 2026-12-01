import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkCss, checkTsx, checkTailwindConfig, rawMotionValues, stripVars } from './motion-check.mjs'

// The mutation test the guardrail asks for: a fixture with drift must fail,
// and its repaired copy must pass.
const DRIFT_CSS = `
.a:hover { opacity: .7; }
.b { transition: opacity 150ms ease; }
.c { animation: spin 2s cubic-bezier(.2,.6,.2,1) infinite; }
`
const REPAIRED_CSS = `
@media (hover: hover) and (pointer: fine) { .a:hover { opacity: .7; } }
.b { transition: opacity var(--dur-state) var(--ease-state); }
.c { animation: spin var(--dur-orbit) linear infinite; }
@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }
@keyframes spin { from { rotate: 0deg } to { rotate: 360deg } }
`

test('CSS drift is flagged, one finding per fault', () => {
  const f = checkCss(DRIFT_CSS, 'x.css')
  assert.deepEqual(f.map(x => x.rule).sort(), ['hover-unguarded', 'motion-raw-value', 'motion-raw-value'])
})

test('the repaired CSS passes', () => {
  assert.deepEqual(checkCss(REPAIRED_CSS, 'x.css'), [])
})

test('a focus selector sharing a rule with :hover still needs the guard', () => {
  const f = checkCss('.a:hover, .a:focus-visible { color: red }', 'x.css')
  assert.equal(f.length, 1)
})

test('tokens, nested fallbacks and 0s are not raw', () => {
  assert.deepEqual(rawMotionValues('transform var(--dur-sheet-out) var(--ease-sheet), visibility 0s linear var(--dur-sheet-out)'), [])
  assert.deepEqual(rawMotionValues('opacity var(--dur, 150ms) var(--ease, ease)'), [])
  assert.equal(stripVars('a var(--x, var(--y)) b'), 'a  b')
  assert.deepEqual(rawMotionValues('width 240ms linear'), ['240ms'])
})

const DRIFT_TSX = `
<span style={{ transition: 'opacity 150ms ease' }} />
<div style={{ transition: reduceMotion ? 'none'
  : open ? 'transform 460ms cubic-bezier(.32,.72,0,1)'
  : 'transform var(--dur-sheet-out) var(--ease-sheet)' }} />
<a className="transition-opacity duration-150 ease-out has-[a:hover]:-translate-y-0.5" />
el.style.transition = 'width 150ms linear'
`
const REPAIRED_TSX = `
// a comment may say ease-out or 150ms freely
<span style={{ transition: 'opacity var(--dur-state) var(--ease-state)' }} />
<div style={{ transition: reduceMotion ? 'none'
  : open ? 'transform var(--dur-sheet-in) var(--ease-sheet)'
  : 'transform var(--dur-sheet-out) var(--ease-sheet)' }} />
<a className="transition-opacity hover:opacity-70 duration-[var(--dur-press)]" />
el.style.transition = 'width var(--dur-track) var(--ease-track)'
`

test('TSX drift is flagged: inline styles, ternaries, Tailwind classes, arbitrary hover', () => {
  const rules = checkTsx(DRIFT_TSX, 'x.tsx').map(x => x.rule).sort()
  assert.deepEqual(rules, [
    'hover-unguarded',
    'motion-raw-value', 'motion-raw-value', 'motion-raw-value',
    'motion-tailwind-class', 'motion-tailwind-class',
  ])
})

test('the repaired TSX passes', () => {
  assert.deepEqual(checkTsx(REPAIRED_TSX, 'x.tsx'), [])
})

test('tailwind config must guard hover', () => {
  assert.equal(checkTailwindConfig('future: { hoverOnlyWhenSupported: true }', 't').length, 0)
  assert.equal(checkTailwindConfig('plugins: []', 't').length, 1)
})
