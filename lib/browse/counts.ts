import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { readAllPages } from '@/lib/homepage-feed'

/**
 * Published texts per theme, tradition and era, for the three index pages.
 *
 * One read of slugs only (no bodies, no titles: about 200 KB across the library),
 * shared by the three pages through the client's data cache. A text counts
 * towards its author's tradition and era, the same rule the detail pages list by,
 * so an index never promises a number its page does not show.
 */
export type CountRow = {
  author: { tradition: { slug: string } | null; era: { slug: string } | null } | null
  text_themes: { theme: { slug: string } | null }[] | null
}

export type BrowseCounts = {
  themes: Record<string, number>
  traditions: Record<string, number>
  eras: Record<string, number>
}

/** Pure, so the counting rule is testable without a database. */
export function tallyBrowse(rows: CountRow[]): BrowseCounts {
  const counts: BrowseCounts = { themes: {}, traditions: {}, eras: {} }
  const add = (into: Record<string, number>, slug: string | null | undefined) => {
    if (slug) into[slug] = (into[slug] ?? 0) + 1
  }
  for (const row of rows) {
    add(counts.traditions, row.author?.tradition?.slug)
    add(counts.eras, row.author?.era?.slug)
    for (const slug of new Set((row.text_themes ?? []).map(t => t.theme?.slug))) add(counts.themes, slug)
  }
  return counts
}

export async function browseCounts(): Promise<BrowseCounts> {
  const supabase = createPublicClient()
  const rows = await readAllPages(async (from, to) =>
    orThrow(
      await supabase
        .from('texts')
        .select('author:authors(tradition:traditions(slug), era:eras(slug)), text_themes(theme:themes(slug))')
        .eq('published', true)
        .order('id')
        .range(from, to),
      'the browse index counts',
    ) as unknown as CountRow[],
  )
  return tallyBrowse(rows)
}

/** "1 text", "335 texts". */
export function textCount(n: number): string {
  return `${n} ${n === 1 ? 'text' : 'texts'}`
}
