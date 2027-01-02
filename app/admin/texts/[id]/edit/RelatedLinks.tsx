import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { byCollectionOrder } from '@/lib/admin/draft-groups'
import { one, type MaybeEmbedded } from '@/lib/collections/author'

// Where else this text appears, as last saved. Read-only: each link opens the
// page where that connection is edited. Titles and counts only, never a body.

type Item = { key: string; href: string; label: string; note?: string }
type TextRef = { id: string; title: string; collection_order: number | null; published: boolean }

const textItem = (t: TextRef, note?: string): Item => ({
  key: t.id,
  href: `/admin/texts/${t.id}/edit`,
  label: t.title,
  note: [note, t.published ? null : 'draft'].filter(Boolean).join(', ') || undefined,
})

export default async function RelatedLinks({ id, collectionId }: { id: string; collectionId: string | null }) {
  const supabase = createServerClient()
  const [siblings, readings, editions, sentFrom, scripture] = await Promise.all([
    collectionId
      ? supabase.from('texts').select('id, title, collection_order, published').eq('collection_id', collectionId)
      : null,
    supabase.from('reading_texts').select('reading:readings(id, title, published)').eq('text_id', id),
    supabase
      .from('print_edition_items')
      .select('edition:print_editions(id, title)')
      .or(collectionId ? `text_id.eq.${id},collection_id.eq.${collectionId}` : `text_id.eq.${id}`),
    supabase.from('texts').select('id, title, collection_order, published').eq('read_next_text_id', id).order('title'),
    supabase.from('text_scripture_references').select('text_id', { count: 'exact', head: true }).eq('text_id', id),
  ])
  const failed = [siblings, readings, editions, sentFrom, scripture].some(r => r?.error)

  const parts = ((siblings?.data ?? []) as TextRef[]).sort(byCollectionOrder)
  const at = parts.findIndex(p => p.id === id)
  const neighbours = [
    parts[at - 1] && textItem(parts[at - 1], 'previous'),
    at >= 0 && parts[at + 1] && textItem(parts[at + 1], 'next'),
  ].filter((i): i is Item => !!i)

  const readingItems = ((readings.data ?? []) as unknown as { reading: MaybeEmbedded<{ id: string; title: string; published: boolean }> }[])
    .flatMap(r => one(r.reading) ?? [])
    .map(r => ({ key: r.id, href: `/admin/readings/${r.id}`, label: r.title, note: r.published ? undefined : 'draft' }))

  const editionItems = new Map(
    ((editions.data ?? []) as unknown as { edition: MaybeEmbedded<{ id: string; title: string }> }[])
      .flatMap(e => one(e.edition) ?? [])
      .map(e => [e.id, { key: e.id, href: `/admin/print-editions/${e.id}`, label: e.title }])
  )

  const groups: { name: string; items: Item[] }[] = [
    { name: at >= 0 ? `In its collection (part ${at + 1} of ${parts.length})` : 'In its collection', items: neighbours },
    { name: 'Readings that include it', items: readingItems },
    { name: 'Print editions', items: [...editionItems.values()] },
    { name: 'Texts that send readers here', items: ((sentFrom.data ?? []) as TextRef[]).map(t => textItem(t)) },
  ].filter(g => g.items.length > 0)

  return (
    <section aria-labelledby="also-appears" className="border-t border-stone-200 pt-6">
      <h2 id="also-appears" className="text-sm font-semibold text-stone-800">Where else it appears</h2>
      {failed && <p className="mt-1 text-sm text-amber-900">Some of these could not be read. Reload to try again.</p>}
      {groups.map(g => (
        <div key={g.name} className="mt-3">
          <h3 className="text-sm text-stone-600">{g.name}</h3>
          <ul>
            {g.items.map(i => (
              <li key={i.key}>
                <Link href={i.href} prefetch={false} className="min-h-11 inline-flex items-center text-sm text-stone-800 underline decoration-stone-300 hover:decoration-stone-600">
                  {i.label}{i.note && ` (${i.note})`}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {!failed && groups.length === 0 && (
        <p className="mt-1 text-sm text-stone-600">No collection, Reading, print edition or “read next” pick points here.</p>
      )}
      {!scripture.error && (
        <p className="mt-3 text-sm text-stone-600">
          {scripture.count ? `Cites Scripture ${scripture.count} ${scripture.count === 1 ? 'time' : 'times'} in the index.` : 'No Scripture references indexed.'}
        </p>
      )}
    </section>
  )
}
