/**
 * The church year as a ribbon: where a day sits between one Advent Sunday and
 * the next, the seasons it passes through, and the holy days along the way.
 * Plain data for /today to draw; pure, so the arithmetic is tested.
 *
 * The seasons are the site's six (lib/liturgical/year.ts) and their colours are
 * the site's season tokens. The 1662 book names no liturgical colours, so the
 * page says the colours are ours.
 */

import { adventSunday, pentecost, resolveSeason, type Season } from '../year'
import { addDays, holyDayOn, RED_LETTER } from './calendar'

export type RibbonSegment = { season: Season; label: string; from: number; to: number }
export type RibbonTick = { at: number; name: string; next: boolean }
export type Ribbon = {
  /** Days in this church year (364 or 371). */
  length: number
  /** Today's index, 0 = Advent Sunday. */
  at: number
  segments: RibbonSegment[]
  ticks: RibbonTick[]
  /** The next season to begin, and in how many days. */
  nextSeason: { label: string; inDays: number } | null
  season: string
}

export const SEASON_LABEL: Record<Season, string> = {
  advent: 'Advent', christmas: 'Christmas', epiphany: 'Epiphany',
  lent: 'Lent', eastertide: 'Easter', trinitytide: 'Trinity',
}

/** Holy days worth a tick: the red-letter days and the great moveable ones. */
const TICKED = new Set<string>([...Object.keys(RED_LETTER), 'ash_wednesday', 'good_friday', 'ascension'])

const DAY = 86_400_000
const between = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY)

export function ribbonFor(when: Date): Ribbon {
  // Whole days only: the calendar date, whatever the hour.
  const date = new Date(Date.UTC(when.getUTCFullYear(), when.getUTCMonth(), when.getUTCDate()))
  const y = date.getUTCFullYear()
  const thisAdvent = adventSunday(y)
  const start = date >= thisAdvent ? thisAdvent : adventSunday(y - 1)
  const next = adventSunday(start.getUTCFullYear() + 1)
  const length = between(start, next)
  const at = between(start, date)

  const segments: RibbonSegment[] = []
  const ticks: RibbonTick[] = []
  let nextTickMarked = false
  for (let i = 0; i < length; i++) {
    const d = addDays(start, i)
    // Whitsunday and its week are a stretch of their own, in Easter's colour:
    // the site's Trinity season starts the day after Whitsunday, but Trinity
    // Sunday is a week later, so this keeps the ribbon from saying "Trinity
    // in 1 day" on Whitsunday.
    const whit = pentecost(d.getUTCFullYear())
    const whitsunWeek = d >= whit && d < addDays(whit, 7)
    const season: Season = whitsunWeek ? 'eastertide' : resolveSeason(d).season
    const label = whitsunWeek ? 'Whitsun' : SEASON_LABEL[season]
    const last = segments[segments.length - 1]
    if (last && last.label === label) last.to = i
    else segments.push({ season, label, from: i, to: i })
    const h = holyDayOn(d)
    if (h && TICKED.has(h.key)) {
      const isNext = !nextTickMarked && i > at
      if (isNext) nextTickMarked = true
      ticks.push({ at: i, name: h.name, next: isNext })
    }
  }
  const current = segments.find((s) => s.from <= at && at <= s.to)!
  const following = segments.find((s) => s.from > at)
  return {
    length, at, segments, ticks,
    season: current.label,
    // In the last season of the year the next one is the coming Advent.
    nextSeason: following
      ? { label: following.label, inDays: following.from - at }
      : { label: SEASON_LABEL.advent, inDays: length - at },
  }
}
