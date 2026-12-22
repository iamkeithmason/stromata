/**
 * Print editions: Stromata paperbacks of texts the site hosts (migration 050).
 * A text or collection an edition contains shows a quiet "Also in print" block
 * linking to the book on Amazon UK and US (`AlsoInPrint`).
 *
 * The pure half (`storeLinks`, `toPrintEdition`, `dedupeEditions`) is tested;
 * the fetch half reads with the public client, whose RLS limits rows to
 * published editions. Both fetches are forgiving: an error yields [] so a reader
 * page never fails over this block, and code that ships before migration 050 is
 * applied simply shows nothing.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export type PrintStore = 'uk' | 'us'

export type PrintEdition = {
  slug: string
  title: string
  subtitle: string | null
  format: string
  priceLabel: string | null
  coverImagePath: string | null
  stores: { store: PrintStore; label: string; href: string }[]
}

type EditionRow = {
  id?: string
  slug: string
  title: string
  subtitle: string | null
  asin: string
  format: string | null
  price_label: string | null
  cover_image_path: string | null
}

const ASIN = /^[A-Z0-9]{10}$/

/**
 * Plain product links, UK first (most readers are in the UK). No Associates
 * tag (Keith, 2 Dec 2026), so there is nothing to disclose; no location
 * detection, which would make the page render per request. An ASIN that is not
 * ten capital letters or digits gives no links rather than a broken one.
 */
export function storeLinks(asin: string): PrintEdition['stores'] {
  const a = asin.trim().toUpperCase()
  if (!ASIN.test(a)) return []
  return [
    { store: 'uk', label: 'Amazon UK', href: `https://www.amazon.co.uk/dp/${a}` },
    { store: 'us', label: 'Amazon US', href: `https://www.amazon.com/dp/${a}` },
  ]
}

/** A cover path the page may render: a site path or an https URL, nothing else. */
export function safeCoverPath(path: string | null | undefined): string | null {
  if (!path) return null
  const p = path.trim()
  return /^(\/[^/]|https:\/\/)/.test(p) ? p : null
}

export function toPrintEdition(row: EditionRow): PrintEdition | null {
  const stores = storeLinks(row.asin)
  if (stores.length === 0) return null
  return {
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle || null,
    format: row.format || 'Paperback',
    priceLabel: row.price_label || null,
    coverImagePath: safeCoverPath(row.cover_image_path),
    stores,
  }
}

/** One block per edition, even when it links both the text and its collection. */
export function dedupeEditions(rows: (EditionRow | null | undefined)[]): PrintEdition[] {
  const seen = new Set<string>()
  const out: PrintEdition[] = []
  for (const row of rows) {
    if (!row || seen.has(row.slug)) continue
    seen.add(row.slug)
    const edition = toPrintEdition(row)
    if (edition) out.push(edition)
  }
  return out.sort((a, b) => a.title.localeCompare(b.title))
}

const EDITION_COLUMNS = 'id, slug, title, subtitle, asin, format, price_label, cover_image_path'

/**
 * Editions that contain this text, directly or through its collection. One
 * small query, metadata columns only.
 */
export async function fetchPrintEditionsForText(
  supabase: SupabaseClient,
  textId: string,
  collectionId: string | null
): Promise<PrintEdition[]> {
  try {
    const filter = collectionId ? `text_id.eq.${textId},collection_id.eq.${collectionId}` : `text_id.eq.${textId}`
    const { data, error } = await supabase
      .from('print_edition_items')
      .select(`edition:print_editions(${EDITION_COLUMNS})`)
      .or(filter)
    if (error || !data) return []
    return dedupeEditions((data as unknown as { edition: EditionRow | null }[]).map(r => r.edition))
  } catch {
    return []
  }
}

/** Editions that contain this collection. */
export async function fetchPrintEditionsForCollection(
  supabase: SupabaseClient,
  collectionId: string
): Promise<PrintEdition[]> {
  try {
    const { data, error } = await supabase
      .from('print_edition_items')
      .select(`edition:print_editions(${EDITION_COLUMNS})`)
      .eq('collection_id', collectionId)
    if (error || !data) return []
    return dedupeEditions((data as unknown as { edition: EditionRow | null }[]).map(r => r.edition))
  } catch {
    return []
  }
}
