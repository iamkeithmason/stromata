import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeInCollection } from './place'

const rows = ['I', 'II', 'III'].map(n => ({ id: n, title: `Against Marcion. Book ${n}.` }))

test('a middle part has both neighbours, named without the work', () => {
  const p = placeInCollection(rows, 'II')!
  assert.equal(p.part, 2)
  assert.equal(p.total, 3)
  assert.equal(p.prev?.id, 'I')
  assert.equal(p.next?.id, 'III')
  assert.equal(p.prevLabel, 'Book I')
  assert.equal(p.nextLabel, 'Book III')
})

test('the first part has no previous and the last has no next', () => {
  const first = placeInCollection(rows, 'I')!
  assert.equal(first.prev, null)
  assert.equal(first.prevLabel, null)
  const last = placeInCollection(rows, 'III')!
  assert.equal(last.next, null)
  assert.equal(last.nextLabel, null)
})

test('titles that share no work name are kept whole', () => {
  const p = placeInCollection([{ id: 'a', title: 'The Creed' }, { id: 'b', title: 'Holy Baptism' }], 'a')!
  assert.equal(p.nextLabel, 'Holy Baptism')
})

test('a single-part collection, or a text not in the rows, has no place', () => {
  assert.equal(placeInCollection([rows[0]], 'I'), null)
  assert.equal(placeInCollection(rows, 'missing'), null)
})
