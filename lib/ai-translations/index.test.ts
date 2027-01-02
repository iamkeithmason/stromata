import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import { aiTranslationForCollection, aiTranslationForText, aiTranslationLabel, chapterRows } from './index'
import { remarkFacingOriginal } from '@/lib/markdown/facing-original'
import { buildTextMarkdown } from '@/lib/downloads'

const work = aiTranslationForCollection('libri-carolini')!
const single = aiTranslationForText('against-the-paulicians-john-of-odzun')!.work
const body = (slug: string) =>
  readFileSync(`scripts/ingestion/output/${slug.startsWith('libri-carolini') ? 'libri-carolini/' : ''}${slug}.md`, 'utf8').split(/^---$/m).slice(2).join('---').trim()

test('only the listed texts and collections are AI translations', () => {
  assert.equal(aiTranslationForCollection('confessions'), null)
  assert.equal(aiTranslationForText('constructor'), null)
  assert.equal(aiTranslationForText('libri-carolini-ii-21')?.text.id, 'ii-21')
})

test('the label names the AI, the source and the missing review', () => {
  const label = aiTranslationLabel(work)
  for (const part of ['Claude, an AI model', '1924 Latin edition', 'No Latin scholar has checked it']) assert.ok(label.includes(part), part)
})

test('the work has its 120 chapters, every id is unique, and only published texts link', () => {
  const books = chapterRows(work, ['libri-carolini-ii-21', 'confessions'])
  assert.deepEqual(books.map(b => b.chapterCount), [30, 31, 31, 28])
  const rows = books.flatMap(b => b.rows)
  assert.equal(new Set(rows.map(r => r.id)).size, 124)
  assert.deepEqual(rows.filter(r => r.textSlug).map(r => r.id), ['ii-21'])
  for (const t of Object.values(work.texts)) assert.ok(rows.some(r => r.id === t.id), t.id)
})

test('a work that is one text has no collection and no chapter list', () => {
  assert.equal(single.collectionSlug, null)
  assert.deepEqual(chapterRows(single, []), [])
  assert.match(aiTranslationLabel(single), /1833 Armenian edition. No Armenian scholar has checked it/)
})

test('each translation pairs its original with the English, paragraph by paragraph', () => {
  for (const [slug, t] of [work, single].flatMap(w => Object.entries(w.texts))) {
    const tree = unified().use(remarkParse).use(remarkGfm).parse(body(slug)) as { children: { type: string }[] }
    remarkFacingOriginal({ original: t.original, lang: 'la' })(tree)
    const types = tree.children.map(n => n.type).filter(x => x !== 'footnoteDefinition')
    assert.equal(types.length, t.original.length * 2, slug)
    types.forEach((type, i) => assert.equal(type === 'facingOriginal', i % 2 === 1, `${slug} block ${i}`))
  }
})

test('a body whose paragraphs no longer match gets the whole original at the end', () => {
  const tree = { children: [{ type: 'paragraph' }, { type: 'footnoteDefinition' }] }
  remarkFacingOriginal({ original: ['a', 'b'], lang: 'la' })(tree)
  assert.deepEqual(tree.children.map(n => n.type), ['paragraph', 'facingOriginal', 'facingOriginal', 'footnoteDefinition'])
})

test('a download carries the label; other texts are untouched', () => {
  const t = { title: 'T', slug: 'libri-carolini-ii-21', body: 'Body.' }
  assert.match(buildTextMarkdown(t), /AI translation, not reviewed/)
  assert.doesNotMatch(buildTextMarkdown({ ...t, slug: 'other' }), /AI translation/)
})
