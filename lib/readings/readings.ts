/**
 * Readings — an editor's ordered selection of texts across authors, with an
 * introduction (migration 045). "The Fathers on Education" is the first.
 *
 * Not a collection: a collection is one work in parts, one per text. A text can
 * sit in several Readings and in a collection too, so the reader page lists
 * every Reading the text is in, each with its own place and next text.
 *
 * The pure half (`placeInReading`) is tested; the fetch half reads with the
 * public client, whose RLS already limits rows to published Readings and texts.
 */
import type { SupabaseClient } from '@supabase/supabase-js'

export type ReadingMember = {
  textId: string
  slug: string
  title: string
  authorName: string | null
  position: number
}

export type ReadingPlace = {
  reading: { slug: string; title: string }
  /** 1-based place among the Reading's published texts, not the stored position. */
  part: number
  total: number
  next: ReadingMember | null
  prev: ReadingMember | null
}

/**
 * Where `textId` sits in a Reading. Members are sorted by stored position and
 * renumbered 1..n, so an unpublished text in the middle leaves no gap ("2 of 3",
 * never "3 of 4" with a hole). Null when the text is not a member.
 */
export function placeInReading(
  reading: { slug: string; title: string },
  members: ReadingMember[],
  textId: string
): ReadingPlace | null {
  const ordered = [...members].sort((a, b) => a.position - b.position)
  const idx = ordered.findIndex(m => m.textId === textId)
  if (idx === -1) return null
  return {
    reading,
    part: idx + 1,
    total: ordered.length,
    next: ordered[idx + 1] ?? null,
    prev: ordered[idx - 1] ?? null,
  }
}

type MemberRow = {
  reading_id: string
  position: number
  text: { id: string; slug: string; title: string; author: { name: string } | null } | null
}

/**
 * Every published Reading that `textId` belongs to, with its place in each.
 *
 * Deliberately forgiving: a query error yields [] rather than throwing, so the
 * reader page never fails over this band (and so code that ships before
 * migration 045 is applied simply shows no band). Two small queries, slug and
 * title columns only, no bodies.
 */
export async function fetchReadingPlaces(
  supabase: SupabaseClient,
  textId: string
): Promise<ReadingPlace[]> {
  try {
    const { data: links, error } = await supabase
      .from('reading_texts')
      .select('reading:readings(id, slug, title)')
      .eq('text_id', textId)
    if (error || !links || links.length === 0) return []

    const readings = (links as unknown as { reading: { id: string; slug: string; title: string } | null }[])
      .map(l => l.reading)
      .filter((r): r is { id: string; slug: string; title: string } => Boolean(r))
    if (readings.length === 0) return []

    const { data: rows, error: rowsError } = await supabase
      .from('reading_texts')
      .select('reading_id, position, text:texts(id, slug, title, author:authors(name))')
      .in('reading_id', readings.map(r => r.id))
    if (rowsError || !rows) return []

    const byReading = new Map<string, ReadingMember[]>()
    for (const row of rows as unknown as MemberRow[]) {
      if (!row.text) continue
      const list = byReading.get(row.reading_id) ?? []
      list.push({
        textId: row.text.id,
        slug: row.text.slug,
        title: row.text.title,
        authorName: row.text.author?.name ?? null,
        position: row.position,
      })
      byReading.set(row.reading_id, list)
    }

    return readings
      .map(r => placeInReading({ slug: r.slug, title: r.title }, byReading.get(r.id) ?? [], textId))
      .filter((p): p is ReadingPlace => p !== null)
      .sort((a, b) => a.reading.title.localeCompare(b.reading.title))
  } catch {
    return []
  }
}
