// Weekly trend for the admin analytics North Star: pure helpers, no I/O.
//
// Two weekly series sit side by side on /admin/analytics, and they answer
// different questions, so neither is dressed up as the other:
//
//   - Repeat visits (Umami /stats per week: visits − visitors). A visit beyond a
//     visitor's first *within that week*. Same definition as the range tile.
//   - Returning readers (`reader-return` events per week, one events/series
//     call). Fired once per device when it visits in a different ISO week from
//     its last visit (app/components/TrackReaderReturn.tsx), so it is the
//     closer match for "returning readers per week". It counts devices, not
//     people, and has only reached Umami since the 21 Sep 2026 fix.
//
// Weeks run Monday 00:00 to Sunday 23:59:59.999 UTC (London is UTC in winter
// and an hour ahead in summer; immaterial at week granularity, and the same
// convention the month selector uses). Only complete weeks are charted.

const DAY = 86_400_000
const WEEK = 7 * DAY

export type WeekWindow = { startAt: number; endAt: number }

export type WeekPoint = {
  start: string // YYYY-MM-DD, the Monday
  startAt: number
  endAt: number
  visitors: number
  visits: number
  repeatVisits: number
  returningReaders: number | null // null before reader-return was tracked
}

export type WeekMarker = { date: string; label: string }

// `reader-return` never reached Umami before this week (CHANGELOG 2026-09-21,
// "Three mount-time events were never reaching Umami"). Earlier weeks are
// unknown, not zero.
export const READER_RETURN_SINCE = '2026-09-21'

// Dated changes that retention work should be read against. Add a line when a
// release or test window lands; markers outside the charted weeks are skipped.
export const WEEK_MARKERS: WeekMarker[] = [
  { date: '2026-09-21', label: 'reader-return starts reaching Umami' },
  { date: '2026-11-26', label: 'Email signup and resume marker live (release #263)' },
  { date: '2026-12-20', label: 'Next-reads test closes' },
  { date: '2026-12-21', label: 'Return-lever tests open (to 17 Jan)' },
  { date: '2027-01-17', label: 'Return-lever tests close' },
  { date: '2027-01-18', label: '/today launches' },
]

export const DEFAULT_WEEKS = 16

const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** Monday 00:00 UTC of the week containing `now`. */
export function weekStartUTC(now: Date): number {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const daysSinceMonday = (now.getUTCDay() + 6) % 7
  return midnight - daysSinceMonday * DAY
}

/** The last `count` complete Monday–Sunday weeks before `now`, oldest first. */
export function completeWeeks(now: Date, count = DEFAULT_WEEKS): WeekWindow[] {
  const thisMonday = weekStartUTC(now)
  return Array.from({ length: count }, (_, i) => {
    const startAt = thisMonday - (count - i) * WEEK
    return { startAt, endAt: startAt + WEEK - 1 }
  })
}

type SeriesRow = { x?: string; t?: string; y?: number }

/**
 * Sum one event's daily counts from Umami's events/series into the weeks.
 * Rows for other events, or outside every week, are ignored.
 */
export function sumEventByWeek(series: unknown, eventName: string, weeks: WeekWindow[]): number[] {
  const totals = weeks.map(() => 0)
  if (!Array.isArray(series) || weeks.length === 0) return totals
  for (const row of series as SeriesRow[]) {
    if (row?.x !== eventName || !row.t) continue
    const at = Date.parse(row.t)
    if (Number.isNaN(at)) continue
    const i = weeks.findIndex((w) => at >= w.startAt && at <= w.endAt)
    if (i >= 0) totals[i] += Number(row.y) || 0
  }
  return totals
}

const num = (x: unknown): number => {
  if (typeof x === 'number') return x
  if (x && typeof x === 'object' && 'value' in x) return Number((x as { value: unknown }).value) || 0
  return Number(x) || 0
}

/** Join per-week /stats answers and the reader-return totals into chart points. */
export function buildWeekPoints(
  weeks: WeekWindow[],
  stats: unknown[],
  readerReturns: number[],
  trackedSince = READER_RETURN_SINCE
): WeekPoint[] {
  const since = Date.parse(`${trackedSince}T00:00:00Z`)
  return weeks.map((w, i) => {
    const s = (stats[i] ?? {}) as Record<string, unknown>
    const visitors = num(s.visitors)
    const visits = num(s.visits)
    return {
      start: isoDay(w.startAt),
      startAt: w.startAt,
      endAt: w.endAt,
      visitors,
      visits,
      repeatVisits: Math.max(0, visits - visitors),
      returningReaders: w.endAt < since ? null : (readerReturns[i] ?? 0),
    }
  })
}

/** Markers that fall inside the charted weeks, with the index of their week. */
export function markersInWeeks(weeks: WeekWindow[], markers = WEEK_MARKERS) {
  const out: (WeekMarker & { week: number })[] = []
  for (const m of markers) {
    const at = Date.parse(`${m.date}T12:00:00Z`)
    const week = weeks.findIndex((w) => at >= w.startAt && at <= w.endAt)
    if (week >= 0) out.push({ ...m, week })
  }
  return out
}
