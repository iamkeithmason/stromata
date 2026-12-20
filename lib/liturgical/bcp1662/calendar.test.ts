/**
 * Tests for the 1662 calendar and the 1871 lessons.
 *
 * The fixed cases are dates worked out by hand from the Prayer Book's own
 * tables (and, for the collisions, the 1928 rules), so a rule that is
 * self-consistently wrong cannot pass. The sweeps then check every day of
 * several years: each has a title, four lessons and its psalms.
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  emberDaysOf, fastsOn, holyDayOn, londonDate, nextHolyDay, psalterFor, resolveBcpDay,
  sundayOf, utc, vigilOn, addDays,
} from './calendar'
import { SLOTS, chaptersOf, readingsFor } from './lessons'
import data from './lessons-1871.json'

const iso = (d: Date) => d.toISOString().slice(0, 10)
const day = (s: string) => new Date(`${s}T00:00:00Z`)

test('Sundays are named as the Prayer Book names them', () => {
  const cases: Record<string, string> = {
    '2026-11-22': 'trinity27',   // the Sunday next before Advent takes the 27th's lessons
    '2026-11-15': 'trinity24',
    '2026-11-29': 'advent1',
    '2026-12-20': 'advent4',
    '2027-01-03': 'christmas2',
    '2027-01-10': 'epiphany1',
    '2027-01-17': 'epiphany2',
    '2027-01-24': 'septuagesima',
    '2027-02-14': 'lent1',
    '2027-03-21': 'lent6',
    '2027-03-28': 'easter',
    '2027-05-09': 'ascension1',
    '2027-05-16': 'whitsunday',
    '2027-05-23': 'trinity',
    '2027-05-30': 'trinity1',
  }
  for (const [date, key] of Object.entries(cases)) assert.equal(sundayOf(day(date)).key, key, date)
})

test('every Sunday of 2026–2032 has its lessons in the table', () => {
  for (let d = day('2026-01-04'); d < day('2033-01-01'); d = addDays(d, 7)) {
    const s = resolveBcpDay(d)
    if (s.holyDay) continue
    assert.ok((data.sundays as Record<string, unknown>)[s.sunday!.key], `${iso(d)} ${s.sunday!.key}`)
  }
})

test('Christmas 2026 is a Friday and not a fast', () => {
  const d = day('2026-12-25')
  assert.equal(d.getUTCDay(), 5)
  assert.deepEqual(fastsOn(d), [])
  assert.equal(holyDayOn(d)?.key, 'christmas')
  assert.ok(fastsOn(day('2026-12-24')).includes('vigil'))
})

test('Advent Ember Days 2026 fall on 16, 18 and 19 December', () => {
  const advent = emberDaysOf(2026).slice(9).map(iso)
  assert.deepEqual(advent, ['2026-12-16', '2026-12-18', '2026-12-19'])
  // Lent 2027: the week after the First Sunday in Lent (14 Feb).
  assert.deepEqual(emberDaysOf(2027).slice(0, 3).map(iso), ['2027-02-17', '2027-02-19', '2027-02-20'])
})

test('a feast on a Monday keeps its vigil on the Saturday', () => {
  // St Thomas, Monday 21 December 2026.
  assert.match(vigilOn(day('2026-12-19')) ?? '', /Thomas/)
  assert.equal(vigilOn(day('2026-12-20')), null)
  // St Andrew, Monday 30 November 2026.
  assert.match(vigilOn(day('2026-11-28')) ?? '', /Andrew/)
})

test('the Annunciation on Maundy Thursday 2027 moves to the Tuesday after Easter 1', () => {
  assert.equal(holyDayOn(day('2027-03-25'))?.key, 'maundy_thursday')
  const moved = holyDayOn(day('2027-04-06'))
  assert.equal(moved?.key, 'annunciation')
  assert.equal(iso(moved!.transferredFrom!), '2027-03-25')
})

test('a red-letter day on an ordinary Sunday replaces the Sunday', () => {
  // St John the Evangelist, Sunday 27 December 2026.
  const r = readingsFor(day('2026-12-27'))
  assert.equal(r.day.holyDay?.key, 'john')
  assert.equal(r.lessons.M1?.ref, 'Exod 33:9-23')
  assert.equal(r.lessons.M2?.ref, 'John 13:23-35')
})

test('St Mark and St Philip & St James move when Easter is 25 April (2038)', () => {
  // Easter 2038 is 25 April; Easter 1 is 2 May.
  assert.equal(holyDayOn(day('2038-05-04'))?.key, 'philip_james')
  assert.equal(holyDayOn(day('2038-05-06'))?.key, 'mark')
})

test('lesser days lapse on Sundays and in Holy Week', () => {
  assert.equal(resolveBcpDay(day('2026-12-13')).commemoration, null)   // Lucy, a Sunday
  assert.equal(resolveBcpDay(day('2027-12-13')).commemoration, 'Lucy, Virgin and Martyr')
})

test('fasts: Lent weekdays, Fridays, Rogation days', () => {
  assert.deepEqual(fastsOn(day('2027-02-10')), ['lent'])            // Ash Wednesday
  assert.deepEqual(fastsOn(day('2027-02-14')), [])                  // a Sunday in Lent
  assert.ok(fastsOn(day('2027-05-03')).includes('rogation'))        // Monday before Ascension (6 May)
  assert.deepEqual(fastsOn(day('2027-07-09')), ['friday'])
})

test('psalter: the 31st repeats the 30th; Whitsunday has proper psalms', () => {
  assert.deepEqual(psalterFor(day('2027-01-31')), psalterFor(day('2027-01-30')))
  assert.equal(psalterFor(day('2027-01-01')).morning, '1-5')
  const w = readingsFor(day('2027-05-16')).psalms
  assert.equal(w.proper, true)
  assert.equal(w.morning, '48, 68')
})

test('the day turns over at midnight in London', () => {
  assert.equal(iso(londonDate(new Date('2026-06-30T23:30:00Z'))), '2026-07-01')  // BST
  assert.equal(iso(londonDate(new Date('2026-12-31T23:30:00Z'))), '2026-12-31')  // GMT
})

test('a few days read as printed', () => {
  const r = readingsFor(day('2027-01-02'))   // a Saturday
  assert.equal(r.lessons.M1?.ref, 'Gen 1:1-19')
  assert.equal(r.lessons.E1?.ref, 'Gen 1:20-2:3')
  const a = readingsFor(day('2026-11-29'))   // Advent Sunday
  assert.equal(a.lessons.M1?.ref, 'Isa 1')
  assert.equal(a.lessons.E1?.alternative, 'Isa 4:2-6')
  assert.equal(a.lessons.M2?.from, 'daily')
})

test('every day of 2026–2032 has a title, four lessons and psalms', () => {
  for (let d = day('2026-01-01'); d < day('2033-01-01'); d = addDays(d, 1)) {
    const r = readingsFor(d)
    assert.ok(r.day.title, iso(d))
    for (const slot of SLOTS) assert.ok(r.lessons[slot], `${iso(d)} ${slot}`)
    assert.ok(r.psalms.morning && r.psalms.evening, iso(d))
    assert.ok(chaptersOf(r).length >= 2, `${iso(d)} chapters`)
  }
})

test('every reference in the table parses and stays inside its chapters', () => {
  const kjv = new Set<string>()
  // Chapter keys known to the site's KJV ("Gen.1"); the Apocrypha is not in it.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const verses = require('../../scripture/data/kjv.json') as Record<string, unknown>
  for (const k of Object.keys(verses)) kjv.add(k.split('.').slice(0, 2).join('.'))
  const apocrypha = new Set(['Wis', 'Sir', 'Bar'])
  const all: string[] = []
  const walk = (o: unknown) => {
    if (typeof o === 'string') all.push(o)
    else if (o && typeof o === 'object') Object.values(o).forEach(walk)
  }
  walk(data.daily); walk(data.sundays); walk(data.holyDays)
  const refs = all.filter((s) => s !== '' && !/^[a-z_]+$/.test(s))
  assert.ok(refs.length > 1500)
  for (const ref of refs) {
    for (const part of ref.split('; ')) {
      const m = part.match(/^(\S+) (\d+)(?::(\d+))?(?:-(?:(\d+):)?(\d+|end))?$/)
      assert.ok(m, `unparsed: ${ref}`)
      const [, book, c] = m!
      if (!apocrypha.has(book)) assert.ok(kjv.has(`${book}.${c}`), `no chapter: ${ref}`)
    }
  }
})

test('the next holy day is found', () => {
  const n = nextHolyDay(utc(2026, 12, 5))
  assert.equal(n.day.key, 'thomas')
  assert.equal(n.inDays, 16)
})
