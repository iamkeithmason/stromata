// Telling likely automated visits from readers, for the weekly traffic history. Pure helpers, no I/O.
// Plain JS so the digest, which runs under bare `node`, shares it with the app (lib/analytics/automated.ts).
//
// From 30 Nov 2026 a crawler that runs JavaScript began reaching Umami, and by mid-December it was
// about a third of visits (CHANGELOG 2026-12-25). It always looks the same: Chrome on Windows 10, no
// referring site or campaign tag, and nothing done on the page. The rule is a judgement, not proof:
// it drops a few real people who looked once and left, and misses crawlers that look like anything else.

/**
 * One row of Umami's events endpoint, the fields used here. `eventType` 1 is a page view.
 * @typedef {{ id?: string, visitId: string, sessionId: string, createdAt: string, eventType: number,
 *   eventName?: string | null, urlPath?: string | null, os?: string | null, browser?: string | null,
 *   referrerDomain?: string | null, urlQuery?: string | null }} EventRow
 */

const PAGE_VIEW = 1

/**
 * Events a page sends by itself on load. Any other named event means somebody did something.
 * `reader-return` is left off on purpose: a device back from an earlier week is a reader.
 */
const SENT_ON_LOAD = new Set([
  'text-view',
  'text-session-depth',
  'weekly-reader',
  'author-page-view',
  'authors-page-view',
  'collection-view',
  'theme-page-view',
  'era-page-view',
  'tradition-page-view',
  'location-page-view',
  'reading-view',
  'today-page-view',
])

/** @param {EventRow} r */
const cameFromSomewhere = (r) =>
  Boolean(r.referrerDomain && !/(^|\.)thestromata\.com$/i.test(r.referrerDomain)) || /(^|[?&])utm_/.test(r.urlQuery ?? '')

/** @param {EventRow} r */
const didSomething = (r) => Boolean(r.eventName && !SENT_ON_LOAD.has(r.eventName))

/**
 * Whether one visit's rows match the crawler's pattern.
 * @param {EventRow[]} visit
 */
export function looksAutomated(visit) {
  if (visit.length === 0) return false
  return (
    visit.every((r) => r.os === 'Windows 10' && r.browser === 'chrome') &&
    !visit.some(cameFromSomewhere) &&
    !visit.some(didSomething)
  )
}

/**
 * Rows grouped by visit.
 * @param {EventRow[]} rows
 * @returns {EventRow[][]}
 */
export function groupVisits(rows) {
  /** @type {Map<string, EventRow[]>} */
  const visits = new Map()
  for (const r of rows) {
    const visit = visits.get(r.visitId)
    if (visit) visit.push(r)
    else visits.set(r.visitId, [r])
  }
  return [...visits.values()]
}

/**
 * Visits, visitors and page views, as Umami's /stats counts them, and the same without the visits
 * that look automated. `all` should equal /stats for the same span; if not, rows are missing.
 * @param {EventRow[]} rows
 */
export function countReaders(rows) {
  const viewed = groupVisits(rows).filter((v) => v.some((r) => r.eventType === PAGE_VIEW))
  /** @param {EventRow[][]} list */
  const tally = (list) => ({
    visits: list.length,
    visitors: new Set(list.map((v) => v[0].sessionId)).size,
    pageviews: list.flat().filter((r) => r.eventType === PAGE_VIEW).length,
  })
  return { all: tally(viewed), readers: tally(viewed.filter((v) => !looksAutomated(v))) }
}
