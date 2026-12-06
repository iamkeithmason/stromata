import { test } from 'node:test'
import assert from 'node:assert/strict'
import { interestTestOpen } from './window'

test('closed before 21 Dec, so the next-reads test (to 20 Dec) is undisturbed', () => {
  assert.equal(interestTestOpen(Date.UTC(2026, 11, 20, 23, 59)), false)
  assert.equal(interestTestOpen(Date.UTC(2026, 11, 2)), false)
})

test('open from 21 Dec through 17 Jan', () => {
  assert.equal(interestTestOpen(Date.UTC(2026, 11, 21)), true)
  assert.equal(interestTestOpen(Date.UTC(2027, 0, 1, 12)), true)
  assert.equal(interestTestOpen(Date.UTC(2027, 0, 17, 23, 59)), true)
})

test('closes by itself on 18 Jan', () => {
  assert.equal(interestTestOpen(Date.UTC(2027, 0, 18)), false)
  assert.equal(interestTestOpen(Date.UTC(2027, 5, 1)), false)
})
