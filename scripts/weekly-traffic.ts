/**
 * weekly-traffic.ts: print the complete weeks that belong in Hord's `weekly-traffic` table.
 *
 * Umami's free plan keeps six months of data, so the weekly history is copied to Hord, where the
 * "Stromata growth" dashboard reads it. This script only reads and prints JSON; the scheduled task
 * adds the weeks Hord is missing. Definitions come from lib/analytics/weekly.ts, so this table and
 * /admin/analytics cannot disagree.
 *
 *   npx tsx scripts/weekly-traffic.ts [--weeks=8]
 *
 * `reader_visits` and `reader_visitors` leave out visits that look automated (lib/analytics/automated.ts).
 * They are null, with a warning, for a week whose event rows don't add up to Umami's own totals.
 *
 * In a cloud session set NODE_USE_ENV_PROXY=1. Meters: a few Umami GETs per week plus one; no Supabase.
 */
import { createUmamiClient } from './lib/umami.mjs'
import { countReaders, type EventRow } from '../lib/analytics/automated'
import { buildWeekPoints, completeWeeks, DEFAULT_WEEKS, sumEventByWeek } from '../lib/analytics/weekly'

// reader-return began on 21 Sep 2026 part-way through the week, so the first full week is the next.
const FIRST_FULL_RETURN_WEEK = '2026-09-28'

type Umami = { get: (path: string, params?: Record<string, unknown>) => Promise<unknown> }

const PAGE = 500

/** Every event row in one week, page by page. */
async function weekRows(umami: Umami, week: { startAt: number; endAt: number }): Promise<EventRow[]> {
  const rows: EventRow[] = []
  for (let page = 1; ; page++) {
    const res = (await umami.get('websites/{id}/events', { ...week, page, pageSize: PAGE })) as { data?: EventRow[]; count?: number }
    const data = res.data ?? []
    rows.push(...data)
    if (data.length === 0 || rows.length >= (res.count ?? 0)) return rows
  }
}

async function main() {
  const arg = process.argv.find((a) => a.startsWith('--weeks='))
  const count = arg ? Number(arg.split('=')[1]) : 8
  // Over a longer span Umami answers in months even when asked for days, which would misfile events.
  if (!Number.isInteger(count) || count < 1 || count > DEFAULT_WEEKS) {
    throw new Error(`--weeks must be a whole number from 1 to ${DEFAULT_WEEKS}.`)
  }

  const umami = (await createUmamiClient(process.env)) as unknown as Umami
  const weeks = completeWeeks(new Date(), count)
  const span = { startAt: weeks[0].startAt, endAt: weeks[count - 1].endAt }
  const [series, ...stats] = await Promise.all([
    umami.get('websites/{id}/events/series', { ...span, unit: 'day', timezone: 'UTC' }),
    ...weeks.map((w) => umami.get('websites/{id}/stats', w)),
  ])

  const points = buildWeekPoints(weeks, stats, sumEventByWeek(series, 'reader-return', weeks), FIRST_FULL_RETURN_WEEK)
  const readers: ({ visits: number; visitors: number } | null)[] = []
  for (let i = 0; i < weeks.length; i += 4) {
    const batch = await Promise.all(weeks.slice(i, i + 4).map((w) => weekRows(umami, w)))
    batch.forEach((rows, j) => {
      const p = points[i + j]
      const c = countReaders(rows)
      const complete = c.all.visits === p.visits && c.all.visitors === p.visitors
      if (!complete) console.error(`${p.start}: event rows give ${c.all.visits} visits, Umami's total is ${p.visits}; not filtered.`)
      readers.push(complete ? c.readers : null)
    })
  }

  console.log(
    JSON.stringify(
      points.map((p, i) => ({
        week_starting: p.start,
        visits: p.visits,
        visitors: p.visitors,
        returning_readers: p.returningReaders,
        reader_visits: readers[i]?.visits ?? null,
        reader_visitors: readers[i]?.visitors ?? null,
      })),
      null,
      2
    )
  )
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
