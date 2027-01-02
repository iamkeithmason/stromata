import { revalidatePath } from 'next/cache'
import { scheduleCollectionPdfRebuilds } from '@/lib/pdf/collection-pdf-schedule'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Refresh the public pages that render a taxonomy / place / collection row,
 * after an admin editor has saved it.
 *
 * WHY THIS EXISTS (2026-10-04). The public pages used to refresh hourly, so an
 * admin save that forgot to call `revalidatePath` was invisible for at most an
 * hour and nobody noticed that the era / tradition / theme / location /
 * collection editors never called it at all. The pages now refresh weekly (the
 * Vercel Hobby CPU fix — see CHANGELOG 2026-10-04), which would turn "an hour"
 * into "a week" and make a saved description look like it had not saved. The
 * text and author editors already revalidate (`lib/publishing/publish-text.ts`,
 * `lib/authors/revalidate.ts`); this is the same thing for the rest.
 *
 * One function rather than a copy per route, for the reason `authorPaths` gives:
 * a second implementation of "where does X appear" is what goes stale.
 *
 * Every surface is a concrete path. Until 2026-11-04 a location or collection
 * save also marked whole dynamic routes stale (`revalidatePath('/texts/[slug]',
 * 'page')`), on the theory that marking is lazy and costs only the pages that
 * get visited. Crawlers visit all of them: one chapter edit re-rendered the
 * whole library of ~770 text pages and re-read every body from Supabase, the
 * same bill as a production deploy. The pages that really change are few and
 * cheap to list (a collection's published chapters; a location's authors and
 * their texts), so `collectionTextPaths` and `locationPaths` list them, and
 * `lib/cache/no-route-wide-revalidation.test.ts` keeps the pattern form out.
 */
export type Entity = 'era' | 'tradition' | 'theme' | 'location' | 'collection' | 'reading'

export type Surfaces = { paths: string[] }

/**
 * Pure, so the surface list is testable without mocking `next/cache`.
 *
 * Pass every slug the row has had in this save — the new one and, for a rename,
 * the one it had before — or the page at the old path keeps its stale copy.
 * Nullish and duplicate slugs are dropped.
 */
export function entitySurfaces(
  entity: Entity,
  slugs: (string | null | undefined)[]
): Surfaces {
  const real = [...new Set(slugs.filter((s): s is string => Boolean(s)))]
  switch (entity) {
    // An era's name, dates and description are also on the /eras index, and a
    // tradition's name on /traditions.
    case 'era':
      return { paths: ['/eras', ...real.map(s => `/eras/${s}`)] }
    case 'tradition':
      return { paths: ['/traditions', ...real.map(s => `/traditions/${s}`)] }
    // A theme's description shows on its own page and nowhere else: /themes takes
    // its names from THEME_CLUSTERS.
    case 'theme':
      return { paths: real.map(s => `/themes/${s}`) }
    // A location's name is also printed in the author aside on author and text
    // pages: the caller adds those from `locationPaths`.
    case 'location':
      return { paths: ['/locations', ...real.map(s => `/locations/${s}`)] }
    // Title, description and the published flag also drive each member text's
    // collection nav (an unpublished collection reads as no collection at all):
    // the caller adds those from `collectionTextPaths`.
    case 'collection':
      return { paths: ['/', '/texts', ...real.map(s => `/collections/${s}`)] }
    // A Reading (migration 048) shows on its own page and the index; each member
    // text's band names it too: the caller adds those from `readingTextPaths`.
    case 'reading':
      return { paths: ['/readings', ...real.map(s => `/readings/${s}`)] }
  }
}

/**
 * Best-effort, like `revalidateAuthor`: the write is already committed by the
 * time this runs, and a stale page is a far smaller problem than a save that
 * reports failure after having saved.
 *
 * `extraPaths` carries the pages that render the row inside them, from
 * `collectionTextPaths` / `locationPaths`.
 */
export function revalidateEntity(
  entity: Entity,
  slugs: (string | null | undefined)[],
  extraPaths: string[] = []
): void {
  const { paths } = entitySurfaces(entity, slugs)
  const all = new Set([...paths, ...extraPaths])
  for (const path of all) {
    try {
      revalidatePath(path)
    } catch {
      /* one bad path must not stop the rest */
    }
  }
  // A collection save rebuilds its stored PDF; a rename's old slug finds no
  // published collection and removes the old file.
  scheduleCollectionPdfRebuilds(all)
}

/**
 * The reader pages of a collection's published chapters. Each one renders the
 * collection's title and prev/next links to its siblings, so a change to the
 * collection row, or to any one chapter, changes all of them. Unpublished
 * chapters have no public page to refresh.
 *
 * Also the author pages of those chapters' authors: since 26 Nov 2026 an author
 * page lists its works with each collection's title, slug and published state
 * (lib/works.ts), so a collection save changes them too.
 *
 * Selects slugs only. Returns [] on any error: callers are best-effort.
 */
export async function collectionTextPaths(
  supabase: SupabaseClient,
  collectionId: string | null | undefined
): Promise<string[]> {
  if (!collectionId) return []
  try {
    const { data, error } = await supabase
      .from('texts')
      .select('slug, author:authors(slug)')
      .eq('collection_id', collectionId)
      .eq('published', true)
    if (error || !data) return []
    const rows = data as unknown as { slug: string | null; author: { slug: string | null } | null }[]
    return [...slugPaths('/texts', rows), ...slugPaths('/authors', rows.map(r => r.author ?? {}))]
  } catch {
    return []
  }
}

/**
 * The author pages, and those authors' published text pages, that print a
 * location's name in their author aside. Slug columns only; [] on any error.
 */
export async function locationPaths(
  supabase: SupabaseClient,
  locationId: string | null | undefined
): Promise<string[]> {
  if (!locationId) return []
  try {
    const { data: authors, error } = await supabase
      .from('authors')
      .select('id, slug')
      .eq('location_id', locationId)
    if (error || !authors || authors.length === 0) return []
    const { data: texts } = await supabase
      .from('texts')
      .select('slug')
      .in('author_id', authors.map(a => a.id))
      .eq('published', true)
    return [...slugPaths('/authors', authors), ...slugPaths('/texts', texts ?? [])]
  } catch {
    return []
  }
}

/** `[{ slug: 'a' }, { slug: null }]` → `['/texts/a']`. Pure; exported for tests. */
export function slugPaths(prefix: string, rows: { slug?: string | null }[]): string[] {
  return [...new Set(rows.map(r => r.slug).filter((s): s is string => Boolean(s)))].map(
    s => `${prefix}/${s}`
  )
}

/**
 * The reader pages of a Reading's published texts, each of which prints the
 * Reading's title and its next text. Pass every text that was a member before
 * or after the save, so a removed text loses its band too. Slugs only; [] on
 * any error.
 */
export async function readingTextPaths(
  supabase: SupabaseClient,
  textIds: (string | null | undefined)[]
): Promise<string[]> {
  const ids = [...new Set(textIds.filter((s): s is string => Boolean(s)))]
  if (ids.length === 0) return []
  try {
    const { data, error } = await supabase.from('texts').select('slug').in('id', ids).eq('published', true)
    if (error || !data) return []
    return slugPaths('/texts', data)
  } catch {
    return []
  }
}

/**
 * Refresh exactly these pages, and nothing else: no entity's own surfaces, and
 * no collection PDF rebuild. For saves whose only public effect is a block
 * inside other pages, such as a print edition (migration 050), whose "Also in
 * print" block changes a collection page and its chapters but not the
 * collection's PDF. Best-effort, like `revalidateEntity`.
 */
export function revalidatePaths(paths: Iterable<string>): void {
  for (const path of new Set(paths)) {
    try {
      revalidatePath(path)
    } catch {
      /* one bad path must not stop the rest */
    }
  }
}

/**
 * The pages a print edition's "Also in print" block appears on: each linked
 * text's reader page, and each linked collection's page plus its published
 * chapters (a text shows the editions of its collection too). Pass the items
 * from before and after a save, so a removed link loses its block. Slug columns
 * only; [] on any error.
 */
export async function printEditionPaths(
  supabase: SupabaseClient,
  items: { text_id?: string | null; collection_id?: string | null }[]
): Promise<string[]> {
  const textIds = [...new Set(items.map(i => i.text_id).filter((s): s is string => Boolean(s)))]
  const collectionIds = [...new Set(items.map(i => i.collection_id).filter((s): s is string => Boolean(s)))]
  const paths: string[] = []
  try {
    if (textIds.length > 0) {
      const { data } = await supabase.from('texts').select('slug').in('id', textIds).eq('published', true)
      paths.push(...slugPaths('/texts', data ?? []))
    }
    if (collectionIds.length > 0) {
      const { data: cols } = await supabase.from('collections').select('slug').in('id', collectionIds).eq('published', true)
      paths.push(...slugPaths('/collections', cols ?? []))
      const { data: chapters } = await supabase
        .from('texts')
        .select('slug')
        .in('collection_id', collectionIds)
        .eq('published', true)
      paths.push(...slugPaths('/texts', chapters ?? []))
    }
  } catch {
    /* best-effort: return what was found */
  }
  return [...new Set(paths)]
}
