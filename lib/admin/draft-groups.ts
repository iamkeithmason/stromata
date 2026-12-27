import { naturalCompare } from '@/lib/works'

/**
 * How unpublished texts are arranged for review: one group per collection, each
 * in collection order. Imports write chapters first to last, so a plain
 * newest-first list shows every collection backwards.
 */

type Orderable = { title: string; collection_order: number | null }

/** Collection order, with anything unordered pushed to the end by title. */
export function byCollectionOrder(a: Orderable, b: Orderable): number {
  const ao = a.collection_order
  const bo = b.collection_order
  if (ao != null && bo != null && ao !== bo) return ao - bo
  if (ao != null && bo == null) return -1
  if (ao == null && bo != null) return 1
  return naturalCompare(a.title, b.title)
}

type Draft = Orderable & {
  created_at: string
  collection: { slug: string; title: string } | null
}

export type DraftGroup<T> = {
  /** null for the texts that belong to no collection. */
  collection: { slug: string; title: string } | null
  drafts: T[]
}

/**
 * Collections with the most recent import first, then the texts in no
 * collection, newest first (their collection_order means nothing).
 */
export function groupDrafts<T extends Draft>(drafts: readonly T[]): DraftGroup<T>[] {
  const newestFirst = [...drafts].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

  // A Map keeps insertion order, so groups come out by their newest text.
  const groups = new Map<string, DraftGroup<T>>()
  const standalone: T[] = []
  for (const draft of newestFirst) {
    if (!draft.collection) {
      standalone.push(draft)
      continue
    }
    const group = groups.get(draft.collection.slug)
    if (group) group.drafts.push(draft)
    else groups.set(draft.collection.slug, { collection: draft.collection, drafts: [draft] })
  }

  const ordered = [...groups.values()]
  for (const group of ordered) group.drafts.sort(byCollectionOrder)
  if (standalone.length > 0) ordered.push({ collection: null, drafts: standalone })
  return ordered
}
