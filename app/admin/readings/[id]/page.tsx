import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import EditReadingForm, { type TextOption } from './EditReadingForm'

type Props = { params: Promise<{ id: string }> }

export default async function EditReadingPage({ params }: Props) {
  const { id } = await params
  const supabase = createServerClient()

  const [{ data: reading }, { data: textRows }] = await Promise.all([
    supabase
      .from('readings')
      .select('id, slug, title, subtitle, introduction, published, reading_texts(text_id, position, note)')
      .eq('id', id)
      .maybeSingle(),
    // Metadata only, never bodies: ~800 small rows for the "add a text" picker.
    supabase
      .from('texts')
      .select('id, title, slug, published, author:authors(name)')
      .order('title'),
  ])
  if (!reading) notFound()

  const options: TextOption[] = ((textRows ?? []) as unknown as {
    id: string; title: string; slug: string; published: boolean; author: { name: string } | null
  }[]).map(t => ({ id: t.id, title: t.title, slug: t.slug, published: t.published, authorName: t.author?.name ?? null }))

  const members = ((reading.reading_texts ?? []) as { text_id: string; position: number; note: string | null }[])
    .sort((a, b) => a.position - b.position)
    .map(m => ({ textId: m.text_id, note: m.note ?? '' }))

  return (
    <main>
      <div className="mb-8">
        <Link href="/admin/readings" className="text-sm text-stone-500 hover:text-stone-700">← Back to Readings</Link>
      </div>
      <h1 className="text-2xl font-serif text-stone-800 mb-8">Edit Reading</h1>
      <EditReadingForm
        id={reading.id}
        initial={{
          title: reading.title,
          slug: reading.slug,
          subtitle: reading.subtitle ?? '',
          introduction: reading.introduction ?? '',
          published: reading.published,
          members,
        }}
        options={options}
      />
    </main>
  )
}
