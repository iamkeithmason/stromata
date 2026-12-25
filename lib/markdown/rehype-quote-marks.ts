/**
 * rehype plugin: mark the approved quotable passages inside a text with a soft
 * gold underline (Keith chose the look on 22 Dec 2026), so a reader who meets a
 * line on /today or elsewhere can find it again, and a reader skimming the text
 * sees where its best lines are.
 *
 * The passages are matched word by word, ignoring the punctuation and spacing
 * between words, because smart punctuation, verse-line spans and markdown
 * emphasis all change what sits between the words in the rendered tree. A
 * passage that spans several text nodes (a word in italics, a verse line) is
 * marked piece by piece, one <mark> per text node, so no element is ever split
 * or reparented. A passage not found is skipped: the text is never changed.
 *
 * Runs server-side with the other MarkdownBody plugins, so the marks are in
 * the cached page and cost nothing in the browser.
 */
import type { Element, ElementContent, Root, Text } from 'hast'

export type QuoteMarkOptions = { quotes?: string[] }

const WORD = /[\p{L}\p{N}]+/gu
const TRAILING = /^[.,;:!?'"’”)\]]+/u

/** Footnote markers and the notes themselves are not part of the passage. */
function skip(el: Element): boolean {
  const p = el.properties ?? {}
  const cls = Array.isArray(p.className) ? p.className.map(String) : []
  return el.tagName === 'sup' || el.tagName === 'button' || p.dataNoteRef !== undefined || p.dataNote !== undefined ||
    p.dataFootnotes !== undefined || cls.includes('footnotes') || cls.includes('note-body')
}

type Slot = { node: Text; parent: Element | Root; start: number }

function collect(node: Element | Root, slots: Slot[], flat: { text: string }): void {
  for (const child of node.children) {
    if (child.type === 'text') {
      slots.push({ node: child, parent: node, start: flat.text.length })
      flat.text += child.value
    } else if (child.type === 'element' && !skip(child)) {
      collect(child, slots, flat)
    }
  }
}

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Where `quote` sits in `text`, as [start, end), or null. Exported for tests. */
export function findQuote(text: string, quote: string): [number, number] | null {
  const words = quote.match(WORD)
  if (!words || words.length < 3) return null
  const re = new RegExp('(?<![\\p{L}\\p{N}])' + words.map(escape).join('[^\\p{L}\\p{N}]*') + '(?![\\p{L}\\p{N}])', 'u')
  const m = re.exec(text)
  if (!m) return null
  let start = m.index
  let end = m.index + m[0].length
  // Keep the opening punctuation the passage itself starts with (a quotation mark).
  const head = quote.slice(0, quote.indexOf(words[0])).trim()
  if (head) {
    const before = text.slice(Math.max(0, start - head.length), start)
    const lead = /["'“‘(\[]+$/u.exec(before)
    if (lead) start -= lead[0].length
  }
  // Keep the closing punctuation the passage itself ends with.
  const tail = quote.slice(quote.lastIndexOf(words[words.length - 1]) + words[words.length - 1].length).trim()
  if (tail) {
    const t = TRAILING.exec(text.slice(end))
    if (t) end += Math.min(t[0].length, tail.length)
  }
  return [start, end]
}

/** The visually hidden line on the text page that says what the marks are (app/texts/[slug]/page.tsx). */
export const QUOTE_MARK_KEY_ID = 'quote-mark-key'

function mark(value: string, n: number, first: boolean): Element {
  const properties: Element['properties'] = { className: ['quote-mark'], dataQuote: n, ariaDescribedBy: QUOTE_MARK_KEY_ID }
  if (first) properties.id = `quote-${n}`
  return { type: 'element', tagName: 'mark', properties, children: [{ type: 'text', value }] }
}

export function rehypeQuoteMarks(options: QuoteMarkOptions = {}) {
  const quotes = options.quotes ?? []
  return (tree: Root) => {
    if (!quotes.length) return
    const slots: Slot[] = []
    const flat = { text: '' }
    collect(tree, slots, flat)

    const ranges: [number, number, number][] = []
    quotes.forEach((q, n) => {
      const r = findQuote(flat.text, q)
      if (r && !ranges.some(([a, b]) => r[0] < b && a < r[1])) ranges.push([r[0], r[1], n + 1])
    })
    if (!ranges.length) return

    const opened = new Set<number>()
    for (const { node, parent, start } of slots) {
      const end = start + node.value.length
      const hits = ranges.filter(([a, b]) => a < end && start < b).sort((x, y) => x[0] - y[0])
      if (!hits.length) continue
      const pieces: ElementContent[] = []
      let pos = 0
      for (const [a, b, n] of hits) {
        const from = Math.max(a - start, 0)
        const to = Math.min(b - start, node.value.length)
        if (from > pos) pieces.push({ type: 'text', value: node.value.slice(pos, from) })
        if (to > from && node.value.slice(from, to).trim()) {
          pieces.push(mark(node.value.slice(from, to), n, !opened.has(n)))
          opened.add(n)
        }
        else if (to > from) pieces.push({ type: 'text', value: node.value.slice(from, to) })
        pos = Math.max(pos, to)
      }
      if (pos < node.value.length) pieces.push({ type: 'text', value: node.value.slice(pos) })
      const i = parent.children.indexOf(node as ElementContent)
      if (i >= 0) (parent.children as ElementContent[]).splice(i, 1, ...pieces)
    }
  }
}
