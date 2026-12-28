import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildWeekPoints, completeWeeks, markersInWeeks, sumEventByWeek, weekStartUTC } from './weekly'

test('a week starts on Monday, and a Sunday belongs to the week before', () => {
  assert.equal(new Date(weekStartUTC(new Date('2026-12-21T11:52:00Z'))).toISOString().slice(0, 10), '2026-12-21')
  assert.equal(new Date(weekStartUTC(new Date('2026-12-20T23:59:00Z'))).toISOString().slice(0, 10), '2026-12-14')
  assert.equal(new Date(weekStartUTC(new Date('2026-12-16T08:00:00Z'))).toISOString().slice(0, 10), '2026-12-14')
})

test('only complete weeks, oldest first, ending before the current week', () => {
  const weeks = completeWeeks(new Date('2026-12-21T11:52:00Z'), 3)
  assert.deepEqual(
    weeks.map((w) => new Date(w.startAt).toISOString().slice(0, 10)),
    ['2026-11-30', '2026-12-07', '2026-12-14']
  )
  assert.equal(new Date(weeks[2].endAt).toISOString(), '2026-12-20T23:59:59.999Z')
})

test('reader-return days are summed into their week; other events and stray days are ignored', () => {
  const weeks = completeWeeks(new Date('2026-12-21T00:00:00Z'), 2) // 7 Dec, 14 Dec
  const series = [
    { x: 'reader-return', t: '2026-12-07T00:00:00Z', y: 2 },
    { x: 'reader-return', t: '2026-12-13T00:00:00Z', y: 3 },
    { x: 'reader-return', t: '2026-12-14T00:00:00Z', y: 4 },
    { x: 'weekly-reader', t: '2026-12-14T00:00:00Z', y: 99 },
    { x: 'reader-return', t: '2026-12-21T00:00:00Z', y: 50 }, // current, incomplete week
    { x: 'reader-return', t: 'not a date', y: 7 },
  ]
  assert.deepEqual(sumEventByWeek(series, 'reader-return', weeks), [5, 4])
  assert.deepEqual(sumEventByWeek(null, 'reader-return', weeks), [0, 0])
})

test('repeat visits match the tile definition, and untracked weeks are unknown, not zero', () => {
  const weeks = completeWeeks(new Date('2026-09-28T00:00:00Z'), 2) // 14 Sep, 21 Sep
  const points = buildWeekPoints(
    weeks,
    [{ visitors: 39, visits: 51 }, { visitors: { value: 118 }, visits: { value: 131 } }],
    [0, 1],
    '2026-09-21'
  )
  assert.deepEqual(
    points.map((p) => [p.start, p.repeatVisits, p.returningReaders]),
    [
      ['2026-09-14', 12, null],
      ['2026-09-21', 13, 1],
    ]
  )
})

test('repeat visits never go negative on a malformed answer', () => {
  const [p] = buildWeekPoints(completeWeeks(new Date('2026-12-21T00:00:00Z'), 1), [{ visitors: 5, visits: 3 }], [0])
  assert.equal(p.repeatVisits, 0)
})

test('markers land in their week and those outside the chart are dropped', () => {
  const weeks = completeWeeks(new Date('2026-12-21T00:00:00Z'), 4) // 23 Nov – 20 Dec
  const found = markersInWeeks(weeks, [
    { date: '2026-11-26', label: 'release' },
    { date: '2026-12-20', label: 'test closes' },
    { date: '2026-12-21', label: 'future' },
    { date: '2026-01-01', label: 'past' },
  ])
  assert.deepEqual(
    found.map((m) => [m.label, m.week]),
    [
      ['release', 0],
      ['test closes', 3],
    ]
  )
})
