/**
 * rehype plugin: wrap scripture references in the rendered text with a marker
 * span carrying the reference label and its KJV verse text, for the reader to
 * turn into a tooltip.
 *
 * Runs server-side (inside MarkdownBody, a server component), so both the parser
 * and the ~4 MB KJV table stay off the client — only the handful of verses
 * actually present on the page cross the wire, inlined into the marker spans.
 *
 * Only references whose text resolves (single verses and same-chapter ranges in
 * the 66-book canon) are wrapped; whole-chapter and apocryphal references are
 * left as plain text, so a wrapped reference always has something to show.
 * Text inside headings, links, and code is skipped.
 */
import { parseReferences } from './parse'
import { resolveVerseText } from './verses'

interface HastText {
  type: 'text'
  value: string
}
interface HastElement {
  type: 'element'
  tagName: string
  properties?: Record<string, unknown>
  children: HastNode[]
}
type HastNode = HastText | HastElement | { type: string; children?: HastNode[] }

const SKIP_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'code', 'pre', 'a'])

// Inline formatting that a reference may straddle. Older editions italicise the
// book and set the numbers in roman type ("*Romans* xiii 11", "*Mat*. 22. 21"),
// so the book and its chapter land in different text nodes and neither parses
// alone. A run of plain text and these elements is parsed as one string.
const INLINE_TAGS = new Set(['em', 'i', 'strong', 'b'])

interface Segment {
  node: HastText | HastElement
  /** The formatting element to re-create around a slice, or null for bare text. */
  wrapper: HastElement | null
  text: string
  start: number
  end: number
}

/** An inline formatting element holding nothing but text, e.g. `<em>Romans</em>`. */
function isInlineLeaf(node: HastNode): node is HastElement {
  if (node.type !== 'element') return false
  const el = node as HastElement
  return INLINE_TAGS.has(el.tagName) && el.children.length > 0 && el.children.every((c) => c.type === 'text')
}

function segmentText(node: HastText | HastElement): string {
  return node.type === 'text' ? node.value : node.children.map((c) => (c as HastText).value).join('')
}

/** The nodes covering [from, to) of a run, re-creating formatting around partial slices. */
function sliceRun(segments: Segment[], from: number, to: number): HastNode[] {
  const out: HastNode[] = []
  for (const seg of segments) {
    if (seg.end <= from || seg.start >= to) continue
    const a = Math.max(from, seg.start)
    const b = Math.min(to, seg.end)
    if (a === seg.start && b === seg.end) {
      out.push(seg.node)
      continue
    }
    const value = seg.text.slice(a - seg.start, b - seg.start)
    if (!seg.wrapper) out.push({ type: 'text', value })
    else out.push({ ...seg.wrapper, children: [{ type: 'text', value }] })
  }
  return out
}

/**
 * Wrap the references in a run of inline nodes. Returns the replacement nodes,
 * or null when nothing in the run was wrapped (the run is then left untouched).
 */
function annotateRun(run: Array<HastText | HastElement>): HastNode[] | null {
  const segments: Segment[] = []
  let text = ''
  for (const node of run) {
    const value = segmentText(node)
    // "*of God*Romans 8:19": with nothing between the two, the parser sees
    // "GodRomans". A space between them belongs to no segment, so it is never
    // copied into the output.
    if (/[\p{L}\d]$/u.test(text) && /^[\p{L}\d]/u.test(value)) text += ' '
    segments.push({ node, wrapper: node.type === 'element' ? node : null, text: value, start: text.length, end: text.length + value.length })
    text += value
  }

  const refs = parseReferences(text)
  if (refs.length === 0) return null

  const out: HastNode[] = []
  let cursor = 0
  let wrapped = false
  for (const ref of refs) {
    if (ref.index < cursor) continue // overlaps a reference already consumed
    const resolved = resolveVerseText(ref)
    if (!resolved) continue

    // "Matthew 4:21-22 *a third*": the parser reads "22 a" as half a verse.
    // A letter that opens the next formatting element is prose, not a verse part.
    let endIndex = ref.endIndex
    const tail = /\s+\p{L}$/u.exec(text.slice(ref.index, endIndex))
    if (tail && segments.some((seg) => seg.wrapper && seg.start === endIndex - 1)) endIndex -= tail[0].length

    if (ref.index > cursor) out.push(...sliceRun(segments, cursor, ref.index))
    out.push({
      type: 'element',
      tagName: 'span',
      properties: {
        className: ['scripture-ref'],
        dataReference: resolved.reference,
        dataVerse: resolved.text,
      },
      children: sliceRun(segments, ref.index, endIndex),
    })
    cursor = endIndex
    wrapped = true
  }

  if (!wrapped) return null
  if (cursor < text.length) out.push(...sliceRun(segments, cursor, text.length))
  return out
}

function walk(node: HastNode, skip: boolean): void {
  const children = (node as HastElement).children
  if (!children) return

  if (skip) {
    for (const child of children) {
      if (child.type === 'element') walk(child, true)
    }
    return
  }

  const next: HastNode[] = []
  let run: Array<HastText | HastElement> = []
  const flush = () => {
    if (run.length === 0) return
    const replacement = annotateRun(run)
    if (replacement) next.push(...replacement)
    else next.push(...run)
    run = []
  }

  for (const child of children) {
    if (child.type === 'text' || isInlineLeaf(child)) {
      run.push(child as HastText | HastElement)
      continue
    }
    flush()
    if (child.type === 'element') {
      const el = child as HastElement
      walk(el, SKIP_TAGS.has(el.tagName))
    } else {
      walk(child, false)
    }
    next.push(child)
  }
  flush()

  children.splice(0, children.length, ...next)
}

/** rehype plugin entry point. */
export function rehypeScripture() {
  return (tree: HastNode): void => walk(tree, false)
}
