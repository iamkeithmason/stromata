/**
 * read-next-library — what lib/read-next.ts chooses from: every published text.
 *
 * Until Jan 2027 the page read three capped pools (60 texts by title, 300 theme
 * rows by id). The library outgrew both, so the same few texts kept winning.
 *
 * Meter: Supabase egress. The library read is one request, the same for every
 * text page, so Next's data cache holds one copy for the week and a page reads it
 * again only after its own save. It carries just what the rules compare; names
 * and covers are then read for the winners alone. Keep the request identical
 * across pages: anything about the current text in it would end the sharing.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ReadNextCandidate, ReadNextPick } from '@/lib/read-next'

/** A published text as the rules see it. */
export type LibraryText = ReadNextCandidate & { genreId: string | null; themeSlugs: string[] }

type LibraryRow = {
  id: string; title: string; slug: string; word_count: number | null
  collection_id: string | null; author_id: string | null; genre_id: string | null
  text_themes: { theme: { slug: string } | null }[] | null
}

/** PostgREST returns at most this many rows a request, without saying it stopped. */
const PAGE = 1000

/**
 * Every published text, metadata only. Any failed page gives [], so the reader
 * page loses its suggestions rather than choosing from part of the library.
 */
export async function fetchReadNextLibrary(supabase: SupabaseClient): Promise<LibraryText[]> {
  const rows: LibraryRow[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('texts')
      .select('id, title, slug, word_count, collection_id, author_id, genre_id, text_themes(theme:themes(slug))')
      .eq('published', true)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error || !data) return []
    rows.push(...(data as unknown as LibraryRow[]))
    if (data.length < PAGE) break
  }
  return rows.map(r => ({
    id: r.id, title: r.title, slug: r.slug, word_count: r.word_count,
    collection_id: r.collection_id, authorId: r.author_id, authorName: null,
    genreId: r.genre_id,
    themeSlugs: (r.text_themes ?? []).flatMap(t => (t.theme ? [t.theme.slug] : [])),
  }))
}

/** The three pools for one text. Nothing is cut short. */
export function readNextPools(
  library: LibraryText[],
  self: { id: string; authorId: string | null; genreId: string | null; themeSlugs: string[] }
) {
  const others = library.filter(t => t.id !== self.id)
  const mine = new Set(self.themeSlugs)
  return {
    sameAuthor: self.authorId ? others.filter(t => t.authorId === self.authorId) : [],
    sameTheme: others.filter(t => t.themeSlugs.some(s => mine.has(s))),
    sameGenre: self.genreId ? others.filter(t => t.genreId === self.genreId) : [],
  }
}

/** What a suggestion's card shows, for the picks and for a collection's next part. */
export const CARD_COLUMNS =
  'id, title, slug, word_count, collection_id, author_id, accession_number, author:authors(name, death_year, tradition:traditions(slug)), genre:genres(name)'

export type CardRow = {
  id: string; title: string; slug: string; word_count: number | null
  collection_id: string | null; author_id: string | null; accession_number: number | null
  author: { name: string; death_year: number | null; tradition: { slug: string } | null } | null
  genre: { name: string } | null
}

export function toCandidate(r: CardRow): ReadNextCandidate {
  return {
    id: r.id, title: r.title, slug: r.slug, word_count: r.word_count,
    collection_id: r.collection_id, authorId: r.author_id, authorName: r.author?.name ?? null,
    accessionNumber: r.accession_number, deathYear: r.author?.death_year ?? null,
    traditionSlug: r.author?.tradition?.slug ?? null, genreName: r.genre?.name ?? null,
  }
}

/**
 * Add the card details to the picks the rules made. A pick whose row does not
 * come back (unpublished since the library was cached) is dropped, so the page
 * never links to a text that is gone. The editor's pick already has its details.
 */
export async function withCardDetails(supabase: SupabaseClient, picks: ReadNextPick[]): Promise<ReadNextPick[]> {
  const slugs = picks.filter(p => p.kind !== 'editorial').map(p => p.slug)
  if (slugs.length === 0) return picks
  const { data, error } = await supabase.from('texts').select(CARD_COLUMNS).eq('published', true).in('slug', slugs)
  const bySlug = new Map((error || !data ? [] : (data as unknown as CardRow[])).map(r => [r.slug, toCandidate(r)]))
  return picks.flatMap(p => {
    if (p.kind === 'editorial') return [p]
    const c = bySlug.get(p.slug)
    return c
      ? [{ ...p, authorName: c.authorName, accessionNumber: c.accessionNumber ?? null, deathYear: c.deathYear ?? null, traditionSlug: c.traditionSlug ?? null, genreName: c.genreName ?? null }]
      : []
  })
}
