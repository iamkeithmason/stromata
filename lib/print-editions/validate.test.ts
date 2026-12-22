/**
 *   npx tsx --test lib/print-editions/validate.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseItems, parsePrintEdition } from './validate'

const base = { title: 'On the Priesthood (Annotated)', slug: 'on-the-priesthood-annotated', asin: 'b0hrqr7vx9' }

test('accepts a minimal edition and normalises its fields', () => {
  const r = parsePrintEdition({ ...base, isbn: '979-8141584015', published: true })
  assert.ok(r.ok)
  if (!r.ok) return
  assert.equal(r.value.asin, 'B0HRQR7VX9')
  assert.equal(r.value.isbn, '9798141584015')
  assert.equal(r.value.format, 'Paperback')
  assert.equal(r.value.published, true)
  assert.equal(r.value.cover_image_path, null)
})

test('refuses a bad slug, ASIN, ISBN or cover path', () => {
  assert.equal(parsePrintEdition({ ...base, slug: 'Bad Slug' }).ok, false)
  assert.equal(parsePrintEdition({ ...base, asin: 'B0HRQR7' }).ok, false)
  assert.equal(parsePrintEdition({ ...base, isbn: '12345' }).ok, false)
  assert.equal(parsePrintEdition({ ...base, cover_image_path: 'javascript:alert(1)' }).ok, false)
  assert.equal(parsePrintEdition({ ...base, cover_image_path: '//evil.example/x.jpg' }).ok, false)
  assert.equal(parsePrintEdition({ ...base, cover_image_path: '/print-editions/x.jpg' }).ok, true)
})

test('only published: true publishes', () => {
  const r = parsePrintEdition({ ...base, published: 'yes' })
  assert.ok(r.ok && r.value.published === false)
})

test('items: exactly one target each, no repeats', () => {
  assert.deepEqual(parseItems([{ collection_id: 'c1' }, { text_id: 't1' }]), {
    ok: true,
    value: [{ collection_id: 'c1' }, { text_id: 't1' }],
  })
  assert.equal(parseItems([{ text_id: 't1', collection_id: 'c1' }]).ok, false)
  assert.equal(parseItems([{}]).ok, false)
  assert.equal(parseItems([{ text_id: 't1' }, { text_id: 't1' }]).ok, false)
  assert.deepEqual(parseItems(undefined), { ok: true, value: [] })
})
