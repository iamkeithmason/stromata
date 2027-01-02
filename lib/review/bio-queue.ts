import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { bioLane, publishedTextCounts } from '@/scripts/lib/author-bios.mjs'

export type BioReview = { draft: string | null; state: 'pending' | 'approved' | 'held' }
export type BioLane = 'pending' | 'approved' | 'held'

export type BioAuthor = {
  id: string
  name: string
  slug: string
  birth_year: number | null
  death_year: number | null
  bio: string | null
  bio_source: string | null
  tradition: string | null
  /** Published texts. */
  texts: number
  review: BioReview | null
  lane: BioLane
}

const one = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? x[0] : x) ?? null

/**
 * Live authors with a published text whose bio needs, or has had, a decision;
 * most published texts first. Two flat reads, no bodies (about 130 KB).
 * Null means the query failed, which is not the same as an empty queue.
 */
export async function loadBioQueue(supabase: SupabaseClient): Promise<BioAuthor[] | null> {
  const [{ data, error }, counts] = await Promise.all([
    supabase
      .from('authors')
      .select(
        'id, name, slug, birth_year, death_year, bio, bio_source, tradition:traditions(name), ' +
        'review:author_bio_drafts(draft, state)'
      )
      .eq('draft', false)
      .not('slug', 'is', null),
    publishedTextCounts(supabase) as Promise<Map<string, number> | null>,
  ])
  if (error || !counts) return null

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[])
    .map(a => {
      const review = one<BioReview>(a.review)
      return {
        ...a,
        tradition: one<{ name: string }>(a.tradition)?.name ?? null,
        texts: counts.get(a.id) ?? 0,
        review,
        lane: bioLane(a, review) as BioLane | null,
      }
    })
    .filter((a): a is BioAuthor => a.lane !== null && a.texts > 0)
    .sort((a, b) => b.texts - a.texts || a.name.localeCompare(b.name))
}

/** The next author waiting after this one, wrapping to the top. Drafted ones first. */
export function nextToReview(queue: BioAuthor[], slug: string): { slug: string; name: string } | null {
  const at = queue.findIndex(a => a.slug === slug)
  const after = [...queue.slice(at + 1), ...queue.slice(0, Math.max(at, 0))].filter(a => a.slug !== slug && a.lane === 'pending')
  const next = after.find(a => a.review?.draft?.trim()) ?? after[0]
  return next ? { slug: next.slug, name: next.name } : null
}
