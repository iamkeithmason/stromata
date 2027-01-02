/**
 * The admin text record: one form, one save, shown as five tabs.
 *
 * Every tab stays mounted, so this is only a way of looking at the record,
 * never five separate forms. FIELD_TAB says where each field lives, which is how a
 * tab knows it holds unsaved work. Pure, so it is unit tested: the page itself
 * cannot be loaded without Keith's login.
 */

export const RECORD_TABS = [
  { id: 'content', label: 'Content' },
  { id: 'metadata', label: 'Metadata' },
  { id: 'source', label: 'Source' },
  { id: 'related', label: 'Related' },
  { id: 'history', label: 'History' },
] as const

export type RecordTab = (typeof RECORD_TABS)[number]['id']

export type TextRecord = {
  title: string
  slug: string
  authorId: string
  genreSlug: string
  themeSlugs: string[]
  collectionId: string
  collectionOrder: string
  sourceUrl: string
  sourceAttribution: string
  provenanceNotes: string
  translationNotes: string
  ocrQuality: string
  summary: string
  editorialIntroduction: string
  body: string
  published: boolean
  featured: boolean
  featuredFrom: string
  featuredNote: string
  readNextSlug: string
  readNextNote: string
}

/** null: the field sits in the save bar, in view from every tab. */
const FIELD_TAB: Record<keyof TextRecord, RecordTab | null> = {
  summary: 'content',
  editorialIntroduction: 'content',
  body: 'content',
  title: 'metadata',
  slug: 'metadata',
  authorId: 'metadata',
  genreSlug: 'metadata',
  themeSlugs: 'metadata',
  featured: 'metadata',
  featuredFrom: 'metadata',
  featuredNote: 'metadata',
  sourceUrl: 'source',
  sourceAttribution: 'source',
  provenanceNotes: 'source',
  translationNotes: 'source',
  ocrQuality: 'source',
  collectionId: 'related',
  collectionOrder: 'related',
  readNextSlug: 'related',
  readNextNote: 'related',
  published: null,
}

/** The tab named in `?tab=`, or Content for anything else. */
export function parseRecordTab(value: unknown): RecordTab {
  return RECORD_TABS.find(t => t.id === value)?.id ?? 'content'
}

/** The tab an arrow, Home or End key moves to, or null when the key is not ours. */
export function tabForKey(current: RecordTab, key: string): RecordTab | null {
  const at = RECORD_TABS.findIndex(t => t.id === current)
  const n = RECORD_TABS.length
  const to = { ArrowRight: (at + 1) % n, ArrowLeft: (at - 1 + n) % n, Home: 0, End: n - 1 }[key]
  return to === undefined ? null : RECORD_TABS[to].id
}

const same = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    // Themes are a set: unticking and reticking one is not a change.
    ? a.length === b.length && a.every(x => b.includes(x))
    : a === b

export function changedFields(saved: TextRecord, current: TextRecord): (keyof TextRecord)[] {
  return (Object.keys(FIELD_TAB) as (keyof TextRecord)[]).filter(k => !same(saved[k], current[k]))
}

/** Which tabs hold unsaved work. */
export function tabsWithChanges(changed: readonly (keyof TextRecord)[]): Set<RecordTab> {
  return new Set(changed.map(k => FIELD_TAB[k]).filter((t): t is RecordTab => t !== null))
}

/** What the save button will do, said plainly when it changes what readers see. */
export function saveLabel(wasPublished: boolean, published: boolean): string {
  if (wasPublished === published) return 'Save'
  return published ? 'Save and publish' : 'Save and unpublish'
}

/** The PATCH /api/admin/texts/[id] body. Always the whole record. */
export function recordPayload(r: TextRecord) {
  return {
    title: r.title,
    slug: r.slug,
    author_id: r.authorId,
    genre_slug: r.genreSlug,
    theme_slugs: r.themeSlugs,
    collection_id: r.collectionId || null,
    collection_order: r.collectionId ? Number(r.collectionOrder) || null : null,
    source_url: r.sourceUrl || null,
    source_attribution: r.sourceAttribution || null,
    provenance_notes: r.provenanceNotes || null,
    translation_notes: r.translationNotes || null,
    ocr_quality: r.ocrQuality || null,
    summary: r.summary || null,
    editorial_introduction: r.editorialIntroduction || null,
    body: r.body,
    published: r.published,
    featured: r.featured,
    featured_from: r.featuredFrom || null,
    featured_note: r.featuredNote || null,
    read_next_slug: r.readNextSlug.trim() || null,
    read_next_note: r.readNextNote.trim() || null,
  }
}

export type HistoryEvent = { at: string; label: string; detail?: string }

/** What the database knows about a text's past, newest first. */
export function textHistory(t: {
  created_at: string
  updated_at: string | null
  published: boolean
  published_at: string | null
  backups: { reason: string | null; created_at: string }[]
}): HistoryEvent[] {
  const events: HistoryEvent[] = t.backups.map(b => ({
    at: b.created_at,
    label: 'Earlier version kept',
    detail: b.reason ?? undefined,
  }))
  if (t.published_at) {
    events.push({ at: t.published_at, label: t.published ? 'Published' : 'First published (now a draft)' })
  }
  if (t.updated_at && t.updated_at !== t.created_at) events.push({ at: t.updated_at, label: 'Last changed' })
  events.push({ at: t.created_at, label: 'Added to Stromata' })
  return events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}
