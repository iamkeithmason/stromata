import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LAUNCH } from './today'
import { PICKS_BEGIN } from '../../../app/today/DayArticle'
import { FIRST_DAY, LAST_DAY, isDayInRange, monthDays, monthIndex, monthYear, neighbours, weekOf } from './month'

const day = (s: string) => new Date(`${s}T00:00:00Z`)

test('the day pages run from Advent Sunday 2026 to the last pick, and no further', () => {
  assert.equal(FIRST_DAY, '2026-11-29')
  assert.equal(LAST_DAY, '2028-01-17')
  assert.equal(isDayInRange('2027-01-25'), true)
  assert.equal(isDayInRange('2026-11-28'), false)
  assert.equal(isDayInRange('2028-01-18'), false)
  // Not a date, or not a real one.
  assert.equal(isDayInRange('2027-02-30'), false)
  assert.equal(isDayInRange('january'), false)
  assert.equal(isDayInRange('2027-1-25'), false)
})

test('month slugs', () => {
  assert.equal(monthIndex('january'), 0)
  assert.equal(monthIndex('December'), null)
  assert.equal(monthIndex('2027-01-25'), null)
})

test('a month page shows the coming month, this month or the one just gone', () => {
  const dec10 = day('2026-12-10')
  assert.equal(monthYear(0, dec10), 2027)   // January ahead
  assert.equal(monthYear(11, dec10), 2026)  // this December
  assert.equal(monthYear(10, dec10), 2026)  // the month just gone stays readable
  assert.equal(monthYear(5, day('2027-08-02')), 2028 - 1) // June 2028 is past the range, so June 2027
  assert.equal(monthYear(0, day('2027-12-20')), 2028)
})

test('January 2027 as the Kalendar keeps it', () => {
  const jan = monthDays(2027, 0)
  assert.equal(jan.length, 31)
  const by = (d: number) => jan[d - 1]
  assert.equal(by(25).mark, 'red')
  assert.match(by(25).name ?? '', /Conversion of Saint Paul/)
  assert.equal(by(18).mark, 'black')
  assert.match(by(18).remembers ?? '', /Prisca/)
  assert.equal(by(24).mark, 'sunday')
  assert.match(by(24).name ?? '', /Septuagesima/)
  assert.equal(by(18).pick?.slug, 'family-duty')
  assert.equal(by(1).linked, true)
})

test('moveable feasts sit in the month they fall in that year', () => {
  const feb = monthDays(2027, 1)
  const ash = feb.find((d) => d.moveable)
  assert.equal(ash?.date, '2027-02-10')
  assert.match(ash?.name ?? '', /Ash Wednesday/)
  // A feast moved by the 1928 rules says where from.
  const apr = monthDays(2027, 3)
  assert.match(apr.find((d) => d.date === '2027-04-06')?.movedFrom ?? '', /25 March/)
})

test('the week runs Sunday to Saturday around the day', () => {
  const w = weekOf('2027-01-27')
  assert.deepEqual(w.map((d) => d.date), ['2027-01-24', '2027-01-25', '2027-01-26', '2027-01-27', '2027-01-28', '2027-01-29', '2027-01-30'])
  assert.equal(w[0].mark, 'sunday')
  assert.equal(w[1].mark, 'red')
  assert.equal(w[0].weekdayShort, 'Sun')
})

test('neighbours stop at the ends of the range', () => {
  assert.deepEqual(neighbours('2026-11-29'), { prev: null, next: '2026-11-30' })
  assert.deepEqual(neighbours('2028-01-17'), { prev: '2028-01-16', next: null })
})

test('Easter Day, Whitsunday and Trinity Sunday are marked as holy days', () => {
  const mar = monthDays(2027, 2)
  const easter = mar.find((d) => d.date === '2027-03-28')
  assert.equal(easter?.mark, 'red')
  assert.equal(easter?.name, 'Easter Day')
  const may = monthDays(2027, 4)
  assert.equal(may.find((d) => d.date === '2027-05-16')?.mark, 'red')
  assert.match(may.find((d) => d.date === '2027-05-16')?.name ?? '', /Whitsunday/)
  assert.equal(may.find((d) => d.date === '2027-05-23')?.mark, 'red')
  assert.equal(weekOf('2027-03-28')[0].mark, 'red')
})

test('the day view knows when the picks begin', () => {
  assert.equal(PICKS_BEGIN, LAUNCH)
})
