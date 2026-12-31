/**
 * reader-figures.mjs: the headline figures for readers, beside Umami's own totals.
 *
 * Umami's totals count every visit that ran its script, crawlers included. This works out the same
 * figures without the visits that look automated (automated-visits.mjs, the only copy of that rule).
 * Used by the weekly digest and /admin/analytics; scripts/weekly-traffic.ts shares the event read,
 * so the three cannot disagree. Umami GETs only: about six for a week, no Supabase.
 */
import { countReaders, groupVisits, looksAutomated } from './automated-visits.mjs'

/**
 * @typedef {import('./automated-visits.mjs').EventRow} EventRow
 * @typedef {{ startAt: number, endAt: number }} Span
 * @typedef {{ get: (path: string, params?: Record<string, unknown>) => Promise<unknown> }} Umami
 * @typedef {{ visits: number, visitors: number, pageviews: number }} Tally
 * @typedef {{ visits: number, visitors: number, repeatVisits: number, viewsPerVisit: number | null,
 *   organicShare: number | null, secondTextRate: number | null,
 *   organicVisitors: number | null, depth1: number, depth2: number }} Figures
 * @typedef {{ raw: Figures, readers: Figures | null, warnings: string[] }} ReaderFigures
 */

const HOUR = 3_600_000
// The largest page used. A span with more rows is halved, never paged: rows share timestamps, so
// Umami can repeat one row and skip another across a page boundary.
const PAGE = 5000

/**
 * The whole hours /stats really covers. Umami answers /stats from hourly buckets: it leaves out a
 * part-hour at the start and takes in the whole of the last hour. Checked on 12 spans, 31 Dec 2026.
 * @param {Span} span
 * @returns {Span}
 */
export function statsHours({ startAt, endAt }) {
  return { startAt: Math.ceil(startAt / HOUR) * HOUR, endAt: (Math.floor(endAt / HOUR) + 1) * HOUR - 1 }
}

/**
 * Every event row in a span.
 * @param {Umami} umami
 * @param {Span} span
 * @returns {Promise<EventRow[]>}
 */
export async function fetchEventRows(umami, { startAt, endAt }) {
  const res = /** @type {{ data?: EventRow[], count?: number }} */ (
    await umami.get('websites/{id}/events', { startAt, endAt, page: 1, pageSize: PAGE })
  )
  const data = res.data ?? []
  // Rows are stamped to the second, so a span of a second cannot be halved.
  if (data.length >= (res.count ?? 0) || endAt - startAt < 2000) return data
  const middle = Math.ceil((startAt + endAt) / 2000) * 1000
  const [earlier, later] = await Promise.all([
    fetchEventRows(umami, { startAt, endAt: middle - 1 }),
    fetchEventRows(umami, { startAt: middle, endAt }),
  ])
  return [...later, ...earlier]
}

const DEPTH = 'text-session-depth'
/** @param {EventRow} r */
const isDepth = (r) => r.eventName === DEPTH

/**
 * Depth events that could be a visitor's second text: the same device had already sent one from
 * another page. Event rows don't carry the depth itself, so only these need looking up.
 * @param {EventRow[]} rows
 */
export function possibleSecondTexts(rows) {
  /** @type {Map<string, Set<string>>} */
  const seen = new Map()
  const sorted = rows.filter(isDepth).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  // Two texts opened within one second share a timestamp, so look at the whole second together.
  /** @type {Map<string, Set<string>>} */
  const paths = new Map()
  for (const r of sorted) {
    const key = `${r.sessionId} ${r.createdAt}`
    paths.set(key, (paths.get(key) ?? new Set()).add(r.urlPath ?? ''))
  }
  return sorted.filter((r) => {
    const before = seen.get(r.sessionId) ?? new Set()
    for (const p of paths.get(`${r.sessionId} ${r.createdAt}`) ?? []) before.add(p)
    seen.set(r.sessionId, before)
    return [...before].some((p) => p !== (r.urlPath ?? ''))
  })
}

/** @param {number} a @param {number} b */
const ratio = (a, b) => (b > 0 ? a / b : null)

/**
 * @param {Tally} t
 * @param {number | null} organicVisitors
 * @param {number} depth1
 * @param {number} depth2
 * @returns {Figures}
 */
function figures(t, organicVisitors, depth1, depth2) {
  return {
    visits: t.visits,
    visitors: t.visitors,
    repeatVisits: Math.max(0, t.visits - t.visitors),
    viewsPerVisit: ratio(t.pageviews, t.visits),
    organicShare: organicVisitors == null ? null : ratio(organicVisitors, t.visitors),
    secondTextRate: ratio(depth2, depth1),
    organicVisitors,
    depth1,
    depth2,
  }
}

/**
 * Put the two sets of figures together. Pure.
 *
 * Organic visitors are the same number in both: a visit sent by a search engine has a referrer, and
 * the rule never drops a visit that has one. Only the visitors they are divided by change.
 *
 * @param {object} input
 * @param {Tally} input.stats       Umami's /stats totals
 * @param {EventRow[]} input.rows   every event row in the same hours
 * @param {number | null} input.organicVisitors
 * @param {{ depth1: number, depth2: number }} input.depths  Umami's own counts
 * @param {Set<string>} input.secondTextIds  ids of depth-2 events found among the crawler's kind of browser
 * @param {number} input.unplaced   depth-2 events from that browser that could not be tied to a visit
 * @returns {ReaderFigures}
 */
export function compareReaders({ stats, rows, organicVisitors, depths, secondTextIds, unplaced }) {
  const raw = figures(stats, organicVisitors, depths.depth1, depths.depth2)
  const { all, readers } = countReaders(rows)
  if (all.visits !== stats.visits || all.visitors !== stats.visitors) {
    const warning = `Event rows give ${all.visits} visits and ${all.visitors} visitors, but Umami's totals are ${stats.visits} and ${stats.visitors}, so reader figures are left out.`
    return { raw, readers: null, warnings: [warning] }
  }
  const automated = groupVisits(rows).filter(looksAutomated).flat().filter(isDepth)
  const second = automated.filter((r) => r.id && secondTextIds.has(r.id)).length
  const warnings =
    unplaced > 0
      ? [`${unplaced} second-text ${unplaced === 1 ? 'event' : 'events'} could not be tied to a visit and ${unplaced === 1 ? 'is' : 'are'} counted as readers'.`]
      : []
  return {
    raw,
    readers: figures(readers, organicVisitors, depths.depth1 - (automated.length - second), depths.depth2 - second),
    warnings,
  }
}

/** @param {unknown} x */
const num = (x) => Number(x && typeof x === 'object' && 'value' in x ? x.value : x) || 0

/** @param {unknown} data @param {string} key */
const countOf = (data, key) =>
  (Array.isArray(data) ? data : [])
    .filter((r) => String(r.value ?? r.x) === key)
    .reduce((sum, r) => sum + num(r.total ?? r.y), 0)

/**
 * Both sets of figures for a span.
 * @param {Umami} umami
 * @param {Span} span
 * @returns {Promise<ReaderFigures>}
 */
export async function loadReaderFigures(umami, span) {
  const hours = statsHours(span)
  const depth = { ...hours, eventName: DEPTH, propertyName: 'depth' }
  const [stats, rows, channels, depthAll, depthSuspect] = await Promise.all([
    umami.get('websites/{id}/stats', hours),
    fetchEventRows(umami, hours),
    // Umami's own channel labels; an older deployment may lack them, which costs only this figure.
    umami.get('websites/{id}/metrics', { ...hours, type: 'channel' }).catch(() => null),
    umami.get('websites/{id}/event-data/values', depth),
    umami.get('websites/{id}/event-data/values', { ...depth, os: 'Windows 10', browser: 'chrome' }),
  ])

  const suspectSeconds = countOf(depthSuspect, '2')
  /** @type {Set<string>} */
  const secondTextIds = new Set()
  if (suspectSeconds > 0) {
    const candidates = possibleSecondTexts(rows).filter((r) => r.id && r.os === 'Windows 10' && r.browser === 'chrome')
    for (let i = 0; i < candidates.length; i += 8) {
      await Promise.all(
        candidates.slice(i, i + 8).map(async (r) => {
          const props = await umami.get(`websites/{id}/event-data/${r.id}`)
          if (Array.isArray(props) && props.some((p) => p.dataKey === 'depth' && Number(p.numberValue) === 2)) {
            secondTextIds.add(String(r.id))
          }
        })
      )
    }
  }

  const s = /** @type {Record<string, unknown>} */ (stats ?? {})
  return compareReaders({
    stats: { visits: num(s.visits), visitors: num(s.visitors), pageviews: num(s.pageviews) },
    rows,
    organicVisitors: Array.isArray(channels) ? countOf(channels, 'organicSearch') : null,
    depths: { depth1: countOf(depthAll, '1'), depth2: countOf(depthAll, '2') },
    secondTextIds,
    unplaced: Math.max(0, suspectSeconds - secondTextIds.size),
  })
}

const int = (/** @type {number} */ x) => x.toLocaleString('en-US')
const pct = (/** @type {number | null} */ x) => (x == null ? 'n/a' : `${(x * 100).toFixed(1)}%`)

/**
 * The figures as labelled rows, in display order; n/a where one cannot be worked out.
 * @type {{ key: keyof Figures, label: string, format: (f: Figures) => string }[]}
 */
export const FIGURE_ROWS = [
  { key: 'visits', label: 'Visits', format: (f) => int(f.visits) },
  { key: 'visitors', label: 'Visitors', format: (f) => int(f.visitors) },
  { key: 'repeatVisits', label: 'Repeat visits', format: (f) => int(f.repeatVisits) },
  { key: 'viewsPerVisit', label: 'Views per visit', format: (f) => f.viewsPerVisit?.toFixed(2) ?? 'n/a' },
  { key: 'organicShare', label: 'Organic search', format: (f) => pct(f.organicShare) },
  { key: 'secondTextRate', label: 'Second-text rate', format: (f) => pct(f.secondTextRate) },
]

/** @param {ReaderFigures | null} figures  null when Umami refused one of the calls */
export function readerFiguresMarkdown(figures) {
  const out = ["## Readers beside Umami's totals"]
  if (!figures) return [...out, '⚠ Umami refused one of the calls these need, so they are missing from this run.', ''].join('\n')
  const { raw, readers, warnings } = figures
  out.push("_Readers leaves out visits that look automated (Chrome on Windows 10, no referrer, nothing done on the page). A judgement, not proof._", '')
  out.push("| | Readers | Umami's total |", '|---|---:|---:|')
  for (const row of FIGURE_ROWS) out.push(`| ${row.label} | ${readers ? row.format(readers) : 'n/a'} | ${row.format(raw)} |`)
  out.push('')
  for (const w of warnings) out.push(`⚠ ${w}`, '')
  return out.join('\n')
}
