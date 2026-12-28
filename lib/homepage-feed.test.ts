/**
 *   npx tsx --test lib/homepage-feed.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FEED_SIZE, collectionStats, planFeed, planFeedPaged, readAllPages, type FeedRow } from './homepage-feed'

let n = 0
const text = (collection_id: string | null = null, published = true): FeedRow => ({
  id: `t${++n}`,
  created_at: '2026-12-01T00:00:00Z',
  collection_id,
  collection: collection_id ? { published } : null,
})
const many = (k: number, collection_id: string) => Array.from({ length: k }, () => text(collection_id))

test('the 11 Dec 2026 case: big collections no longer starve the grid', () => {
  // Two orations, then Keble (11), Irenaeus (5), Comenius (31): 49 rows that
  // used to fill the whole 50-row window, then more standalone texts.
  const rows = [text(), text(), ...many(11, 'keble'), ...many(5, 'irenaeus'), ...many(31, 'comenius'), text(), text(), text(), text(), text()]
  const plan = planFeed(rows)
  assert.equal(plan.length, FEED_SIZE)
  assert.deepEqual(plan.slice(2, 5).map(e => e.kind === 'collection' && e.collectionId), ['keble', 'irenaeus', 'comenius'])
})

test('one entry per published collection, represented by its newest text', () => {
  const rows = [text(), ...many(3, 'c'), text()]
  const plan = planFeed(rows)
  assert.deepEqual(plan.map(e => e.kind), ['text', 'collection', 'text'])
  assert.equal(plan[1].id, rows[1].id)
})

test('a text in an unpublished collection stands alone', () => {
  const rows = [text('hidden', false), text('hidden', false)]
  assert.deepEqual(planFeed(rows).map(e => e.kind), ['text', 'text'])
})

test('a short library gives a short feed', () => {
  assert.equal(planFeed([text(), text()]).length, 2)
})

test('planFeedPaged keeps reading until the plan is full', async () => {
  const rows = [...many(150, 'big'), ...many(150, 'bigger'), ...Array.from({ length: 20 }, () => text())]
  const calls: [number, number][] = []
  const plan = await planFeedPaged(async (from, to) => { calls.push([from, to]); return rows.slice(from, to + 1) }, { pageSize: 100 })
  assert.equal(plan.length, FEED_SIZE)
  assert.deepEqual(calls, [[0, 99], [100, 199], [200, 299], [300, 399]])
})

test('planFeedPaged stops when the rows run out', async () => {
  let calls = 0
  const plan = await planFeedPaged(async (from, to) => { calls++; return [text(), text()].slice(from, to + 1) }, { pageSize: 100 })
  assert.equal(plan.length, 2)
  assert.equal(calls, 1)
})

test('collectionStats counts books and the accession range', () => {
  const s = collectionStats([
    { collection_id: 'a', accession_number: 704 },
    { collection_id: 'a', accession_number: 708 },
    { collection_id: 'a', accession_number: null },
    { collection_id: null, accession_number: 1 },
  ])
  assert.deepEqual(s, { a: { count: 3, minAcc: 704, maxAcc: 708 } })
})

test('readAllPages reads past a full page and stops on a short one', async () => {
  const rows = Array.from({ length: 25 }, (_, i) => i)
  const calls: number[] = []
  const all = await readAllPages(async (from, to) => { calls.push(from); return rows.slice(from, to + 1) }, 10)
  assert.equal(all.length, 25)
  assert.deepEqual(calls, [0, 10, 20])
})
