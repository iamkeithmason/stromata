/**
 *   npx tsx --test lib/readings/readings.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeInReading, type ReadingMember } from './readings'

const reading = { slug: 'fathers-on-education', title: 'The Fathers on Education' }
const m = (id: string, position: number): ReadingMember => ({
  textId: id, slug: `t-${id}`, title: `Text ${id}`, authorName: null, position,
})

test('places a text and names its neighbours, in stored order whatever the input order', () => {
  const members = [m('c', 3), m('a', 1), m('d', 4), m('b', 2)]
  const place = placeInReading(reading, members, 'b')
  assert.equal(place?.part, 2)
  assert.equal(place?.total, 4)
  assert.equal(place?.prev?.textId, 'a')
  assert.equal(place?.next?.textId, 'c')
})

test('renumbers around a gap left by an unpublished text', () => {
  // Position 2 is a draft, so RLS never returns it: the reader sees 2 of 3.
  const place = placeInReading(reading, [m('a', 1), m('c', 3), m('d', 4)], 'c')
  assert.equal(place?.part, 2)
  assert.equal(place?.total, 3)
})

test('the first has no previous and the last has no next', () => {
  const members = [m('a', 1), m('b', 2)]
  assert.equal(placeInReading(reading, members, 'a')?.prev, null)
  assert.equal(placeInReading(reading, members, 'b')?.next, null)
})

test('a text outside the Reading has no place', () => {
  assert.equal(placeInReading(reading, [m('a', 1)], 'zzz'), null)
})
