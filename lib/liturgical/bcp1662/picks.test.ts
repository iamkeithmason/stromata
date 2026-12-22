/**
 * Tests for the daily-pick ladder. The corpus is made up, so each rung can be
 * isolated: the dates' lessons come from the real 1871 table.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildYear, EXCLUDED_SLUGS, lessonScore, NO_REPEAT_DAYS, type CorpusText } from './picks'
import year2027 from './picks-2027.json'
import { chaptersOf, readingsFor } from './lessons'
import type { Season } from '../year'

const day = (s: string) => new Date(`${s}T00:00:00Z`)
const text = (slug: string, o: Partial<CorpusText> = {}): CorpusText =>
  ({ slug, title: slug, author: `Author of ${slug}`, feastDay: null, wordCount: 3000, chapters: {}, ...o })
// Every season's floor is the same text.
const seasonPicks = new Proxy({}, { get: () => 'floor' }) as Record<Season, string | null>

// 2 January 2027 reads Gen 1 at Mattins and Gen 1–2 at Evensong.
const jan2 = chaptersOf(readingsFor(day('2027-01-02')))

test('a citation counts at most three times per chapter', () => {
  assert.equal(lessonScore(text('a', { chapters: { 'Gen.1': 40 } }), ['Gen.1']), 3)
  assert.equal(lessonScore(text('a', { chapters: { 'Gen.1': 1, 'Gen.2': 2 } }), ['Gen.1', 'Gen.2']), 3)
  assert.equal(lessonScore(text('a', { chapters: { 'Exod.1': 9 } }), ['Gen.1']), 0)
})

test("the ladder: feast, then hand pick, then lessons, then the season", () => {
  assert.ok(jan2.includes('Gen.1'))
  const corpus = [
    text('floor'),
    text('genesis', { chapters: { 'Gen.1': 5 } }),
    text('saint', { feastDay: '02/01' }),
    text('chosen'),
  ]
  const one = (c: CorpusText[], hand?: Record<string, string>) =>
    buildYear({ start: day('2027-01-02'), days: 1, corpus: c, handPicks: hand, seasonPicks })[0]
  assert.equal(one(corpus, { '2027-01-02': 'chosen' }).rule, 'feast')
  assert.equal(one(corpus.filter((t) => t.slug !== 'saint'), { '2027-01-02': 'chosen' }).slug, 'chosen')
  const lessons = one(corpus.filter((t) => t.slug !== 'saint'))
  assert.equal(lessons.slug, 'genesis')
  assert.match(lessons.why, /Genesis 1/)
  assert.equal(one([text('floor'), text('weak', { chapters: { 'Gen.1': 1 } })]).rule, 'season')
})

test('no text returns within 30 days, but the season pick may', () => {
  const corpus = [text('floor'), text('genesis', { chapters: { 'Gen.1': 3, 'Gen.2': 3, 'Gen.3': 3 } })]
  const picks = buildYear({ start: day('2027-01-02'), days: 60, corpus, seasonPicks })
  const uses = picks.filter((p) => p.slug === 'genesis').map((p) => p.date)
  for (let i = 1; i < uses.length; i++) {
    assert.ok((day(uses[i]).getTime() - day(uses[i - 1]).getTime()) / 864e5 >= NO_REPEAT_DAYS)
  }
  assert.ok(picks.filter((p) => p.slug === 'floor').length > 1)
  assert.equal(picks.length, 60)
})

test('among equal scores, a sitting-length text wins', () => {
  const corpus = [
    text('long', { wordCount: 60000, chapters: { 'Gen.1': 3 } }),
    text('right', { wordCount: 4000, chapters: { 'Gen.1': 3 } }),
  ]
  assert.equal(buildYear({ start: day('2027-01-02'), days: 1, corpus, seasonPicks })[0].slug, 'right')
})

test('the lessons rung rests an author for a week', () => {
  const corpus = [text('floor'),
    text('one', { author: 'Cyril', chapters: { 'Gen.1': 3, 'Gen.2': 3, 'Gen.3': 3, 'Gen.4': 3 } }),
    text('two', { author: 'Cyril', chapters: { 'Gen.1': 3, 'Gen.2': 3, 'Gen.3': 3, 'Gen.4': 3 } })]
  const picks = buildYear({ start: day('2027-01-02'), days: 3, corpus, seasonPicks })
  assert.deepEqual(picks.map((p) => p.rule), ['lessons', 'season', 'season'])
})

test('an excluded text is never picked, by any rung', () => {
  const latin = 'the-stromata-book-iii'
  assert.ok(latin in EXCLUDED_SLUGS)
  const corpus = [text('floor'), text(latin, { feastDay: '02/01', chapters: { 'Gen.1': 9 } })]
  const one = buildYear({ start: day('2027-01-02'), days: 1, corpus, handPicks: { '2027-01-02': latin }, seasonPicks })[0]
  assert.equal(one.slug, 'floor')
})

test('the 2027 year file offers no excluded text', () => {
  const offered = year2027.picks.filter((p) => p.slug in EXCLUDED_SLUGS).map((p) => p.date)
  assert.deepEqual(offered, [])
})
