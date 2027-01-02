/**
 * The body-match half of /search, with its fallback. The I/O arrives as three
 * functions, so the order of attempts can be tested without a database
 * (body-matches.test.ts).
 *
 * 1. `ranked`: the search_texts_body function (migration 036), which matches
 *    whole words and returns ids in relevance order with an excerpt each.
 * 2. `fetchByIds`: the listing columns for those ids (never `body`).
 * 3. `substring`: the old ilike '%query%' body match. Used only when the
 *    function is missing (the migration not applied yet).
 *
 * A failure of the ranked search is tried once more, then reported. It used to
 * fall through to `substring`, which shows ten texts in title order as if they
 * were the answer: "grace" gave 3, 13 or 20 results on different loads (STR-294,
 * 2 Jan 2027). The retry is worth one more wait because the usual failure is a
 * timeout while the database reads word lists back into memory, and the first
 * attempt has read most of them by the time it is cancelled.
 */

export type Excerpt = { excerpt: string; has_before: boolean; has_after: boolean }
export type RankedHit = Excerpt & { id: string; rank: number }
type Result<T> = { data: T | null; error: unknown }

export type BodyMatches<T> = {
  /** Body-matched texts, in relevance order when ranked, title order otherwise. */
  rows: T[]
  /** Excerpts by id when the ranked search supplied them; null means fetch them separately. */
  excerpts: Map<string, Excerpt> | null
  source: 'ranked' | 'substring'
  /** Set when the body search did not answer; the page must then say results may be missing. */
  error: unknown
}

export async function findBodyMatches<T extends { id: string }>(deps: {
  ranked: () => PromiseLike<Result<RankedHit[]>>
  fetchByIds: (ids: string[]) => PromiseLike<Result<T[]>>
  substring: () => PromiseLike<Result<T[]>>
}): Promise<BodyMatches<T>> {
  let error: unknown = null
  for (let attempt = 0; attempt < 2; attempt++) {
    const ranked = await deps.ranked()
    if (isMissingFunction(ranked.error)) {
      const sub = await deps.substring()
      return { rows: sub.data ?? [], excerpts: null, source: 'substring', error: sub.error ?? null }
    }
    if (ranked.error != null || !ranked.data) {
      error = ranked.error ?? new Error('search_texts_body returned nothing')
      continue
    }
    const hits = ranked.data
    const excerpts = new Map<string, Excerpt>(
      hits.map((h) => [h.id, { excerpt: h.excerpt, has_before: h.has_before, has_after: h.has_after }])
    )
    if (hits.length === 0) return { rows: [], excerpts, source: 'ranked', error: null }
    const fetched = await deps.fetchByIds(hits.map((h) => h.id))
    if (fetched.error != null || !fetched.data) {
      error = fetched.error ?? new Error('no rows returned for the matched texts')
      continue
    }
    const byId = new Map(fetched.data.map((t) => [t.id, t]))
    const rows = hits.map((h) => byId.get(h.id)).filter((t): t is T => t !== undefined)
    return { rows, excerpts, source: 'ranked', error: null }
  }
  return { rows: [], excerpts: null, source: 'ranked', error }
}

/** PostgREST's code for a function it cannot find, and Postgres's own. */
function isMissingFunction(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code
  return code === 'PGRST202' || code === '42883'
}
