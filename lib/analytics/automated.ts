// Telling likely automated visits from readers, for the weekly traffic history. Pure helpers, no I/O.
//
// From 30 Nov 2026 a crawler that runs JavaScript began reaching Umami, and by mid-December it was
// about a third of visits (CHANGELOG 2026-12-25). It always looks the same: Chrome on Windows 10, no
// referring site or campaign tag, and nothing done on the page. The rule is a judgement, not proof:
// it drops a few real people who looked once and left, and misses crawlers that look like anything else.

export type EventRow = {
  visitId: string
  sessionId: string
  createdAt: string
  eventType: number // 1 is a page view
  eventName?: string | null
  os?: string | null
  browser?: string | null
  referrerDomain?: string | null
  urlQuery?: string | null
}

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

const cameFromSomewhere = (r: EventRow) =>
  Boolean(r.referrerDomain && !/(^|\.)thestromata\.com$/i.test(r.referrerDomain)) || /(^|[?&])utm_/.test(r.urlQuery ?? '')

const didSomething = (r: EventRow) => Boolean(r.eventName && !SENT_ON_LOAD.has(r.eventName))

/** Whether one visit's rows match the crawler's pattern. */
export function looksAutomated(visit: EventRow[]): boolean {
  if (visit.length === 0) return false
  return (
    visit.every((r) => r.os === 'Windows 10' && r.browser === 'chrome') &&
    !visit.some(cameFromSomewhere) &&
    !visit.some(didSomething)
  )
}

/**
 * Visits and visitors with a page view, as Umami's /stats counts them, and the same without the
 * visits that look automated. `all` should equal /stats for the same span; if not, rows are missing.
 */
export function countReaders(rows: EventRow[]) {
  const visits = new Map<string, EventRow[]>()
  for (const r of rows) {
    const visit = visits.get(r.visitId)
    if (visit) visit.push(r)
    else visits.set(r.visitId, [r])
  }
  const viewed = [...visits.values()].filter((v) => v.some((r) => r.eventType === PAGE_VIEW))
  const tally = (list: EventRow[][]) => ({ visits: list.length, visitors: new Set(list.map((v) => v[0].sessionId)).size })
  return { all: tally(viewed), readers: tally(viewed.filter((v) => !looksAutomated(v))) }
}
