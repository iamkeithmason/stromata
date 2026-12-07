import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RETURN_POLL_ANSWERS, shuffled } from './poll'

test('five answers, one per return lever, with unique values', () => {
  assert.equal(RETURN_POLL_ANSWERS.length, 5)
  assert.equal(new Set(RETURN_POLL_ANSWERS.map(a => a.value)).size, 5)
})

test('shuffle keeps every answer exactly once and leaves the input alone', () => {
  const values = RETURN_POLL_ANSWERS.map(a => a.value)
  let seed = 7
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
  const out = shuffled(values, rand)
  assert.deepEqual([...out].sort(), [...values].sort())
  assert.deepEqual(values, RETURN_POLL_ANSWERS.map(a => a.value))
})
