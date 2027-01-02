/**
 * Unit tests for the admin Overview's next action.
 *   npx tsx --test lib/admin/next-action.test.ts
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { waitingActions, type WaitingCounts } from './next-action'

const NONE: WaitingCounts = {
  approvedDrafts: 0, pendingDrafts: 0, fetchedToReview: 0, sourcerBundles: 0,
  introductions: 0, sections: 0, paragraphs: 0, beginWith: 0, authorBios: 0,
}

test('nothing waiting', () => {
  assert.deepEqual(waitingActions(NONE), { next: null, then: [], unread: [] })
})

test('approved drafts come before anything else', () => {
  const r = waitingActions({ ...NONE, approvedDrafts: 3, pendingDrafts: 79, paragraphs: 5 })
  assert.equal(r.next?.title, 'Publish 3 approved drafts')
  assert.deepEqual(r.then.map(a => a.key), ['pendingDrafts', 'paragraphs'])
})

test('singular and plural', () => {
  assert.equal(waitingActions({ ...NONE, pendingDrafts: 1 }).next?.title, 'Review 1 draft')
  assert.equal(waitingActions({ ...NONE, sections: 2 }).next?.title, 'Approve sections for 2 texts')
})

test('a count that could not be read is reported, never shown as nothing', () => {
  const r = waitingActions({ ...NONE, approvedDrafts: null, pendingDrafts: null })
  assert.equal(r.next, null)
  assert.deepEqual(r.unread, ['approved drafts', 'drafts'])
})
