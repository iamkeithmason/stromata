import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countReaders, looksAutomated, type EventRow } from './automated'

const row = (over: Partial<EventRow> = {}): EventRow => ({
  visitId: 'v1',
  sessionId: 's1',
  createdAt: '2026-12-15T10:00:00Z',
  eventType: 1,
  eventName: '',
  os: 'Windows 10',
  browser: 'chrome',
  referrerDomain: '',
  urlQuery: '',
  ...over,
})
const event = (eventName: string, over: Partial<EventRow> = {}) => row({ eventType: 2, eventName, ...over })

test('the crawler: Windows Chrome, from nowhere, sending only what the page sends by itself', () => {
  assert.equal(looksAutomated([row(), event('text-view'), event('text-session-depth')]), true)
})

test('any sign of a reader keeps the visit', () => {
  assert.equal(looksAutomated([row({ referrerDomain: 'google.com' })]), false)
  assert.equal(looksAutomated([row({ urlQuery: 'utm_source=chatgpt.com' })]), false)
  assert.equal(looksAutomated([row(), event('text-read')]), false)
  assert.equal(looksAutomated([row(), event('reader-return')]), false)
  assert.equal(looksAutomated([row({ os: 'iOS', browser: 'ios' })]), false)
  assert.equal(looksAutomated([row({ browser: 'edge-chromium' })]), false)
})

test('a link from the site itself is not a source', () => {
  assert.equal(looksAutomated([row({ referrerDomain: 'www.thestromata.com' })]), true)
})

test('counts match /stats: a visit needs a page view, and a visitor counts once', () => {
  const rows = [
    row({ visitId: 'a', sessionId: 's1', referrerDomain: 'google.com' }),
    row({ visitId: 'b', sessionId: 's1' }), // the same device, a second visit that looks automated
    row({ visitId: 'c', sessionId: 's2' }),
    event('text-read', { visitId: 'd', sessionId: 's3' }), // no page view, so /stats leaves it out
  ]
  assert.deepEqual(countReaders(rows), {
    all: { visits: 3, visitors: 2, pageviews: 3 },
    readers: { visits: 1, visitors: 1, pageviews: 1 },
  })
  assert.deepEqual(countReaders([]), {
    all: { visits: 0, visitors: 0, pageviews: 0 },
    readers: { visits: 0, visitors: 0, pageviews: 0 },
  })
})
