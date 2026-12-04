import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayRef, todayEntry, todayWindow, upcomingDays } from './today'

const day = (s: string) => new Date(`${s}T00:00:00Z`)

test('references read as the Prayer Book prints them', () => {
  assert.equal(displayRef('Gen 1:20-2:3; Gen 3'), 'Genesis 1:20–2:3; 3')
  assert.equal(displayRef('Sir 38:1-end'), 'Ecclesiasticus 38:1 to end')
  assert.equal(displayRef('Heb 2; Heb 3:1-6'), 'Hebrews 2; 3:1–6')
})

test('a black-letter day keeps the weekday heading', () => {
  const e = todayEntry(day('2027-01-18'))
  assert.equal(e.heading, 'Monday after the Second Sunday after the Epiphany')
  assert.match(e.subheading ?? '', /Prisca/)
  assert.equal(e.pick?.slug, 'family-duty')
})

test('a moved feast says where it came from; a vigil and an Ember Day are noted', () => {
  assert.match(todayEntry(day('2027-04-06')).subheading ?? '', /moved from Thursday 25 March/)
  const sat = todayEntry(day('2026-12-19'))
  assert.equal(sat.notes.length, 2)
})

test('the window runs from yesterday to two days ahead, by London date', () => {
  // 23:30 UTC on 30 June is already 1 July in London (BST).
  assert.deepEqual(todayWindow(new Date('2026-06-30T23:30:00Z')).map((d) => d.date),
    ['2026-06-30', '2026-07-01', '2026-07-02', '2026-07-03'])
})

test('the week ahead lists seven days with their holy days and remembrances', () => {
  const week = upcomingDays(new Date(Date.UTC(2027, 0, 18)))
  assert.equal(week.length, 7)
  assert.equal(week[0].date, '2027-01-19')
  assert.equal(week[0].inDays, 1)
  assert.equal(week[6].date, '2027-01-25')
  assert.equal(week[6].holyDay, 'The Conversion of Saint Paul')
  assert.equal(week[6].ddmm, '25/01')
  // 21 January is Agnes in the 1662 calendar.
  assert.match(week[2].remembers ?? '', /Agnes/)
})
