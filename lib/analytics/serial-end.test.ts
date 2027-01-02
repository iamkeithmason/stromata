/**
 *   npx tsx --test lib/analytics/serial-end.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { markSerialEnd, reachedEnd, serialEndSeen } from './serial-end'

function store() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

test('counts each part once per session', () => {
  const s = store()
  assert.equal(serialEndSeen(s, 'part-one'), false)
  markSerialEnd(s, 'part-one')
  markSerialEnd(s, 'part-one')
  assert.equal(serialEndSeen(s, 'part-one'), true)
  assert.equal(serialEndSeen(s, 'part'), false)
  markSerialEnd(s, 'part-two')
  assert.equal(serialEndSeen(s, 'part-one'), true)
  assert.equal(serialEndSeen(s, 'part-two'), true)
})

test('a blocked store never throws', () => {
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.equal(serialEndSeen(blocked, 'x'), false)
  markSerialEnd(blocked, 'x')
})

test('a page that never scrolled has no reader at its end', () => {
  assert.equal(reachedEnd(true, 0), false)
  assert.equal(reachedEnd(false, 900), false)
  assert.equal(reachedEnd(true, 900), true)
})
