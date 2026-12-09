import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { revalidateEntity, readingTextPaths } from '@/lib/publishing/revalidate-entities'

type Params = { params: Promise<{ id: string }> }

type MemberInput = { text_id: string; note?: string | null }

/**
 * Save a Reading and its ordered texts in one go. `texts` is the full list in
 * reading order; positions are written 1..n from it, so the form never has to
 * think about gaps. Refreshes the Reading's pages and every text that was a
 * member before or after the save.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  const body = await request.json()
  const { title, slug, subtitle, introduction, published } = body as {
    title?: string; slug?: string; subtitle?: string | null; introduction?: string | null; published?: boolean
  }
  const texts = (body.texts ?? []) as MemberInput[]

  if (!title || !slug) {
    return NextResponse.json({ error: 'Title and slug are required.' }, { status: 400 })
  }
  if (new Set(texts.map(t => t.text_id)).size !== texts.length) {
    return NextResponse.json({ error: 'A text appears twice in this Reading.' }, { status: 400 })
  }
  if (texts.some(t => (t.note ?? '').length > 280)) {
    return NextResponse.json({ error: 'Each note is at most 280 characters.' }, { status: 400 })
  }

  const supabase = createServerClient()
  const { data: prior } = await supabase
    .from('readings')
    .select('slug, published, published_at, reading_texts(text_id)')
    .eq('id', id)
    .maybeSingle()
  if (!prior) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const { error } = await supabase
    .from('readings')
    .update({
      title,
      slug,
      subtitle: subtitle || null,
      introduction: introduction || null,
      published: published ?? false,
      published_at: published && !prior.published_at ? new Date().toISOString() : prior.published_at,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Replace the membership. Delete-then-insert keeps (reading, position) unique
  // without juggling positions in place.
  const { error: delError } = await supabase.from('reading_texts').delete().eq('reading_id', id)
  if (delError) return NextResponse.json({ error: delError.message }, { status: 500 })
  if (texts.length > 0) {
    const { error: insError } = await supabase.from('reading_texts').insert(
      texts.map((t, i) => ({ reading_id: id, text_id: t.text_id, position: i + 1, note: t.note?.trim() || null }))
    )
    if (insError) return NextResponse.json({ error: insError.message }, { status: 500 })
  }

  const before = ((prior.reading_texts ?? []) as { text_id: string }[]).map(r => r.text_id)
  const after = texts.map(t => t.text_id)
  revalidateEntity('reading', [slug, prior.slug], await readingTextPaths(supabase, [...before, ...after]))
  return NextResponse.json({ ok: true })
}
