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
  'Isaac', 'Homoousion', 'Son', 'Anointed', 'One', 'Christian', 'Christians', 'Christianity', 'Moses', 'Paul',
]

/** "THAT CHRIST HAS COME" → "That Christ has come". */
export function sentenceCase(s, proper = DEFAULT_PROPER) {
  const keep = new Map(proper.map(p => [p.toLowerCase(), p]))
  const words = s.trim().replace(/\s+/g, ' ').split(' ')
  return words.map((w, i) => {
    const lower = w.toLowerCase()
    const [, core, tail] = /^(.*?)((?:['’]s?)?[,.;:!?]*)$/.exec(lower)
    if (keep.has(core)) return keep.get(core) + tail
    if (keep.has(lower)) return keep.get(lower)
    return i === 0 ? lower.replace(/\p{L}/u, c => c.toUpperCase()) : lower
  }).join(' ')
}

const MEETING = /\b(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth)(?:\s+and\s+Final)?\s+Meeting\b\.?/gi

/**
 * Words the page itself treats as names: capitalised mid-sentence more often than not
 * ("Paul", "Hermogenes"), so a margin title in capitals keeps them when sentence-cased.
 */
export function namesInText(text) {
  const counts = new Map()
  for (const m of text.matchAll(/(?<=[\p{L},;:)\]"'”’] +)(\p{L}[\p{L}'’-]*)/gu)) {
    const w = m[1], key = w.toLowerCase()
    const c = counts.get(key) || { cap: 0, low: 0, form: w }
    if (/^\p{Lu}\p{Ll}/u.test(w)) { c.cap++; c.form = w } else if (/^\p{Ll}/u.test(w)) c.low++
    counts.set(key, c)
  }
  return [...counts.values()].filter(c => c.cap >= 2 && c.cap > c.low).map(c => c.form)
}

/** Split one margin note into heading lines: a meeting marker at `##`, the topic at `###`. */
export function marginHeadings(text, proper = DEFAULT_PROPER) {
  const flat = text.replace(/\s+/g, ' ').trim()
  const meetings = flat.match(MEETING) || []
  const topic = flat.replace(MEETING, ' ').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim()
  const out = meetings.map(m => `## ${sentenceCase(m.replace(/\.$/, ''))}`)
  if (topic) out.push(`### ${sentenceCase(topic, proper)}`)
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
    if (el.type === 'text') {
      // A second edition's numbers in angle brackets ("<23>", Ficker's) become ⟨23⟩, so no
      // markdown or HTML pass can read them as a tag.
      s += el.data.replace(/\s+/g, ' ').replace(/<(\d+(?:-\d+)?)>/g, '⟨$1⟩')
      return
    }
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
    if (/\bmarginnote\b/.test(cls) && ctx.marginnotes === 'note') {
      // A margin note that is a variant reading, not a title (Amphilochius: "Bonis: …").
      const n = ++ctx.noteCount
      ctx.notes.push(`[^${n}]: ${inline($, el, { ...ctx, nested: true }).trim()}`)
      s = s.replace(/\s+$/, '') + `[^${n}]`
      return
    }
    if (/\bmarginnote\b/.test(cls)) {
      ctx.headings.push(...marginHeadings($el.text(), ctx.proper))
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
 * The whole page → `[{ heading, body }]`, one per division.
 *
 * Options, because Jacobs's pages are laid out a little differently each time:
 *   - `prefaceAt`: a heading after which paragraphs belong to the first division (the Doctrina's
 *     "Translation" heading, then a title paragraph, then "BOOK I").
 *   - `startAt`: the heading where the text begins (it opens the first division).
 *   - `splitAt`: headings that open a new division (default `startAt`); `null` keeps one text.
 *   - `headingsInText`: other headings inside the text become `## …` rather than being dropped.
 *   - `marginnotes`: 'heading' (titles, the default) or 'note' (variant readings).
 * Paragraphs inside a <blockquote> are his introduction and are left out, as are paragraphs
 * matching `skip` (the "Skip ahead to" links) and the licence line (`stopAt`).
 */
export function tufteToBooks(html, {
  base, prefaceAt = null, startAt = /BOOK I\b/, splitAt, headingsInText = false, marginnotes = 'heading',
  skip = /^\s*Skip ahead to/i, stopAt = /licensed under a/i,
} = {}) {
  const split = splitAt === undefined ? startAt : splitAt
  const $ = cheerio.load(html)
  const books = []
  let current = null
  let state = 'before' // before → preface → text
  let preface = []
  const proper = [...DEFAULT_PROPER, ...namesInText($('body').text().replace(/\s+/g, ' '))]
  const ctx = { notes: [], headings: [], noteCount: 0, base, marginnotes, proper }
  const flush = () => {
    if (!current) return
    current.body = [...current.blocks, ...(ctx.notes.length ? ['', ...ctx.notes] : [])].join('\n\n').replace(/\n\n\n+/g, '\n\n').trim() + '\n'
    books.push(current)
  }
  const open = (title) => {
    if (state !== 'preface') { flush(); ctx.notes = []; ctx.noteCount = 0 }
    current = { heading: title, blocks: [...preface] }
    // In a single text whose headings are kept, the heading that opens it is one of them.
    if (headingsInText && !split) current.blocks.push(`## ${title}`)
    preface = []
    state = 'text'
  }
  $('body').find('h1, h2, h3, h4, p').each((_, el) => {
    const $el = $(el)
    if ($el.closest('blockquote').length) return
    if (/^h\d$/.test(el.name)) {
      const title = $el.text().replace(/\s+/g, ' ').trim()
      if (!title) return
      if (state === 'before' && prefaceAt?.test(title)) { state = 'preface'; return }
      if (state !== 'text' && startAt.test(title)) { open(title); return }
      if (state === 'text' && split && split.test(title)) { open(title); return }
      if (state === 'text' && headingsInText) current.blocks.push(`## ${title}`)
      return
    }
    if (state === 'before') return
    if (stopAt.test($el.text()) || skip.test($el.text())) return
    const blocks = paragraphBlocks($, el, ctx)
    if (state === 'preface') preface.push(...blocks)
    else current.blocks.push(...blocks)
  })
  flush()
  return books.map(({ heading, body }) => ({ heading, body }))
}
