/**
 * The day's lessons and psalms, from the 1871 Table of Lessons.
 *
 * The data (lessons-1871.json) was checked day by day against a printed 1880
 * Prayer Book; its `_source` and `_notation` say how to read it. Here we only
 * decide which table answers for a day, in the order the 1871 rubric gives:
 *
 *   1. A holy day's proper lessons, where the table of proper lessons has them.
 *   2. Otherwise, on a Sunday, the Sunday's proper first lessons.
 *   3. Otherwise, and for any lesson still unfilled, the calendar's daily course.
 *
 * "Whensoever Proper Psalms or Lessons are appointed, then the Psalms and
 * Lessons of ordinary course … shall be omitted for that time."
 */

import data from './lessons-1871.json'
import { mmdd, psalterFor, resolveBcpDay, type BcpDay, type Psalms } from './calendar'

export type Slot = 'M1' | 'M2' | 'E1' | 'E2'
export const SLOTS: Slot[] = ['M1', 'M2', 'E1', 'E2']

export type Lesson = {
  /** Canonical reference, e.g. "Gen 1:1-19" or "Heb 2; Heb 3:1-6". */
  ref: string
  /** The "or" lesson the Sunday table allows at Evensong, when there is one. */
  alternative?: string
  /** Which table it came from. */
  from: 'holy-day' | 'sunday' | 'daily'
}

export type DayReadings = {
  day: BcpDay
  lessons: Record<Slot, Lesson | null>
  psalms: Psalms
}

type Cells = Partial<Record<Slot | 'E1alt' | 'E2alt', string | null>>
const DAILY = data.daily as Record<string, Cells & { proper?: string }>
const SUNDAYS = data.sundays as Record<string, Cells>
const HOLY = data.holyDays as Record<string, Cells>
const PROPER_PSALMS = data.properPsalms as Record<string, { M: number[]; E: number[] }>

/** Which proper-psalm set a day takes: the six days the 1662 book names. */
function properPsalmKey(day: BcpDay): string | null {
  const k = day.holyDay?.key
  if (k === 'christmas' || k === 'ash_wednesday' || k === 'good_friday' || k === 'ascension') return k
  if (day.sunday?.key === 'easter' || day.sunday?.key === 'whitsunday') return day.sunday.key
  return null
}

/**
 * The calendar row for a date. In a leap year St Matthias moves to 25
 * February, so the 24th, whose printed row is blank for him, reads the 23rd's
 * lessons again, and the 25th reads St Matthias's with the 24th's second
 * lessons. Leap-year handling is our reading of the 1662 rule, not printed in
 * the 1871 table; the first leap year after launch is 2028.
 */
function dailyCells(date: Date): Cells {
  const key = mmdd(date)
  const y = date.getUTCFullYear()
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
  if (leap && key === '02-24') return DAILY['02-23']
  if (leap && key === '02-25') return DAILY['02-24']
  return DAILY[key] ?? {}
}

export function readingsFor(date: Date): DayReadings {
  const day = resolveBcpDay(date)
  const daily = dailyCells(date)
  const holy = day.holyDay ? HOLY[day.holyDay.key] : undefined
  // A Sunday's own lessons give way when a holy day with proper lessons is kept.
  const sunday = day.sunday && !holy ? SUNDAYS[day.sunday.key] : undefined

  const vacatedKey = (DAILY[mmdd(date)] ?? {}).proper
  const vacated = vacatedKey ? HOLY[vacatedKey] : undefined

  const lessons = {} as Record<Slot, Lesson | null>
  for (const slot of SLOTS) {
    const alt = slot === 'E1' ? 'E1alt' : slot === 'E2' ? 'E2alt' : null
    if (holy?.[slot]) {
      lessons[slot] = { ref: holy[slot]!, from: 'holy-day' }
    } else if (sunday?.[slot]) {
      lessons[slot] = { ref: sunday[slot]!, from: 'sunday', ...(alt && sunday[alt] ? { alternative: sunday[alt]! } : {}) }
    } else if (daily[slot]) {
      lessons[slot] = { ref: daily[slot]!, from: 'daily' }
    } else if (vacated?.[slot]) {
      // The feast printed for this date was moved by the 1928 rules, so the
      // calendar's cell is blank. Its proper lessons are the only ones
      // printed for the date; read them here as well as on the new day.
      lessons[slot] = { ref: vacated[slot]!, from: 'holy-day' }
    } else {
      lessons[slot] = null
    }
  }

  const proper = properPsalmKey(day)
  const psalms: Psalms = proper
    ? { morning: PROPER_PSALMS[proper].M.join(', '), evening: PROPER_PSALMS[proper].E.join(', '), proper: true }
    : psalterFor(date)

  return { day, lessons, psalms }
}

/** The chapters one reference touches, as OSIS "Book.Chapter" keys. */
export function chaptersOfRef(ref: string): string[] {
  const out: string[] = []
  for (const part of ref.split('; ')) {
    const m = part.match(/^(\S+) (\d+)(?::\d+)?(?:-(?:(\d+):)?(?:\d+|end))?$/)
    if (!m) continue
    const [, book, from, to] = m
    for (let c = Number(from); c <= Number(to ?? from); c++) out.push(`${book}.${c}`)
  }
  return out
}

/** The chapters a day's lessons touch, as OSIS "Book.Chapter" keys, for matching texts. */
export function chaptersOf(readings: DayReadings): string[] {
  const out = new Set<string>()
  for (const slot of SLOTS) {
    const ref = readings.lessons[slot]?.ref
    if (ref) chaptersOfRef(ref).forEach((c) => out.add(c))
  }
  return [...out]
}
