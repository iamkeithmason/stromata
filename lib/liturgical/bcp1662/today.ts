/**
 * What /today and the homepage strip show for a date, as plain serialisable
 * data. Pure apart from the year's picks file, so the page only adds the
 * library's own rows (title, summary, author link) for the picked texts.
 *
 * The page is cached, but the day turns over at midnight in London, so the
 * page renders a short window of days and the browser shows the right one.
 */

import picks2027 from './picks-2027.json'
import { rememberedOn, type Person } from './people'
import { addDays, londonDate, nextHolyDay, resolveBcpDay, type Fast } from './calendar'
import { chaptersOfRef, readingsFor, type Slot } from './lessons'
import { ribbonFor, type Ribbon } from './ribbon'
import type { Pick } from './picks'
import { BOOKS } from './books'

/** The day /today goes live and the homepage strip first shows (Keith, 4 Dec 2026). */
export const LAUNCH = '2027-01-18'

const PICKS = new Map<string, Pick>((picks2027.picks as Pick[]).map((p) => [p.date, p]))

export type TodayLesson = {
  label: string
  ref: string
  alternative?: string
  /** OSIS chapter keys the lesson touches ('Gen.26'), for linking to /scripture. */
  chapters: string[]
}

export type TodayEntry = {
  date: string             // 'YYYY-MM-DD'
  dateLabel: string        // 'Monday 18 January 2027'
  heading: string
  subheading: string | null
  notes: string[]          // vigil and fasts, in words
  morning: { psalms: string; lessons: TodayLesson[] }
  evening: { psalms: string; lessons: TodayLesson[] }
  properPsalms: boolean
  next: { name: string; dateLabel: string; inDays: number }
  pick: Pick | null
  ribbon: Ribbon
  /** The next seven days, each with what the calendar keeps or remembers on it (may be neither). */
  upcoming: UpcomingDay[]
  /** Who or what the calendar keeps that day, for the person card (people.json). */
  remembered: Person | null
}

export type UpcomingDay = {
  date: string             // 'YYYY-MM-DD'
  ddmm: string             // 'DD/MM', as authors.feast_day stores it
  dateLabel: string        // 'Thursday 21 January'
  inDays: number
  holyDay: string | null   // a red-letter day or moveable feast kept that day
  remembers: string | null // the black-letter name printed against it
}

/** The week ahead, for /today's "Coming up" list. */
export function upcomingDays(date: Date, n = 7): UpcomingDay[] {
  return Array.from({ length: n }, (_, k) => {
    const d = addDays(date, k + 1)
    const day = resolveBcpDay(d)
    return {
      date: iso(d),
      ddmm: `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
      dateLabel: shortDate(d),
      inDays: k + 1,
      holyDay: day.holyDay?.name ?? null,
      remembers: day.commemoration,
    }
  })
}

const iso = (d: Date) => d.toISOString().slice(0, 10)
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const longDate = (d: Date) => `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`
const shortDate = (d: Date) => `${WEEKDAY[d.getUTCDay()]} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`


/** "Gen 1:20-2:3; Gen 3" → "Genesis 1:20–2:3; 3". Ranges take an en dash. */
export function displayRef(ref: string): string {
  let last = ''
  return ref.split('; ').map((part) => {
    const [book, rest] = [part.slice(0, part.indexOf(' ')), part.slice(part.indexOf(' ') + 1)]
    const tail = rest.replace('-end', ' to end').replace('-', '–')
    const out = book === last ? tail : `${BOOKS[book] ?? book} ${tail}`
    last = book
    return out
  }).join('; ')
}

const FAST_WORDS: Record<Fast, string> = {
  lent: 'a weekday in Lent', ember: 'an Ember Day', rogation: 'a Rogation Day', friday: 'a Friday', vigil: 'a vigil',
}

export function todayEntry(date: Date): TodayEntry {
  const r = readingsFor(date)
  const { day } = r
  const weekday = WEEKDAY[date.getUTCDay()]
  const weekLine = `${weekday} after ${day.week.name.replace(/^The /, 'the ')}`
  const own = day.holyDay?.name ?? day.sunday?.name ?? null
  // A black-letter name is a remembrance, not a service, so it never heads the day.
  const heading = own ?? weekLine
  const sub: string[] = []
  if (own && day.holyDay?.transferredFrom) sub.push(`Kept today, moved from ${shortDate(day.holyDay.transferredFrom)}`)
  if (day.commemoration) sub.push(`The calendar remembers ${day.commemoration}`)

  const notes: string[] = []
  if (day.vigil) notes.push(`The Vigil of ${day.vigil.replace(/^The /, 'the ')}.`)
  const fasts = day.fasts.filter((f) => f !== 'vigil')
  if (fasts.length) notes.push(`A day of fasting or abstinence: ${fasts.map((f) => FAST_WORDS[f]).join(', ')}.`)

  const lesson = (slot: Slot, label: string): TodayLesson[] => {
    const l = r.lessons[slot]
    if (!l) return []
    return [{ label, ref: displayRef(l.ref), chapters: chaptersOfRef(l.ref), ...(l.alternative ? { alternative: displayRef(l.alternative) } : {}) }]
  }
  const next = nextHolyDay(date)
  return {
    date: iso(date),
    dateLabel: longDate(date),
    heading,
    subheading: sub.join(' · ') || null,
    notes,
    morning: { psalms: r.psalms.morning.replace('-', '–'), lessons: [...lesson('M1', 'First lesson'), ...lesson('M2', 'Second lesson')] },
    evening: { psalms: r.psalms.evening.replace('-', '–'), lessons: [...lesson('E1', 'First lesson'), ...lesson('E2', 'Second lesson')] },
    properPsalms: r.psalms.proper,
    next: { name: next.day.name, dateLabel: shortDate(next.date), inDays: next.inDays },
    pick: PICKS.get(iso(date)) ?? null,
    ribbon: ribbonFor(date),
    upcoming: upcomingDays(date),
    remembered: rememberedOn(date),
  }
}

/** Yesterday to two days ahead of the London date at `now`: enough for an hourly cache. */
export function todayWindow(now: Date = new Date()): TodayEntry[] {
  const today = londonDate(now)
  return [-1, 0, 1, 2].map((n) => todayEntry(addDays(today, n)))
}
