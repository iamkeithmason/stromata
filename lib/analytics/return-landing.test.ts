import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildReturnWeek, returnLanding } from './return-landing'
import { HISTORY_MAX } from '../reading-history'

const history = (...slugs: string[]) => slugs.map((slug) => ({ slug }))

test('a text in the history was read before', () => {
  assert.equal(returnLanding('/texts/didache', history('a', 'didache')), 'read-before')
  assert.equal(returnLanding('/texts/didache/', history('didache')), 'read-before')
})

test('a text missing from a history with room is new', () => {
  assert.equal(returnLanding('/texts/didache', []), 'new-text')
  assert.equal(returnLanding('/texts/didache', history('a', 'b', 'c')), 'new-text')
})

test('a full history cannot prove a text is new', () => {
  const full = history(...Array.from({ length: HISTORY_MAX }, (_, i) => `t${i}`))
  assert.equal(returnLanding('/texts/didache', full), 'not-recent')
  assert.equal(returnLanding('/texts/t0', full), 'read-before')
})

test('anything that is not a text page is another page', () => {
  for (const path of ['/', '/texts', '/texts/', '/authors/didache', '/today/2027-01-25', '/collections/texts']) {
    assert.equal(returnLanding(path, history('didache')), 'other-page', path)
  }
})

test('a damaged history counts as none, and never throws', () => {
  assert.equal(returnLanding('/texts/didache', null as never), 'new-text')
  assert.equal(returnLanding('/texts/didache', [null] as never), 'new-text')
})

test('a week adds up: categories plus the returns sent without one', () => {
  const week = buildReturnWeek('2027-01-04', 12, [
    { value: 'read-before', count: 5 },
    { value: 'other-page', count: 2 },
    { value: '(none)', count: 9 },
  ])
  assert.deepEqual(week.counts, { 'read-before': 5, 'new-text': 0, 'not-recent': 0, 'other-page': 2 })
  assert.equal(week.unrecorded, 5)
  assert.equal(week.total, 12)
})

test('a series total that lags the value counts never makes a negative remainder', () => {
  const week = buildReturnWeek('2027-01-04', 1, [{ value: 'new-text', count: 3 }])
  assert.equal(week.total, 3)
  assert.equal(week.unrecorded, 0)
})
