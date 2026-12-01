/**
 * Tests for rehypeNotes, against the hast remark-gfm actually produces (unified + remark-rehype,
 * the same pipeline react-markdown runs), so a change in gfm's footnote markup fails here rather
 * than silently putting the endnotes back at the foot of the page.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import type { Element, Root, RootContent } from 'hast'
import { hasFootnotes, noteKind, rehypeNotes } from './rehype-notes'

function render(md: string): Root {
  const proc = unified().use(remarkParse).use(remarkGfm).use(remarkRehype)
  const tree = proc.runSync(proc.parse(md)) as Root
  rehypeNotes()(tree)
  return tree
}

function all(tree: Root | Element, pred: (e: Element) => boolean, out: Element[] = []): Element[] {
  for (const c of tree.children as RootContent[]) {
    if (c.type !== 'element') continue
    if (pred(c)) out.push(c)
    all(c, pred, out)
  }
  return out
}
const text = (e: Element | RootContent): string =>
  e.type === 'text' ? e.value : 'children' in e ? (e.children as RootContent[]).map(text).join('') : ''

// From On the Priesthood, Book I (Stephens, NPNF I/9).
const BODY = [
  'We were engaged in the same studies, and employed the same teachers.[^1] We had the same eagerness.',
  '',
  'But when it became our duty to pursue the blessed life of monks, and the true philosophy,[^2] our balance was no longer even.',
  '',
  '[^1]: Androgathius in philosophy, Libanius in rhetoric.',
  '[^2]: An expression frequently employed by St. Chrysostom in the sense of a life of religious contemplation and study.',
].join('\n')

test('drops the endnotes section', () => {
  const tree = render(BODY)
  assert.equal(all(tree, e => e.tagName === 'section').length, 0)
  assert.equal(all(tree, e => e.tagName === 'ol').length, 0)
})

test('puts each note right after its marker, in the same paragraph', () => {
  const tree = render(BODY)
  const paras = all(tree, e => e.tagName === 'p')
  assert.equal(paras.length, 2)
  const kids = paras[0].children.filter((c): c is Element => c.type === 'element')
  assert.equal(kids[0].tagName, 'sup')
  assert.equal(kids[0].properties.dataNoteRef, 'note-1')
  assert.equal(kids[0].properties.dataNoteNum, '1')
  assert.equal(kids[1].tagName, 'span')
  assert.equal(kids[1].properties.dataNote, 'note-1')
  assert.equal(text(kids[1]), 'Androgathius in philosophy, Libanius in rhetoric.')
  // The text after the marker is untouched.
  assert.match(text(paras[0]), /teachers\.1Androgathius.* We had the same eagerness\.$/)
})

test('a note has no <p> inside it and no back-link', () => {
  const tree = render(BODY)
  const notes = all(tree, e => e.properties?.dataNote !== undefined)
  assert.equal(notes.length, 2)
  for (const n of notes) {
    assert.equal(all(n, e => e.tagName === 'p').length, 0)
    assert.equal(all(n, e => e.tagName === 'a').length, 0)
    assert.ok(!text(n).includes('↩'))
  }
})

test('a note of two paragraphs keeps both, as spans', () => {
  const tree = render('Text.[^1]\n\n[^1]: First paragraph.\n\n    Second paragraph.')
  const [note] = all(tree, e => e.properties?.dataNote !== undefined)
  const paras = all(note, e => (e.properties?.className as string[] | undefined)?.includes('note-para') ?? false)
  assert.deepEqual(paras.map(text), ['First paragraph.', 'Second paragraph.'])
})

test("an ed-prefixed note is the editor's", () => {
  const tree = render('Text.[^ed1] More.[^1]\n\n[^ed1]: Ours.\n[^1]: The translator’s.')
  const notes = all(tree, e => e.properties?.dataNote !== undefined)
  assert.deepEqual(notes.map(n => n.properties.dataNoteKind), ['editor', 'translator'])
  assert.equal(noteKind('ed2'), 'editor')
  assert.equal(noteKind('12'), 'translator')
})

test('a note referred to twice appears once, and both markers point at it', () => {
  const tree = render('One.[^1] Two.[^1]\n\n[^1]: Shared.')
  assert.equal(all(tree, e => e.properties?.dataNote !== undefined).length, 1)
  const refs = all(tree, e => e.properties?.dataNoteRef !== undefined)
  assert.deepEqual(refs.map(r => r.properties.dataNoteRef), ['note-1', 'note-1'])
})

test('a body without notes is left alone', () => {
  const tree = render('Plain text with [a link](https://example.org) and brackets [1].')
  assert.equal(all(tree, e => e.tagName === 'sup').length, 0)
  assert.equal(all(tree, e => e.properties?.dataNote !== undefined).length, 0)
})

test('idPrefix keeps two bodies on one page apart', () => {
  const proc = unified().use(remarkParse).use(remarkGfm).use(remarkRehype)
  const tree = proc.runSync(proc.parse(BODY)) as Root
  rehypeNotes({ idPrefix: 'intro-note' })(tree)
  assert.equal(all(tree, e => e.properties?.dataNote !== undefined)[0].properties.dataNote, 'intro-note-1')
})

test('hasFootnotes sees references, not a definition alone or a plain bracket', () => {
  assert.ok(hasFootnotes(BODY))
  assert.ok(!hasFootnotes('Text [1] and [^ not a note].'))
  assert.ok(!hasFootnotes('[^1]: a stray definition'))
})
