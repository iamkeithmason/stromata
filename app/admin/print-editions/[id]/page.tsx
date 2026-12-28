import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import EditPrintEditionForm, { type LinkOption } from './EditPrintEditionForm'

type Props = { params: Promise<{ id: string }> }

export default async function EditPrintEditionPage({ params }: Props) {
  const { id } = await params
  const supabase = createServerClient()

  const [{ data: edition }, { data: textRows }, { data: collectionRows }] = await Promise.all([
    supabase
      .from('print_editions')
      .select('id, slug, title, subtitle, isbn, asin, format, price_label, cover_image_path, published, print_edition_items(text_id, collection_id)')
      .eq('id', id)
      .maybeSingle(),
    // Metadata only, never bodies, for the "link a text" picker.
    supabase.from('texts').select('id, title, slug, published, author:authors(name)').order('title'),
    supabase.from('collections').select('id, title, slug, published').order('title'),
  ])
  if (!edition) notFound()

  const options: LinkOption[] = [
    ...((collectionRows ?? []) as { id: string; title: string; slug: string; published: boolean }[]).map(c => ({
      kind: 'collection' as const, id: c.id, title: c.title, slug: c.slug, published: c.published, authorName: null,
    })),
    ...((textRows ?? []) as unknown as { id: string; title: string; slug: string; published: boolean; author: { name: string } | null }[]).map(t => ({
      kind: 'text' as const, id: t.id, title: t.title, slug: t.slug, published: t.published, authorName: t.author?.name ?? null,
    })),
  ]

  const items = ((edition.print_edition_items ?? []) as { text_id: string | null; collection_id: string | null }[])
    .map(i => (i.collection_id ? { kind: 'collection' as const, id: i.collection_id } : { kind: 'text' as const, id: i.text_id as string }))

  return (
    <main>
      <div className="mb-8">
        <Link href="/admin/print-editions" className="text-sm text-stone-500 hover:text-stone-700">← Back to print editions</Link>
      </div>
      <h1 className="text-2xl font-serif text-stone-800 mb-8">Edit print edition</h1>
      <EditPrintEditionForm
        id={edition.id}
        initial={{
          title: edition.title,
          slug: edition.slug,
          subtitle: edition.subtitle ?? '',
          isbn: edition.isbn ?? '',
          asin: edition.asin,
          format: edition.format ?? 'Paperback',
          price_label: edition.price_label ?? '',
          cover_image_path: edition.cover_image_path ?? '',
          published: edition.published,
          items,
        }}
        options={options}
      />
    </main>
  )
}
