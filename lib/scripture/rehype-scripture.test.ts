/**
 * Tests for the rehype pass that wraps scripture references in the reader,
 * run through the same markdown → hast pipeline the reader uses.
 *
 * Run: npx tsx --test lib/scripture/rehype-scripture.test.ts
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'

import { rehypeScripture } from './rehype-scripture'

interface Node {
  type: string
  tagName?: string
  value?: string
  properties?: Record<string, unknown>
  children?: Node[]
}

async function render(markdown: string): Promise<Node> {
  const processor = unified().use(remarkParse).use(remarkRehype).use(rehypeScripture)
  return (await processor.run(processor.parse(markdown))) as Node
}

function textOf(node: Node): string {
  if (node.type === 'text') return node.value ?? ''
  return (node.children ?? []).map(textOf).join('')
}

/** Every wrapped reference, as [the reference label, the text it covers]. */
function wrapped(node: Node, out: Array<[string, string]> = []): Array<[string, string]> {
  if (node.type === 'element' && node.properties?.dataReference) {
    out.push([String(node.properties.dataReference), textOf(node)])
    return out
  }
  for (const c of node.children ?? []) wrapped(c, out)
  return out
}

test('wraps a plain reference, as before', async () => {
  const tree = await render('As it says in John 3:16, God so loved the world.')
  assert.deepEqual(wrapped(tree).map(([, t]) => t), ['John 3:16'])
})

test('wraps a reference whose book is italic and numbers roman (Keble, Advent Sunday)', async () => {
  const tree = await render(
    '> Now it is high time to awake out of sleep: for now is our salvation nearer than when we believed.—*Romans* xiii 11.'
  )
  const refs = wrapped(tree)
  assert.equal(refs.length, 1)
  assert.equal(refs[0][1], 'Romans xiii 11')
  assert.match(refs[0][0], /Romans 13:11/)
  // The reader still sees every character, and the book stays italic.
  assert.match(textOf(tree), /believed\.—Romans xiii 11\.$/m)
  const em = JSON.stringify(tree).match(/"tagName":"em","properties":\{\},"children":\[\{"type":"text","value":"Romans"/)
  assert.ok(em, 'the italic book name is kept')
})

test('wraps "*St. Luke* xi. 28." and "*Lament*. iii. 22, 23."', async () => {
  const tree = await render('Blessed are they.—*St. Luke* xi. 28.\n\nHis compassions fail not.—*Lament*. iii. 22, 23.')
  const refs = wrapped(tree)
  assert.deepEqual(refs.map(([, t]) => t), ['St. Luke xi. 28', 'Lament. iii. 22, 23'])
})

test('wraps an italic abbreviation followed by arabic numbers ("*Mat*. 22. 21")', async () => {
  const tree = await render('Render therefore unto Caesar (*Mat*. 22. 21).')
  assert.deepEqual(wrapped(tree).map(([, t]) => t), ['Mat. 22. 21'])
})

test('leaves italic words that are not books alone', async () => {
  const tree = await render('As *Socrates* ii. 4 says, and *Paul* i. 3.')
  assert.deepEqual(wrapped(tree), [])
})

test('still skips headings and links', async () => {
  const tree = await render('## Romans 8:28\n\n[John 3:16](https://example.com)')
  assert.deepEqual(wrapped(tree), [])
})

test('a reference at the very end of a paragraph covers its own text (Keble, "*Acts* vii. 55")', async () => {
  const tree = await render('and saw the glory of God. *Acts* vii. 55')
  assert.deepEqual(wrapped(tree).map(([, t]) => t), ['Acts vii. 55'])
})

test('"1 St. John" is 1 John, not John', async () => {
  const tree = await render('love one another.—*1 St. John* iii. 14.')
  assert.match(wrapped(tree)[0][0], /^1 John 3:14/)
})

test('does not swallow the first letter of a following italic phrase', async () => {
  const tree = await render('the craft by which he gained his living; Matthew 4:21-22 *a third*, who disdained')
  assert.deepEqual(wrapped(tree).map(([, t]) => t), ['Matthew 4:21-22'])
})

test('finds a reference set hard against a preceding italic phrase', async () => {
  const tree = await render('when likewise *the manifestation of the children of God*Romans 8:19 shall have')
  assert.deepEqual(wrapped(tree).map(([, t]) => t), ['Romans 8:19'])
  assert.match(textOf(tree), /of GodRomans 8:19 shall/)
})
