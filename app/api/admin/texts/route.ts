import { NextRequest, NextResponse } from 'next/server'
import { revalidateText } from '@/lib/publishing/publish-text'
import { scheduleScriptureIndex } from '@/lib/scripture/schedule-index'
import { createServerClient } from '@/lib/supabase/server'
import { themeCapError } from '@/lib/admin/theme-cap'
import { noteProblemMessage } from '@/lib/markdown/notes'

export async function GET() {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('texts')
    .select('id, title, slug, published, author:authors(name), genre:genres(name)')
    .order('title')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const payload = await request.json()
  const {
    title,
    slug,
    author_id,
    genre_slug,
    theme_slugs,
    collection_id,
    collection_order,
    source_url,
    source_attribution,
    provenance_notes,
    translation_notes,
    ocr_quality,
    summary,
    editorial_introduction,
    body: textBody,
    published,
  } = payload

  if (!title || !slug || !author_id || !genre_slug || !textBody) {
    return NextResponse.json({ error: 'Required fields missing.' }, { status: 400 })
  }

  const capError = themeCapError(theme_slugs)
  if (capError) {
    return NextResponse.json({ error: capError }, { status: 400 })
  }

  // Every note marker needs one definition and every definition a marker (lib/markdown/notes.ts).
  const noteError = noteProblemMessage(textBody) ?? (editorial_introduction ? noteProblemMessage(editorial_introduction) : null)
  if (noteError) {
    return NextResponse.json({ error: noteError }, { status: 400 })
  }

  const supabase = createServerClient()

  const { data: genre } = await supabase
    .from('genres')
    .select('id')
    .eq('slug', genre_slug)
    .single()

  if (!genre) {
    return NextResponse.json({ error: 'Invalid genre.' }, { status: 400 })
  }

  const { data: text, error: textError } = await supabase
    .from('texts')
    .insert({
      title,
      slug,
      author_id,
      genre_id: genre.id,
      body: textBody,
      collection_id: collection_id || null,
      collection_order: collection_order || null,
      source_url: source_url || null,
      source_attribution: source_attribution || null,
      provenance_notes: provenance_notes || null,
      translation_notes: translation_notes || null,
      ocr_quality: ocr_quality || null,
      summary: summary || null,
      editorial_introduction: editorial_introduction || null,
      published: published ?? false,
    })
    .select('id')
    .single()

  if (textError) return NextResponse.json({ error: textError.message }, { status: 500 })

  if (theme_slugs && theme_slugs.length > 0) {
    const { data: themes } = await supabase
      .from('themes')
      .select('id')
      .in('slug', theme_slugs)

    if (themes && themes.length > 0) {
      await supabase
        .from('text_themes')
        .insert(themes.map((t: { id: number }) => ({ text_id: text.id, theme_id: t.id })))
    }
  }

  // One shared surface list (lib/publishing/publish-text.ts), not an inline one
  // per route — this used to miss the collection, era, tradition and location
  // pages, all of which are ISR and all of which render this text.
  await revalidateText(supabase, text.id)
  scheduleScriptureIndex(text.id)

  return NextResponse.json({ ok: true })
}
