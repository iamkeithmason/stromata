import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ribbonFor } from './ribbon'

const at = (iso: string) => ribbonFor(new Date(`${iso}T12:00:00Z`))

test('launch day sits in Epiphany, counted from Advent Sunday', () => {
  const r = at('2027-01-18')
  assert.equal(r.season, 'Epiphany')
  assert.equal(r.length, 364)
  assert.equal(r.at, 50)
  assert.deepEqual(r.nextSeason, { label: 'Lent', inDays: 23 })
  assert.match(r.ticks.find((t) => t.next)!.name, /Conversion of Saint Paul/)
})

test('segments cover the year end to end, with at most one next tick', () => {
  for (const d of ['2026-11-29', '2027-04-01', '2027-08-15', '2027-11-27']) {
    const r = at(d)
    assert.equal(r.segments[0].from, 0)
    assert.equal(r.segments.at(-1)!.to, r.length - 1)
    for (let i = 1; i < r.segments.length; i++) assert.equal(r.segments[i].from, r.segments[i - 1].to + 1)
    assert.ok(r.at >= 0 && r.at < r.length, d)
    assert.ok(r.ticks.filter((t) => t.next).length <= 1)
  }
})

test('Advent Sunday is day one of a new year', () => {
  const r = at('2026-11-29')
  assert.equal(r.at, 0)
  assert.equal(r.season, 'Advent')
})

test('Whitsunday counts down to Trinity Sunday, a week on', () => {
  const r = at('2027-05-16')
  assert.equal(r.season, 'Whitsun')
  assert.deepEqual(r.nextSeason, { label: 'Trinity', inDays: 7 })
  assert.deepEqual(at('2027-05-15').nextSeason, { label: 'Whitsun', inDays: 1 })
})

test('the last days before Advent still count down to Advent', () => {
  for (const [d, n] of [['2027-11-26', 2], ['2027-11-27', 1]] as const) {
    assert.deepEqual(at(d).nextSeason, { label: 'Advent', inDays: n }, d)
  }
})
