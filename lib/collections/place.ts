/**
 * Where a text sits among its collection's published parts, for the end of the
 * reader page and its phone sheet. Pure, so the ordering rules are tested here
 * rather than inside the page.
 *
 * `rows` arrive already in reading order (collection_order, then title). Parts are
 * renumbered 1..n over the published ones, so an unpublished part leaves no gap.
 */
import { shortCollectionTitles } from '@/lib/collections/short-titles'

export type CollectionPlace<T> = {
  /** 1-based. */
  part: number
  total: number
  prev: T | null
  next: T | null
  /** The neighbours' titles without the work's name, which the block already gives. */
  prevLabel: string | null
  nextLabel: string | null
}

/** Null when the text is not among the rows, or is the only part. */
export function placeInCollection<T extends { id: string; title: string }>(
  rows: T[],
  textId: string
): CollectionPlace<T> | null {
  const idx = rows.findIndex(r => r.id === textId)
  if (idx === -1 || rows.length < 2) return null
  const labels = shortCollectionTitles(rows.map(r => r.title))
  return {
    part: idx + 1,
    total: rows.length,
    prev: rows[idx - 1] ?? null,
    next: rows[idx + 1] ?? null,
    prevLabel: labels[idx - 1] ?? null,
    nextLabel: labels[idx + 1] ?? null,
  }
}
