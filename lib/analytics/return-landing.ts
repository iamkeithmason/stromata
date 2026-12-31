// What a returning reader landed on: pure helpers, no I/O.
//
// `reader-return` says that a device came back in a later week. This adds what
// it came back to, worked out on the device from the reading history it already
// keeps (lib/reading-history.ts). Only the category below is ever sent, never
// the history itself.
//
// The history holds the last four texts, so "not in it" proves a text is new
// only while the history has room. Once it is full the honest answer is
// `not-recent`: new, or read longer ago than the last four.

import { HISTORY_MAX } from '../reading-history'

export const RETURN_LANDINGS = ['read-before', 'new-text', 'not-recent', 'other-page'] as const
export type ReturnLanding = (typeof RETURN_LANDINGS)[number]

/**
 * `stored` must be read BEFORE the landing text records its own visit, or
 * every text looks already read.
 */
export function returnLanding(path: string, stored: { slug: string }[]): ReturnLanding {
  const slug = /^\/texts\/([^/?#]+)\/?$/.exec(path)?.[1]
  if (!slug) return 'other-page'
  // This runs while the root layout renders, so a damaged entry must not throw.
  const history = Array.isArray(stored) ? stored : []
  if (history.some((e) => e?.slug === slug)) return 'read-before'
  return history.length >= HISTORY_MAX ? 'not-recent' : 'new-text'
}

// ── The admin split ─────────────────────────────────────────────────────────

/** The first week the property can appear: the Monday 4 Jan 2027 release. */
export const RETURN_LANDING_SINCE = '2027-01-04'

export type ReturnSplitWeek = {
  start: string // YYYY-MM-DD, the Monday
  total: number // all reader-return events that week
  counts: Record<ReturnLanding, number>
  unrecorded: number // returns sent without the property (pages from before the release)
}

/** One week's row from Umami's value counts and that week's reader-return total. */
export function buildReturnWeek(
  start: string,
  total: number,
  values: { value: string; count: number }[]
): ReturnSplitWeek {
  const counts = Object.fromEntries(RETURN_LANDINGS.map((k) => [k, 0])) as Record<ReturnLanding, number>
  for (const { value, count } of values) {
    if ((RETURN_LANDINGS as readonly string[]).includes(value)) counts[value as ReturnLanding] += count
  }
  const recorded = RETURN_LANDINGS.reduce((sum, k) => sum + counts[k], 0)
  return { start, total: Math.max(total, recorded), counts, unrecorded: Math.max(0, total - recorded) }
}
