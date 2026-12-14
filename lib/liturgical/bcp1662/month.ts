/**
 * The calendar by day and by month, for /today/<date> and /today/<month>.
 * Pure: the page adds only the library's rows (which picks are still
 * published, which authors keep a feast in the month).
 *
 * Every day page links to its neighbours, so the set of pages must be finite
 * or a crawler walks it for ever, rendering each one on the Hobby CPU bill.
 * The range runs from Advent Sunday 2026 to the last day the year's picks
 * cover; extending the picks extends the range.
 */

import picks2027 from './picks-2027.json'
import { addDays, BLACK_LETTER, holyDayOn, mmdd, resolveBcpDay, utc } from './calendar'
import type { Pick } from './picks'

const PICKS = picks2027.picks as Pick[]
const PICK_BY_DATE = new Map(PICKS.map((p) => [p.date, p]))

/** The first and last dates that have a day page. */
export const FIRST_DAY = '2026-11-29'
export const LAST_DAY = PICKS[PICKS.length - 1].date

export const MONTH_SLUGS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december'] as const
export type MonthSlug = (typeof MONTH_SLUGS)[number]
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December']
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const iso = (d: Date) => d.toISOString().slice(0, 10)
const parse = (s: string) => new Date(`${s}T00:00:00Z`)

export const monthName = (m0: number) => MONTH_NAMES[m0]
export const monthSlug = (m0: number): MonthSlug => MONTH_SLUGS[m0]

/** True when `s` is a real YYYY-MM-DD date inside the day-page range. */
export function isDayInRange(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = parse(s)
  if (Number.isNaN(d.getTime()) || iso(d) !== s) return false
  return s >= FIRST_DAY && s <= LAST_DAY
}

/** 'january' → 0, anything else → null. */
export function monthIndex(slug: string): number | null {
  const i = (MONTH_SLUGS as readonly string[]).indexOf(slug)
  return i < 0 ? null : i
}

/**
 * Which year /today/<month> shows: the coming occurrence of the month, or this
 * month, or the one just gone (so last month stays readable for a few weeks),
 * kept inside the day-page range.
 */
export function monthYear(m0: number, today: Date): number {
  const y = today.getUTCFullYear()
  const offset = m0 - today.getUTCMonth()
  let year = offset >= -1 ? y : y + 1
  const inRange = (yr: number) => {
    const first = iso(utc(yr, m0 + 1, 1))
    const last = iso(addDays(utc(m0 === 11 ? yr + 1 : yr, m0 === 11 ? 1 : m0 + 2, 1), -1))
    return last >= FIRST_DAY && first <= LAST_DAY
  }
  if (!inRange(year)) year = inRange(year + 1) ? year + 1 : year - 1
  return year
}

export type DayMark = 'red' | 'sunday' | 'black' | 'plain'

export type MonthDay = {
  date: string           // 'YYYY-MM-DD'
  day: number            // 1–31
  weekday: string        // 'Monday'
  ddmm: string           // 'DD/MM', as authors.feast_day stores it
  mark: DayMark
  /** The holy day kept, or the Sunday's name. */
  name: string | null
  /** Set when the 1928 rules moved the holy day here. */
  movedFrom: string | null
  /** True for a holy day that falls on a different date each year. */
  moveable: boolean
  /** The black-letter name the Kalendar prints against the date. */
  remembers: string | null
  pick: { slug: string; title: string; author: string } | null
  /** Whether a day page exists for this date. */
  linked: boolean
}

const MOVEABLE_KEYS = new Set(['ash_wednesday', 'monday_before_easter', 'tuesday_before_easter',
  'wednesday_before_easter', 'maundy_thursday', 'good_friday', 'easter_even', 'easter_monday', 'easter_tuesday',
  'ascension', 'whit_monday', 'whit_tuesday'])

const GREAT_SUNDAYS = new Set(['easter', 'whitsunday', 'trinity'])

function markOf(d: Date): Omit<MonthDay, 'date' | 'day' | 'weekday' | 'ddmm' | 'pick' | 'linked'> {
  const bcp = resolveBcpDay(d)
  const holy = holyDayOn(d)
  // The Kalendar prints a black-letter name whatever the 1928 rules do with
  // it, so the month shows it even on a Sunday; the day page says whether it
  // is kept.
  const printed = holy ? null : BLACK_LETTER[mmdd(d)] ?? null
  if (holy) {
    return {
      mark: 'red',
      name: holy.name,
      movedFrom: holy.transferredFrom ? `${holy.transferredFrom.getUTCDate()} ${MONTH_NAMES[holy.transferredFrom.getUTCMonth()]}` : null,
      moveable: MOVEABLE_KEYS.has(holy.key),
      remembers: null,
    }
  }
  // Easter Day, Whitsunday and Trinity Sunday are Sundays in the tables but
  // feasts in the Kalendar's sense, so they take the holy-day mark.
  if (bcp.sunday && GREAT_SUNDAYS.has(bcp.sunday.key)) {
    return { mark: 'red', name: bcp.sunday.name, movedFrom: null, moveable: true, remembers: null }
  }
  if (bcp.sunday) return { mark: 'sunday', name: bcp.sunday.name, movedFrom: null, moveable: false, remembers: printed }
  return { mark: printed ? 'black' : 'plain', name: null, movedFrom: null, moveable: false, remembers: printed }
}

/** Every day of a month, as the Kalendar keeps it that year. */
export function monthDays(year: number, m0: number): MonthDay[] {
  const out: MonthDay[] = []
  for (let d = utc(year, m0 + 1, 1); d.getUTCMonth() === m0; d = addDays(d, 1)) {
    const date = iso(d)
    const p = PICK_BY_DATE.get(date)
    out.push({
      date,
      day: d.getUTCDate(),
      weekday: WEEKDAY[d.getUTCDay()],
      ddmm: `${String(d.getUTCDate()).padStart(2, '0')}/${String(m0 + 1).padStart(2, '0')}`,
      ...markOf(d),
      pick: p ? { slug: p.slug, title: p.title, author: p.author } : null,
      linked: isDayInRange(date),
    })
  }
  return out
}

export type WeekDay = {
  date: string
  day: number
  weekdayShort: string   // 'Mon'
  mark: DayMark
  /** A short accessible name: the holy day, the Sunday or the remembrance. */
  title: string | null
  linked: boolean
}

/** The week, Sunday to Saturday, that holds a date. */
export function weekOf(date: string): WeekDay[] {
  const d = parse(date)
  const sunday = addDays(d, -d.getUTCDay())
  return Array.from({ length: 7 }, (_, k) => {
    const day = addDays(sunday, k)
    const m = markOf(day)
    return {
      date: iso(day),
      day: day.getUTCDate(),
      weekdayShort: WEEKDAY[k].slice(0, 3),
      mark: m.mark,
      title: m.name ?? m.remembers,
      linked: isDayInRange(iso(day)),
    }
  })
}

/** The dates either side of a day page, when they have pages of their own. */
export function neighbours(date: string): { prev: string | null; next: string | null } {
  const d = parse(date)
  const prev = iso(addDays(d, -1))
  const next = iso(addDays(d, 1))
  return { prev: isDayInRange(prev) ? prev : null, next: isDayInRange(next) ? next : null }
}
