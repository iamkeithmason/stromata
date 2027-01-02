import test from 'node:test'
import assert from 'node:assert/strict'
import {
  changedFields, parseRecordTab, recordPayload, saveLabel, tabForKey, tabsWithChanges, textHistory,
  type TextRecord,
} from './text-record'

const record: TextRecord = {
  title: 'The Didache', slug: 'the-didache', authorId: 'a1', genreSlug: 'treatise', themeSlugs: ['prayer', 'fasting'],
  collectionId: '', collectionOrder: '3', sourceUrl: '', sourceAttribution: '', provenanceNotes: '', translationNotes: '',
  ocrQuality: '', summary: '', editorialIntroduction: '', body: 'Two ways there are.', published: true, featured: false,
  featuredFrom: '', featuredNote: '', readNextSlug: ' pliny ', readNextNote: '',
}

test('an unknown or repeated ?tab= opens Content', () => {
  assert.equal(parseRecordTab('source'), 'source')
  for (const bad of [undefined, 'nope', ['source', 'history']]) assert.equal(parseRecordTab(bad), 'content')
})

test('arrow keys wrap round; other keys are left alone', () => {
  assert.equal(tabForKey('history', 'ArrowRight'), 'content')
  assert.equal(tabForKey('content', 'ArrowLeft'), 'history')
  assert.equal(tabForKey('source', 'Home'), 'content')
  assert.equal(tabForKey('source', 'End'), 'history')
  assert.equal(tabForKey('source', 'Tab'), null)
})

test('a change marks the tab that holds the field', () => {
  const changed = changedFields(record, { ...record, sourceUrl: 'https://x.org', readNextNote: 'Why' })
  assert.deepEqual([...tabsWithChanges(changed)].sort(), ['related', 'source'])
})

test('reticking a theme in another order is not a change; swapping one is', () => {
  assert.deepEqual(changedFields(record, { ...record, themeSlugs: ['fasting', 'prayer'] }), [])
  assert.deepEqual(changedFields(record, { ...record, themeSlugs: ['fasting', 'work'] }), ['themeSlugs'])
})

test('the published box is unsaved work but belongs to no tab', () => {
  const changed = changedFields(record, { ...record, published: false })
  assert.deepEqual(changed, ['published'])
  assert.equal(tabsWithChanges(changed).size, 0)
  assert.equal(saveLabel(true, false), 'Save and unpublish')
  assert.equal(saveLabel(false, true), 'Save and publish')
  assert.equal(saveLabel(true, true), 'Save')
})

test('the payload always carries every field the route overwrites', () => {
  // The route writes null for anything missing, so a dropped key wipes a column.
  assert.deepEqual(Object.keys(recordPayload(record)).sort(), [
    'author_id', 'body', 'collection_id', 'collection_order', 'editorial_introduction', 'featured', 'featured_from',
    'featured_note', 'genre_slug', 'ocr_quality', 'provenance_notes', 'published', 'read_next_note', 'read_next_slug',
    'slug', 'source_attribution', 'source_url', 'summary', 'theme_slugs', 'title', 'translation_notes',
  ])
  assert.equal(recordPayload(record).read_next_slug, 'pliny')
  assert.equal(recordPayload(record).collection_order, null, 'no position without a collection')
  assert.equal(recordPayload({ ...record, collectionId: 'c1' }).collection_order, 3)
})

test('history runs newest first and names a withdrawn text', () => {
  const events = textHistory({
    created_at: '2026-06-01T09:00:00Z', updated_at: '2026-12-22T09:00:00Z', published: false,
    published_at: '2026-07-01T09:00:00Z', backups: [{ reason: 'OCR fixes', created_at: '2026-12-21T09:00:00Z' }],
  })
  assert.deepEqual(events.map(e => e.label), [
    'Last changed', 'Earlier version kept', 'First published (now a draft)', 'Added to Stromata',
  ])
  assert.equal(events[1].detail, 'OCR fixes')
})

test('a text never touched since import has no "Last changed"', () => {
  const at = '2026-06-01T09:00:00Z'
  assert.deepEqual(
    textHistory({ created_at: at, updated_at: at, published: false, published_at: null, backups: [] }).map(e => e.label),
    ['Added to Stromata'],
  )
})
