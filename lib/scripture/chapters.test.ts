/**
 * Tests for the Revised Version bundle, its USFM parser and the citation gloss.
 * Run: npx tsx --test lib/scripture/chapters.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { bookChapters, getChapter, getPassage } from './chapters'
import { buildGloss, glossLabel, shortGloss, type GlossRow } from './gloss'
import { parseUsfmBook, usfmInline, splitLetterOfJeremiah } from './usfm'

test('usfmInline strips Strong\'s tags, supplied-word marks and margin notes', () => {
  const s = String.raw`\w And|strong="G2532"\w* \w Jesus|strong="G2424"\w* \add answering\add* said\f + \fr 3.15 \ft Or, \fqa me\f*.`
  assert.equal(usfmInline(s), 'And Jesus answering said.')
})

test('parseUsfmBook keys verses by OSIS and marks paragraphs, poetry and psalm titles', () => {
  const src = [
    String.raw`\id PSA`,
    String.raw`\c 3`,
    String.raw`\d A Psalm of David, when he fled from Absalom his son.`,
    String.raw`\q1 \v 1 LORD, how are mine adversaries increased!`,
    String.raw`\q1 Many are they that rise up against me.`,
    String.raw`\q1 \v 2 Many there be which say of my soul,`,
    String.raw`\b`,
    String.raw`\q1 \v 3 But thou, O LORD, art a shield about me;`,
  ].join('\n')
  const d = parseUsfmBook(src, 'Ps')
  assert.equal(d.verses['Ps.3.1'], 'LORD, how are mine adversaries increased!\nMany are they that rise up against me.')
  assert.equal(d.titles['Ps.3'], 'A Psalm of David, when he fled from Absalom his son.')
  assert.deepEqual(d.paras, ['Ps.3.1', 'Ps.3.3'])
  assert.deepEqual(d.poetry, ['Ps.3.1', 'Ps.3.2', 'Ps.3.3'])
})

test('parseUsfmBook keeps prose verses on one line, several to a line', () => {
  const d = parseUsfmBook(String.raw`\c 1` + '\n' + String.raw`\p` + '\n' + String.raw`\v 1 In the beginning. \v 2 And the earth.`, 'Gen')
  assert.deepEqual(d.verses, { 'Gen.1.1': 'In the beginning.', 'Gen.1.2': 'And the earth.' })
  assert.deepEqual(d.poetry, [])
})

test('the Letter of Jeremiah (RV Baruch 6) is keyed as EpJer, as the parser emits it', () => {
  const d = splitLetterOfJeremiah({ verses: { 'Bar.5.9': 'a', 'Bar.6.1': 'b' }, paras: ['Bar.6.1'], poetry: [], titles: {} })
  assert.deepEqual(d.verses, { 'Bar.5.9': 'a', 'EpJer.1.1': 'b' })
  assert.deepEqual(d.paras, ['EpJer.1.1'])
})

test('getChapter returns the Revised Version text of Matthew 3', () => {
  const c = getChapter('Matt', 3)
  assert.ok(c)
  assert.equal(c.verses.length, 17)
  assert.match(c.verses[14].text, /^But Jesus answering said unto him, Suffer it now/)
  assert.equal(c.verses[0].para, true)
})

test('getChapter carries a psalm title and poetry lines', () => {
  const c = getChapter('Ps', 3)
  assert.ok(c)
  assert.match(c.title ?? '', /fled from Absalom/)
  assert.ok(c.verses.every(v => v.poetry))
})

test('getChapter covers the Apocrypha the 1871 lectionary reads', () => {
  for (const [b, ch] of [['Sir', 38], ['Wis', 1], ['Bar', 3], ['Tob', 4], ['EpJer', 1]] as const) {
    assert.ok(getChapter(b, ch)?.verses.length, `${b} ${ch}`)
  }
})

test('getChapter returns null for a chapter the bundle lacks', () => {
  assert.equal(getChapter('Matt', 29), null)
  assert.equal(getChapter('Nope', 1), null)
})

test('bookChapters lists a book\'s chapters in order', () => {
  assert.equal(bookChapters('Matt').length, 28)
  assert.deepEqual(bookChapters('Jude'), [1])
})

test('getPassage crosses chapters and reads "to the end"', () => {
  const gen = getPassage('Gen', 1, 20, 2, 3)
  assert.deepEqual(gen.map(c => [c.chapter, c.verses[0].n, c.verses.at(-1)!.n]), [[1, 20, 31], [2, 1, 3]])
  const sir = getPassage('Sir', 38, 1, 38, null)
  assert.equal(sir[0].verses[0].n, 1)
  assert.equal(sir[0].verses.length, getChapter('Sir', 38)!.verses.length)
  assert.equal(getPassage('Ps', 3, 2, 3, 4)[0].title, null)
})

const t = (slug: string, title: string, author: string) => ({ slug, title, author, genre: null })
const rows: GlossRow[] = [
  { verse_start: null, verse_end: null, raw: 'Matt. 3', text: t('babylonian', 'The Babylonian Captivity', 'Martin Luther') },
  { verse_start: 15, verse_end: null, raw: 'Matthew 3:15', text: t('smyrnaeans', 'To the Smyrnaeans', 'Ignatius of Antioch') },
  { verse_start: 13, verse_end: 17, raw: 'Matthew 3:13-17', text: t('on-baptism', 'On Baptism', 'Tertullian') },
  { verse_start: 15, verse_end: null, raw: 'Matt 3:15', text: t('smyrnaeans', 'To the Smyrnaeans', 'Ignatius of Antioch') },
]

test('buildGloss puts whole-chapter citations at the head and ranges at their first verse', () => {
  const g = buildGloss(rows)
  assert.deepEqual(g.chapter.map(x => x.slug), ['babylonian'])
  assert.deepEqual(g.starts.get(13)?.map(e => [e.text.slug, e.span]), [['on-baptism', '13–17']])
  assert.equal(g.starts.get(14), undefined)
  assert.deepEqual(g.starts.get(15)?.map(e => e.text.slug), ['smyrnaeans'])
  assert.equal(g.textCount, 3)
})

test('buildGloss lists every citation covering a verse in its open form, once each', () => {
  const g = buildGloss(rows)
  assert.deepEqual(g.covers.get(15)?.map(e => e.text.slug), ['smyrnaeans', 'on-baptism'])
  assert.deepEqual(g.covers.get(17)?.map(e => e.text.slug), ['on-baptism'])
})

test('glossLabel names author and work', () => {
  assert.equal(glossLabel(t('x', 'On Baptism', 'Tertullian')), 'Tertullian, On Baptism')
})

test('shortGloss names each author once and counts the rest', () => {
  const e = (slug: string, author: string) => ({ text: t(slug, slug, author), span: null })
  assert.equal(shortGloss([e('a', 'Cyril of Jerusalem'), e('b', 'Cyril of Jerusalem')]), 'Cyril of Jerusalem')
  assert.equal(shortGloss([e('a', 'Augustine'), e('b', 'Basil'), e('c', 'Cyril'), e('d', 'Cyril'), e('e', 'Jerome')]), 'Augustine, Basil and 2 more')
})

import { backLinkFor } from './back-link'

test('backLinkFor shows the back link only on the page the tooltip sent the reader to', () => {
  const raw = JSON.stringify({ href: '/texts/on-baptism', title: 'On Baptism', to: '/scripture/Matthew%203%3A15' })
  assert.equal(backLinkFor(raw, '/scripture/Matthew%203%3A15')?.title, 'On Baptism')
  assert.equal(backLinkFor(raw, '/scripture/Matthew 3:15')?.title, 'On Baptism')
  assert.equal(backLinkFor(raw, '/scripture/Psalm%2023'), null)
  assert.equal(backLinkFor(JSON.stringify({ href: 'https://evil.example', title: 'x', to: '/scripture/Psalm%2023' }), '/scripture/Psalm%2023'), null)
  assert.equal(backLinkFor('not json', '/x'), null)
})
