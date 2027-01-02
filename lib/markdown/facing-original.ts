/**
 * remark plugin: put the original-language paragraph after each English one.
 *
 * Used by AI translations (lib/ai-translations), which show their source so a reader can check it.
 * `original` holds one entry per top-level block of prose in the body (paragraphs and blockquotes,
 * in order). If an edit has split or joined a paragraph the counts no longer agree, and pairing
 * them would set the wrong Latin under the English; the whole original then goes at the end.
 */
type Node = { type: string; value?: string; children?: Node[]; data?: Record<string, unknown> }

const isProse = (n: Node) => n.type === 'paragraph' || n.type === 'blockquote'

function block(text: string, lang: string): Node {
  return {
    type: 'facingOriginal',
    data: { hName: 'section', hProperties: { className: ['facing-original'], lang } },
    children: [{ type: 'text', value: text }],
  }
}

export function remarkFacingOriginal({ original, lang }: { original: string[]; lang: string }) {
  return (tree: { children?: Node[] }) => {
    const nodes = tree.children ?? []
    if (nodes.filter(isProse).length !== original.length) {
      const firstNote = nodes.findIndex(n => n.type === 'footnoteDefinition')
      nodes.splice(firstNote < 0 ? nodes.length : firstNote, 0, ...original.map(t => block(t, lang)))
      return
    }
    let i = 0
    tree.children = nodes.flatMap(n => (isProse(n) ? [n, block(original[i++], lang)] : [n]))
  }
}
