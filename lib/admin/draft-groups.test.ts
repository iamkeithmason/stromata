import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byCollectionOrder, groupDrafts } from './draft-groups'

const orthodoxy = { slug: 'orthodoxy-chesterton', title: 'Orthodoxy' }
const francis = { slug: 'st-francis-of-assisi-chesterton', title: 'St. Francis of Assisi' }

const draft = (
  title: string,
  created_at: string,
  collection: { slug: string; title: string } | null = null,
  collection_order: number | null = null
) => ({ title, created_at, collection, collection_order })

test('a collection imported first to last reads first to last, not newest first', () => {
  const groups = groupDrafts([
    draft('The Suicide of Thought', '2026-12-14T15:21:33Z', orthodoxy, 3),
    draft('The Maniac', '2026-12-14T15:21:32Z', orthodoxy, 2),
    draft('Introduction', '2026-12-14T15:21:31Z', orthodoxy, 1),
  ])
  assert.equal(groups.length, 1)
  assert.deepEqual(groups[0].drafts.map(d => d.title), ['Introduction', 'The Maniac', 'The Suicide of Thought'])
})

test('collections come by newest import, and texts in no collection come last, newest first', () => {
  const groups = groupDrafts([
    draft('Older single', '2026-04-17T00:00:00Z', null, 1),
    draft('Orthodoxy 1', '2026-12-14T15:21:31Z', orthodoxy, 1),
    draft('Newest single', '2026-12-20T00:00:00Z'),
    draft('Francis 1', '2026-12-14T15:21:40Z', francis, 1),
  ])
  assert.deepEqual(groups.map(g => g.collection?.slug ?? null), [francis.slug, orthodoxy.slug, null])
  assert.deepEqual(groups[2].drafts.map(d => d.title), ['Newest single', 'Older single'])
})

test('a chapter with no order follows the ordered ones, by natural title', () => {
  const rows = [
    draft('Letter 10', '', orthodoxy),
    draft('Letter 2', '', orthodoxy),
    draft('Preface', '', orthodoxy, 1),
  ]
  assert.deepEqual([...rows].sort(byCollectionOrder).map(d => d.title), ['Preface', 'Letter 2', 'Letter 10'])
})

test('no drafts, no groups', () => {
  assert.deepEqual(groupDrafts([]), [])
})
