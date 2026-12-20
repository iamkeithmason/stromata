import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import type { Element, Root } from 'hast'
import { rehypeVerseLines, wrapVerseLines } from './rehype-verse-lines'

const text = (value: string) => ({ type: 'text' as const, value })
const br = (): Element => ({ type: 'element', tagName: 'br', properties: {}, children: [] })
const p = (...children: Element['children']): Element => ({ type: 'element', tagName: 'p', properties: {}, children })

describe('wrapVerseLines', () => {
  it('wraps each line of a stanza in a verse-line span and drops the breaks', () => {
    const node = p(text('Why lifts the Church'), br(), text('\nher drooping head,'), br(), text('\nAs though her evil hour were fled?'))
    assert.equal(wrapVerseLines(node), true)
    assert.equal(node.children.length, 3)
    for (const c of node.children) {
      assert.equal(c.type === 'element' && c.tagName, 'span')
      assert.deepEqual(c.type === 'element' && c.properties.className, ['verse-line'])
    }
    const second = node.children[1] as Element
    assert.deepEqual(second.children[0], text('her drooping head,'))
  })

  it('keeps inline markup inside its line', () => {
    const em: Element = { type: 'element', tagName: 'em', properties: {}, children: [text('Lord')] }
    const node = p(text('By every sign her '), em, text(' foretold,'), br(), text('\nShe sees'), br(), text('\nthe world'))
    wrapVerseLines(node)
    assert.equal((node.children[0] as Element).children.length, 3)
  })

  it('leaves prose with a single line break alone', () => {
    const node = p(text('Yours in Christ,'), br(), text('\nAugustine'))
    assert.equal(wrapVerseLines(node), false)
    assert.equal(node.children.length, 3)
  })

  it('drops an empty line left by a trailing break', () => {
    const node = p(text('one'), br(), text('\ntwo'), br(), text('\n'))
    wrapVerseLines(node)
    assert.equal(node.children.length, 2)
  })
})

describe('rehypeVerseLines in the markdown pipeline', () => {
  it('turns a stanza of hard breaks into verse lines', async () => {
    const md = 'Not surer does each tender gem,  \nSet in the stem,  \nForeshow the summer season bland,\n\nA prose paragraph.'
    const proc = unified().use(remarkParse).use(remarkGfm).use(remarkRehype)
    const tree = (await proc.run(proc.parse(md))) as Root
    rehypeVerseLines()(tree)
    const [stanza, prose] = tree.children.filter((n): n is Element => n.type === 'element')
    const lines = stanza.children.map((c) => (c as Element).children.map((t) => (t.type === 'text' ? t.value : '')).join(''))
    assert.deepEqual(lines, ['Not surer does each tender gem,', 'Set in the stem,', 'Foreshow the summer season bland,'])
    assert.equal(prose.children.length, 1)
  })
})
