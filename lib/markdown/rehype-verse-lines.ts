/**
 * rehype plugin: give each line of verse its own box, so a line too long for a
 * phone's measure turns over with a hanging indent instead of starting again at
 * the margin, where it reads as a new line of the poem.
 *
 * Verse reaches the reader as one paragraph whose lines are hard breaks (<br>).
 * CSS cannot indent "every line after a <br>", so this wraps each run between
 * breaks in <span class="verse-line"> and drops the breaks; the stylesheet gives
 * the span `display: block` with a negative text-indent. A paragraph with a
 * single break (a letter's closing, an address) is left as it is.
 *
 * Runs server-side with the other MarkdownBody plugins, so it costs nothing in
 * the browser and the page stays cached.
 */
import type { Element, ElementContent, Root } from 'hast'

/** Fewer breaks than this and the paragraph is prose with a line break, not verse. */
const MIN_BREAKS = 2

function isBreak(node: ElementContent): boolean {
  return node.type === 'element' && node.tagName === 'br'
}

function isBlank(nodes: ElementContent[]): boolean {
  return nodes.every((n) => n.type === 'text' && !n.value.trim())
}

/** Wrap the lines of one <p> in verse-line spans, if it has enough breaks. */
export function wrapVerseLines(p: Element): boolean {
  const breaks = p.children.filter(isBreak).length
  if (breaks < MIN_BREAKS) return false
  const lines: ElementContent[][] = [[]]
  for (const child of p.children) {
    if (isBreak(child)) lines.push([])
    else lines[lines.length - 1].push(child)
  }
  p.children = lines
    .map((line) => {
      // The newline remark leaves after each <br> would otherwise open every line with a space.
      const first = line[0]
      if (first?.type === 'text') first.value = first.value.replace(/^\n+/, '')
      return line
    })
    .filter((line) => !isBlank(line))
    .map((line): Element => ({
      type: 'element',
      tagName: 'span',
      properties: { className: ['verse-line'] },
      children: line,
    }))
  return true
}

function walk(node: Root | Element): void {
  for (const child of node.children) {
    if (child.type !== 'element') continue
    if (child.tagName === 'p') wrapVerseLines(child)
    else walk(child)
  }
}

export function rehypeVerseLines() {
  return (tree: Root) => walk(tree)
}
