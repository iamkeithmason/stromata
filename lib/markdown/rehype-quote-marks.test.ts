import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Element, Root } from 'hast'
import { findQuote, rehypeQuoteMarks } from './rehype-quote-marks'

const p = (...children: Element['children']): Element => ({ type: 'element', tagName: 'p', properties: {}, children })
const t = (value: string) => ({ type: 'text' as const, value })
const em = (value: string): Element => ({ type: 'element', tagName: 'em', properties: {}, children: [t(value)] })

function marked(tree: Root): string[] {
  const out: string[] = []
  const walk = (n: Root | Element) => n.children.forEach((c) => {
    if (c.type === 'element' && c.tagName === 'mark') out.push((c.children[0] as { value: string }).value)
    else if (c.type === 'element') walk(c)
  })
  walk(tree)
  return out
}

test('finds a passage across smart quotes and dashes, keeping its closing stop', () => {
  const text = 'He said, “Your children have souls,” and so on. Then more.'
  const r = findQuote(text, '"Your children have souls," and so on.')
  assert.ok(r)
  assert.equal(text.slice(r[0], r[1]), '“Your children have souls,” and so on.')
})

test('a passage not in the text, or too short, is left alone', () => {
  assert.equal(findQuote('Grace and peace.', 'Mercy and truth are met'), null)
  assert.equal(findQuote('Grace and peace.', 'Grace and'), null)
})

test('marks a passage that runs through italics, one mark per text node', () => {
  const tree: Root = { type: 'root', children: [p(t('First, '), t('it is '), em('more blessed'), t(' to give than to receive. After.'))] }
  rehypeQuoteMarks({ quotes: ['it is more blessed to give than to receive.'] })(tree)
  assert.deepEqual(marked(tree), ['it is ', 'more blessed', ' to give than to receive.'])
})

test('marks across verse lines with nothing between them', () => {
  const line = (s: string): Element => ({ type: 'element', tagName: 'span', properties: { className: ['verse-line'] }, children: [t(s)] })
  const tree: Root = { type: 'root', children: [p(line('Hush, idle words, and thoughts of ill,'), line('Your Lord is listening: peace, be still.'))] }
  rehypeQuoteMarks({ quotes: ['Hush, idle words, and thoughts of ill, Your Lord is listening: peace, be still.'] })(tree)
  assert.equal(marked(tree).length, 2)
})

test('skips footnote markers and never changes the words', () => {
  const sup: Element = { type: 'element', tagName: 'sup', properties: {}, children: [t('12')] }
  const tree: Root = { type: 'root', children: [p(t('The word of the Lord'), sup, t(' endures for ever. Next.'))] }
  rehypeQuoteMarks({ quotes: ['The word of the Lord endures for ever.'] })(tree)
  assert.deepEqual(marked(tree), ['The word of the Lord', ' endures for ever.'])
  const all: string[] = []
  const walk = (n: Root | Element) => n.children.forEach((c) => (c.type === 'text' ? all.push(c.value) : c.type === 'element' && walk(c)))
  walk(tree)
  assert.equal(all.join(''), 'The word of the Lord12 endures for ever. Next.')
})

test('keeps the opening quotation mark a passage starts with', () => {
  const text = 'Prepared to take part: “Hosanna” now, to-morrow “Crucify,” The end.'
  const r = findQuote(text, '“Hosanna” now, to-morrow “Crucify,”')
  assert.ok(r)
  assert.equal(text.slice(r[0], r[1]), '“Hosanna” now, to-morrow “Crucify,”')
})

test('matches whole words only', () => {
  assert.equal(findQuote('The grace of God abounds.', 'race of God abounds'), null)
  assert.ok(findQuote('The grace of God abounds.', 'grace of God abounds'))
})

test('a translator’s note inside a passage does not stop it being marked', () => {
  const sup: Element = { type: 'element', tagName: 'sup', properties: { dataNoteRef: 'note-1' }, children: [t('1')] }
  const note: Element = { type: 'element', tagName: 'span', properties: { dataNote: 'note-1' }, children: [t('See Augustine, Confessions I.')] }
  const tree: Root = { type: 'root', children: [p(t('Our heart is restless'), sup, note, t(' until it rests in Thee. More.'))] }
  rehypeQuoteMarks({ quotes: ['Our heart is restless until it rests in Thee.'] })(tree)
  assert.deepEqual(marked(tree), ['Our heart is restless', ' until it rests in Thee.'])
})

test('every /today quote is also marked in its text', async () => {
  const marks = (await import('../reader/quote-marks.json')).default.quotes as Record<string, string[]>
  const today = (await import('../liturgical/bcp1662/quotes.json')).default.quotes as Record<string, { text: string }[]>
  const flat = (s: string) => (s.match(/[\p{L}\p{N}]+/gu) ?? []).join(' ')
  for (const [slug, list] of Object.entries(today)) {
    const marked = new Set((marks[slug] ?? []).map(flat))
    for (const q of list) assert.ok(marked.has(flat(q.text)), `${slug}: ${q.text.slice(0, 40)}`)
  }
})
