/**
 * tufte-html.mjs — the judgement half of `scripts/ingestion/tufte-to-markdown.mjs`.
 *
 * Andrew S. Jacobs publishes his translations (andrewjacobs.org/translations/) as Tufte-CSS pages:
 * each note is a `<span class="sidenote">` after a `margin-toggle sidenote-number` label, and his
 * own section titles sit in `<span class="marginnote">`. This turns one page into markdown that
 * Stromata's reader already understands:
 *   - a sidenote becomes a translator's note, `[^n]` in the text and `[^n]: …` at the end, so it
 *     shows in the margin from 1280px and as a popover below that (lib/markdown/rehype-notes.ts);
 *   - a margin title becomes a heading where it stands: a "… Meeting" marker a `##`, a topic a
 *     `###`, with the translator's capitals turned to sentence case (`properNouns` keeps names);
 *   - a paragraph number at the start of a line is escaped (`43\.`), so it is not read as a list.
 * Pure: takes HTML, returns strings. Unit-tested in tufte-html.test.mjs.
 */
import * as cheerio from 'cheerio'

/** Upper-case words that stay capitalised when a margin title is sentence-cased. */
export const DEFAULT_PROPER = [
  'Christ', "Christ's", 'God', "God's", 'Jacob', "Jacob's", 'Justus', "Justus's", 'Mary', "Mary's",
  'Judah', 'Joseph', 'Rome', 'Daniel', "Daniel's", 'Hermolaos', 'Trinity', 'Jews', 'Jewish', 'Jew',
  'Synagogue', 'Cross', 'Hebrews', 'East', 'Anti-Christ', 'New', 'Covenant', 'Old', 'Law', 'Word',
  'Isaac', 'Homoousion', 'Son', 'Anointed', 'One',
]

/** "THAT CHRIST HAS COME" → "That Christ has come". */
export function sentenceCase(s, proper = DEFAULT_PROPER) {
  const keep = new Map(proper.map(p => [p.toLowerCase(), p]))
  const words = s.trim().replace(/\s+/g, ' ').split(' ')
  return words.map((w, i) => {
    const lower = w.toLowerCase()
    const [, core, tail] = /^(.*?)([,.;:!?]*)$/.exec(lower)
    if (keep.has(core)) return keep.get(core) + tail
    return i === 0 ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower
  }).join(' ')
}

const MEETING = /\b(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth)(?:\s+and\s+Final)?\s+Meeting\b\.?/gi

/** Split one margin note into heading lines: a meeting marker at `##`, the topic at `###`. */
export function marginHeadings(text) {
  const flat = text.replace(/\s+/g, ' ').trim()
  const meetings = flat.match(MEETING) || []
  const topic = flat.replace(MEETING, ' ').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim()
  const out = meetings.map(m => `## ${sentenceCase(m.replace(/\.$/, ''))}`)
  if (topic) out.push(`### ${sentenceCase(topic)}`)
  return out
}

function abs(href, base) {
  if (!href || href.startsWith('#')) return null
  try { return new URL(href, base).toString() } catch { return null }
}

/** Inline HTML → markdown, collecting sidenotes and margin titles as it goes. */
function inline($, node, ctx) {
  let s = ''
  $(node).contents().each((_, el) => {
    if (el.type === 'text') { s += el.data.replace(/\s+/g, ' '); return }
    if (el.type !== 'tag') return
    const $el = $(el)
    const cls = $el.attr('class') || ''
    if (el.name === 'label' || el.name === 'input') return
    if (/\bsidenote\b/.test(cls)) {
      const n = ++ctx.noteCount
      ctx.notes.push(`[^${n}]: ${inline($, el, { ...ctx, nested: true }).trim()}`)
      s = s.replace(/\s+$/, '') + `[^${n}]`
      return
    }
    if (/\bmarginnote\b/.test(cls)) {
      ctx.headings.push(...marginHeadings($el.text()))
      s += '\u0000' // where the heading stood; the paragraph splits here
      return
    }
    const italic = el.name === 'em' || el.name === 'i'
    const inner = inline($, el, italic ? { ...ctx, italic: true } : ctx)
    // Keep the spaces at either edge outside the markers, so "ground* [207]*and" cannot happen.
    const wrap = (mark) => {
      const t = inner.trim()
      if (!t) return inner
      return (/^\s/.test(inner) ? ' ' : '') + mark + t + mark + (/\s$/.test(inner) ? ' ' : '')
    }
    // Italic inside italic (an <i> in an <em> quotation) adds no marker: "*… *slack**" breaks.
    if (italic) s += ctx.italic ? inner : wrap('*')
    else if (el.name === 'strong' || el.name === 'b') s += wrap('**')
    else if (el.name === 'a') {
      const url = abs($el.attr('href'), ctx.base)
      s += url && inner.trim() ? `[${inner.trim()}](${url})` : inner
    } else if (el.name === 'br') s += ' '
    else s += inner
  })
  return s
}

/** A paragraph's markdown, split where margin titles stood. */
export function paragraphBlocks($, p, ctx) {
  const before = ctx.headings.length
  const raw = inline($, p, ctx)
  const heads = ctx.headings.splice(before)
  const pieces = raw.split('\u0000').map(p => p.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim())
  // A paragraph number or page marker standing alone before a title ("1." or "[137]") moves
  // below the title, onto the text it numbers.
  for (let i = 0; i < pieces.length - 1; i++) {
    if (/^(?:\d+\.|\[\d+(?:-\d+)?\]|\s)*$/.test(pieces[i]) && pieces[i]) {
      pieces[i + 1] = `${pieces[i]} ${pieces[i + 1]}`.trim()
      pieces[i] = ''
    }
  }
  const blocks = []
  pieces.forEach((t, i) => {
    if (i > 0 && heads.length) blocks.push(...heads.splice(0, heads.length))
    if (t) blocks.push(t.replace(/^(\d+)\.(\s|$)/, '$1\\.$2'))
  })
  return blocks
}

/**
 * The whole page → `[{ heading, body }]`, one per `<h3>` division after `startAfter`.
 * Paragraphs matching `skip` are dropped (the page's own "Skip ahead to" links).
 */
export function tufteToBooks(html, { base, startAt = /BOOK I\b/, skip = /^\s*Skip ahead to/i, stopAt = /licensed under a/i } = {}) {
  const $ = cheerio.load(html)
  const books = []
  let current = null
  let started = false
  let preface = []
  const ctx = { notes: [], headings: [], noteCount: 0, base }
  const flush = () => { if (current) { current.body = [...current.blocks, ...(ctx.notes.length ? ['', ...ctx.notes] : [])].join('\n\n').replace(/\n\n\n+/g, '\n\n').trim() + '\n'; books.push(current) } }
  $('body').find('h3, p').each((_, el) => {
    const $el = $(el)
    if (el.name === 'h3') {
      const title = $el.text().replace(/\s+/g, ' ').trim()
      if (/^Translation$/i.test(title)) { started = 'preface'; return }
      if (!started) return
      if (startAt.test(title) || started === true) {
        if (started !== 'preface') { flush(); ctx.notes = []; ctx.noteCount = 0 }
        current = { heading: title, blocks: [] }
        if (started === 'preface') { current.blocks.push(...preface); preface = [] }
        started = true
      }
      return
    }
    if (!started) return
    if (stopAt.test($el.text())) return
    if (skip.test($el.text())) return
    const blocks = paragraphBlocks($, el, ctx)
    if (started === 'preface') preface.push(...blocks)
    else if (current) current.blocks.push(...blocks)
  })
  flush()
  return books.map(({ heading, body }) => ({ heading, body }))
}
