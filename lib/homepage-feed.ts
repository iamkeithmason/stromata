/**
 * The homepage "Recently added" feed: which entries it shows, and in what order.
 *
 * WHY THIS IS ITS OWN MODULE (11 Dec 2026)
 *
 * The feed used to read the 50 newest published texts and collapse each
 * published collection into one card. That holds while collections are small.
 * On 11 Dec the three newest collections held 49 texts between them (Keble 11,
 * Irenaeus 5, Comenius 31), so the 50 rows ran out after the lead and five
 * cards, and the grid showed 5 where it should show 8. Any large import would
 * do it again, and the same truncation undercounted a big collection's book
 * count and accession range.
 *
 * So the feed is planned from a light list of every published text (ids,
 * dates, collection), read page by page until the plan is full, and only the
 * chosen representatives are then read in full. The planning and the
 * per-collection stats live here, pure, so a test can hold the rule.
 */

/** The lead plus a grid of eight. */
export const FEED_SIZE = 9

/**
 * Entries planned beyond FEED_SIZE, so a text unpublished between the planning
 * read and the detail read is replaced rather than leaving a hole in the grid.
 */
export const FEED_SPARE = 3

/** One published text, as much of it as the planner needs. */
export type FeedRow = {
  id: string
  created_at: string
  collection_id: string | null
  /** The text's collection, if any; only a published collection collapses. */
  collection: { published: boolean } | null
}

export type FeedPlanEntry =
  | { kind: 'text'; id: string }
  | { kind: 'collection'; collectionId: string; id: string }

/**
 * Walk rows newest first and return up to `size` entries: one per published
 * collection (represented by its newest text), one per other text. A text in
 * an unpublished collection stands alone, because the collection page 404s.
 */
export function planFeed(rows: readonly FeedRow[], size = FEED_SIZE): FeedPlanEntry[] {
  const plan: FeedPlanEntry[] = []
  const seen = new Set<string>()
  for (const row of rows) {
    if (plan.length >= size) break
    if (row.collection_id && row.collection?.published) {
      if (seen.has(row.collection_id)) continue
      seen.add(row.collection_id)
      plan.push({ kind: 'collection', collectionId: row.collection_id, id: row.id })
    } else {
      plan.push({ kind: 'text', id: row.id })
    }
  }
  return plan
}

export type CollectionStat = { count: number; minAcc: number | null; maxAcc: number | null }

/** Book count and accession range per collection, over every row given. */
export function collectionStats(
  rows: readonly { collection_id: string | null; accession_number: number | null }[],
): Record<string, CollectionStat> {
  const stats: Record<string, CollectionStat> = {}
  for (const r of rows) {
    if (!r.collection_id) continue
    const cur = stats[r.collection_id]
    if (!cur) {
      stats[r.collection_id] = { count: 1, minAcc: r.accession_number, maxAcc: r.accession_number }
      continue
    }
    cur.count++
    if (r.accession_number != null) {
      cur.minAcc = cur.minAcc == null ? r.accession_number : Math.min(cur.minAcc, r.accession_number)
      cur.maxAcc = cur.maxAcc == null ? r.accession_number : Math.max(cur.maxAcc, r.accession_number)
    }
  }
  return stats
}

/**
 * Read pages from `fetchPage` (newest first) until the plan is full or the
 * rows run out. `fetchPage(from, to)` takes inclusive bounds, as Supabase's
 * `.range()` does.
 */
export async function planFeedPaged(
  fetchPage: (from: number, to: number) => Promise<FeedRow[]>,
  { size = FEED_SIZE, pageSize = 200, maxPages = 20 }: { size?: number; pageSize?: number; maxPages?: number } = {},
): Promise<FeedPlanEntry[]> {
  const rows: FeedRow[] = []
  for (let page = 0; page < maxPages; page++) {
    const from = page * pageSize
    const batch = await fetchPage(from, from + pageSize - 1)
    rows.push(...batch)
    const plan = planFeed(rows, size)
    if (plan.length >= size || batch.length < pageSize) return plan
  }
  console.warn(`homepage feed: stopped after ${maxPages} pages without ${size} entries`)
  return planFeed(rows, size)
}

/**
 * Read every row through `fetchPage` (inclusive bounds, as `.range()`), so a
 * result larger than PostgREST's max-rows cap is not cut short in silence.
 */
export async function readAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
  pageSize = 1000,
): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += pageSize) {
    const batch = await fetchPage(from, from + pageSize - 1)
    rows.push(...batch)
    if (batch.length < pageSize) return rows
  }
}
