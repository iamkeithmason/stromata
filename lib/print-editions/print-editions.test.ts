/**
 *   npx tsx --test lib/print-editions/print-editions.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dedupeEditions, safeCoverPath, storeLinks, toPrintEdition } from './print-editions'

const row = (slug: string, over: Record<string, unknown> = {}) => ({
  slug,
  title: `Title ${slug}`,
  subtitle: null,
  asin: 'B0HRQR7VX9',
  format: 'Paperback',
  price_label: '£7.99',
  cover_image_path: null,
  ...over,
})

test('builds plain UK and US product links, UK first, with no tag', () => {
  assert.deepEqual(storeLinks('B0HRQR7VX9'), [
    { store: 'uk', label: 'Amazon UK', href: 'https://www.amazon.co.uk/dp/B0HRQR7VX9' },
    { store: 'us', label: 'Amazon US', href: 'https://www.amazon.com/dp/B0HRQR7VX9' },
  ])
})

test('normalises case and whitespace in an ASIN, and refuses a malformed one', () => {
  assert.equal(storeLinks(' b0hrqr7vx9 ')[0].href, 'https://www.amazon.co.uk/dp/B0HRQR7VX9')
  assert.deepEqual(storeLinks('B0HRQR7VX'), [])
  assert.deepEqual(storeLinks('B0HRQR7VX9/ref=x'), [])
})

test('an edition with a bad ASIN renders nothing rather than a broken link', () => {
  assert.equal(toPrintEdition(row('a', { asin: 'nope' })), null)
})

test('cover paths: a site path or https URL only', () => {
  assert.equal(safeCoverPath('/print-editions/a.jpg'), '/print-editions/a.jpg')
  assert.equal(safeCoverPath('https://example.org/a.jpg'), 'https://example.org/a.jpg')
  assert.equal(safeCoverPath('//evil.example/a.jpg'), null)
  assert.equal(safeCoverPath('javascript:alert(1)'), null)
  assert.equal(safeCoverPath('http://example.org/a.jpg'), null)
  assert.equal(safeCoverPath(''), null)
})

test('one block per edition when the text and its collection both link it', () => {
  const out = dedupeEditions([row('b'), row('a'), row('b'), null])
  assert.deepEqual(out.map(e => e.slug), ['a', 'b'])
})

test('fills defaults for an empty format and subtitle', () => {
  const e = toPrintEdition(row('a', { format: '', subtitle: '' }))
  assert.equal(e?.format, 'Paperback')
  assert.equal(e?.subtitle, null)
})
