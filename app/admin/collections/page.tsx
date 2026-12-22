import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import {
  resolveCollectionAuthors,
  formatAuthorNames,
  type CollectionAuthorRef,
  type MaybeEmbedded,
} from '@/lib/collections/author'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Collections' }

type Row = {
  id: string; title: string; slug: string; published: boolean
  description: string | null; description_draft: string | null
  author: MaybeEmbedded<CollectionAuthorRef>
  texts: { published: boolean; author: MaybeEmbedded<CollectionAuthorRef> }[]
}

const introWaiting = (c: Row) => !c.description?.trim() && !!c.description_draft?.trim()

type Props = { searchParams: Promise<{ success?: string; show?: string }> }

/** Every collection. Metadata only, never a body. */
export default async function AdminCollectionsPage({ searchParams }: Props) {
  const { success, show } = await searchParams
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('collections')
    // Bylines derive from the texts in reading order, as on the public page
    // (lib/collections/author.ts).
    .select(
      'id, title, slug, published, description, description_draft, author:authors(name, slug), texts(published, author:authors(name, slug))'
    )
    .order('title')
    .order('collection_order', { referencedTable: 'texts' })

  const all = (data ?? []) as unknown as Row[]
  const waiting = all.filter(introWaiting)
  const onlyWaiting = show === 'introductions'
  const rows = onlyWaiting ? waiting : all

  const chip = (active: boolean) =>
    `min-h-11 min-w-11 inline-flex items-center justify-center rounded border px-3 text-sm transition-colors ${
      active ? 'border-stone-800 bg-stone-800 text-white' : 'border-stone-300 text-stone-700 hover:border-stone-500'
    }`

  return (
    <main>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold text-stone-800">
          Collections {!error && <span className="text-stone-500 font-normal text-sm">({all.length})</span>}
        </h1>
        <Link href="/admin/collections/new" prefetch={false} className="min-h-11 inline-flex items-center text-sm text-stone-600 hover:text-stone-900">
          + Add collection
        </Link>
      </div>

      {success === 'collection' && (
        <p role="status" className="text-sm text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2 mb-4">
          Collection saved successfully.
        </p>
      )}

      {error ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
          Could not load collections: {error.message}
        </p>
      ) : (
        <>
          {(waiting.length > 0 || onlyWaiting) && (
            <nav aria-label="Filter collections" className="flex flex-wrap gap-2 mb-4">
              <Link href="/admin/collections" prefetch={false} aria-current={onlyWaiting ? undefined : 'true'} className={chip(!onlyWaiting)}>
                All
              </Link>
              <Link href="/admin/collections?show=introductions" prefetch={false} aria-current={onlyWaiting ? 'true' : undefined} className={chip(onlyWaiting)}>
                Introduction to review ({waiting.length})
              </Link>
            </nav>
          )}
          {rows.length === 0 ? (
            <p className="text-sm text-stone-600">{onlyWaiting ? 'No introductions waiting.' : 'No collections yet.'}</p>
          ) : (
            <ul className="border border-stone-200 rounded bg-white divide-y divide-stone-100">
              {rows.map(c => {
                const live = c.texts.filter(t => t.published).length
                const byline = formatAuthorNames(resolveCollectionAuthors(c.author, c.texts.map(t => t.author)))
                return (
                  <li key={c.id}>
                    <Link
                      href={`/admin/collections/${c.id}/edit`}
                      prefetch={false}
                      className="block px-4 py-3 hover:bg-stone-50 transition-colors"
                    >
                      <span className="block text-sm font-medium text-stone-800">{c.title}</span>
                      <span className="flex flex-wrap gap-x-3 mt-0.5 text-xs text-stone-500">
                        {byline && <span>{byline}</span>}
                        <span className={c.published ? 'text-green-700' : undefined}>
                          {c.published ? '● Published' : '○ Draft'}
                        </span>
                        <span>{live} of {c.texts.length} texts live</span>
                        {!c.published && live > 0 && <span className="text-amber-800">Live texts in a hidden collection</span>}
                        {introWaiting(c)
                          ? <span className="text-amber-800">Draft introduction to review</span>
                          : !c.description?.trim() && <span className="text-amber-800">No introduction</span>}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </main>
  )
}
