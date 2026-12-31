import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  compareReaders,
  fetchEventRows,
  loadReaderFigures,
  possibleSecondTexts,
  readerFiguresMarkdown,
  statsHours,
} from './reader-figures.mjs'

let id = 0
const row = (over = {}) => ({
  id: `e${id++}`,
  visitId: 'v1',
  sessionId: 's1',
  createdAt: '2026-12-15T10:00:00Z',
  eventType: 1,
  eventName: '',
  urlPath: '/texts/a',
  os: 'Windows 10',
  browser: 'chrome',
  referrerDomain: '',
  urlQuery: '',
  ...over,
})
const depth = (over = {}) => row({ eventType: 2, eventName: 'text-session-depth', ...over })
const reader = { visitId: 'r', sessionId: 'r', referrerDomain: 'google.com' }

// One reader from Google who opened two texts, and one crawler visit that opened one.
const rows = () => [
  row(reader),
  depth(reader),
  row({ ...reader, urlPath: '/texts/b', createdAt: '2026-12-15T10:05:00Z' }),
  depth({ ...reader, urlPath: '/texts/b', createdAt: '2026-12-15T10:05:00Z' }),
  row(),
  depth(),
]
const input = (over = {}) => ({
  stats: { visits: 2, visitors: 2, pageviews: 3 },
  rows: rows(),
  organicVisitors: 1,
  depths: { depth1: 2, depth2: 1 },
  secondTextIds: new Set(),
  unplaced: 0,
  ...over,
})

test('reader ratios drop the crawler from both halves; Umami figures keep it', () => {
  const { raw, readers, warnings } = compareReaders(input())
  assert.deepEqual(
    [raw.visits, raw.viewsPerVisit, raw.organicShare, raw.secondTextRate],
    [2, 1.5, 0.5, 0.5]
  )
  assert.deepEqual(
    [readers.visits, readers.visitors, readers.repeatVisits, readers.viewsPerVisit, readers.organicShare, readers.secondTextRate],
    [1, 1, 0, 2, 1, 1]
  )
  assert.deepEqual(warnings, [])
})

test("a crawler's second text comes off depth 2, not depth 1", () => {
  const second = depth({ urlPath: '/texts/b', createdAt: '2026-12-15T10:01:00Z' })
  const { readers } = compareReaders(
    input({ rows: [...rows(), second], depths: { depth1: 2, depth2: 2 }, secondTextIds: new Set([second.id]) })
  )
  assert.deepEqual([readers.depth1, readers.depth2], [1, 1])
})

test('rows that do not add up to Umami give raw figures and a warning, never a guess', () => {
  const result = compareReaders(input({ stats: { visits: 3, visitors: 2, pageviews: 4 } }))
  assert.equal(result.readers, null)
  assert.equal(result.raw.visits, 3)
  assert.match(result.warnings[0], /left out/)
  assert.match(readerFiguresMarkdown(result), /\| Visits \| n\/a \| 3 \|/)
})

test('an empty span has no ratios', () => {
  const { readers } = compareReaders(
    input({ stats: { visits: 0, visitors: 0, pageviews: 0 }, rows: [], organicVisitors: null, depths: { depth1: 0, depth2: 0 } })
  )
  assert.deepEqual([readers.viewsPerVisit, readers.organicShare, readers.secondTextRate], [null, null, null])
})

test('a possible second text follows one from another page on the same device', () => {
  const at = (s) => `2026-12-15T10:00:${s}Z`
  const first = depth({ createdAt: at('00') })
  const reload = depth({ createdAt: at('01') })
  const second = depth({ createdAt: at('02'), urlPath: '/texts/b' })
  const other = depth({ createdAt: at('03'), sessionId: 's2', urlPath: '/texts/b' })
  assert.deepEqual(possibleSecondTexts([other, second, reload, first]).map((r) => r.id), [second.id])
})

test('statsHours: skips a part-hour at the start, takes the whole last hour, leaves a week alone', () => {
  const at = (s) => Date.parse(s)
  assert.deepEqual(statsHours({ startAt: at('2026-12-15T10:20:00Z'), endAt: at('2026-12-16T10:20:00Z') }), {
    startAt: at('2026-12-15T11:00:00Z'),
    endAt: at('2026-12-16T11:00:00Z') - 1,
  })
  const week = { startAt: at('2026-12-21T00:00:00Z'), endAt: at('2026-12-28T00:00:00Z') - 1 }
  assert.deepEqual(statsHours(week), week)
})

test('fetchEventRows halves a span with too many rows, and returns each row once', async () => {
  const all = Array.from({ length: 10 }, (_, i) => row({ createdAt: new Date(i * 1000).toISOString() }))
  const get = async (_path, { startAt, endAt }) => {
    const hit = all.filter((r) => Date.parse(r.createdAt) >= startAt && Date.parse(r.createdAt) <= endAt)
    return { data: hit.slice(0, 3), count: hit.length }
  }
  const got = await fetchEventRows({ get }, { startAt: 0, endAt: 9999 })
  assert.deepEqual(got.map((r) => r.id).sort(), all.map((r) => r.id).sort())
})

test('loadReaderFigures looks up depth only when that browser sent a second text', async () => {
  const data = rows()
  const lookups = []
  const umami = (suspectSeconds) => ({
    get: async (path, params) => {
      if (path.endsWith('/stats')) return { visits: 2, visitors: 2, pageviews: 3 }
      if (path.endsWith('/events')) return { data, count: data.length }
      if (path.endsWith('/metrics')) return [{ x: 'organicSearch', y: 1 }, { x: 'direct', y: 1 }]
      if (path.endsWith('/values')) return [{ value: '1', total: 2 }, { value: '2', total: params.os ? suspectSeconds : 1 }]
      lookups.push(path)
      return [{ dataKey: 'depth', numberValue: 2 }]
    },
  })
  const span = { startAt: 0, endAt: 1 }
  assert.equal((await loadReaderFigures(umami(0), span)).readers.secondTextRate, 1)
  assert.equal(lookups.length, 0)
  assert.deepEqual((await loadReaderFigures(umami(1), span)).warnings, [])
  assert.equal(lookups.length, 1)
  assert.match((await loadReaderFigures(umami(2), span)).warnings[0], /1 second-text event could not be tied/)
})
