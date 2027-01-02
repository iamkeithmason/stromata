import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { revalidateAuthor } from '@/lib/authors/revalidate'
import { parseAlternateNames } from '@/lib/authors/names'
import { syncPortraitCardById } from '@/scripts/lib/portrait-card-store.mjs'

type Params = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = createServerClient()

  const { data, error } = await supabase
    .from('authors')
    .select('*, tradition:traditions(slug), era:eras(slug)')
    .eq('id', id)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return NextResponse.json(data)
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  const body = await request.json()
  const { name, slug, alternate_names, tradition_slug, birth_year, death_year, era_slug, bio, bio_source,
    location_id, location, feast_day, feast_day_note, draft, image_url, image_source,
    image_focus_x, image_focus_y, image_zoom } = body

  if (!name || !tradition_slug) {
    return NextResponse.json({ error: 'Name and tradition are required.' }, { status: 400 })
  }

  const supabase = createServerClient()

  // Read before writing: if the slug changed, the page at the OLD path would
  // otherwise keep serving its cached copy.
  const { data: before } = await supabase
    .from('authors')
    .select('slug')
    .eq('id', id)
    .single()

  const { data: tradition } = await supabase
    .from('traditions')
    .select('id')
    .eq('slug', tradition_slug)
    .single()

  if (!tradition) {
    return NextResponse.json({ error: 'Invalid tradition.' }, { status: 400 })
  }

  let era_id: number | null = null
  if (era_slug) {
    const { data: era } = await supabase
      .from('eras')
      .select('id')
      .eq('slug', era_slug)
      .single()
    era_id = era?.id ?? null
  }

  const { error } = await supabase
    .from('authors')
    .update({
      name,
      slug: slug || null,
      // Left alone when the form did not send it, so an older open tab cannot clear it.
      ...(alternate_names === undefined ? {} : { alternate_names: parseAlternateNames(alternate_names, name) }),
      tradition_id: tradition.id,
      birth_year: birth_year ?? null,
      death_year: death_year ?? null,
      era_id,
      bio: bio || null,
      bio_source: bio_source || null,
      location_id: location_id ?? null,
      location: location || null,
      feast_day: feast_day || null,
      feast_day_note: feast_day_note || null,
      draft: draft ?? false,
      image_url: image_url || null,
      image_source: image_source || null,
      image_focus_x: image_focus_x ?? 50,
      image_focus_y: image_focus_y ?? 50,
      image_zoom: image_zoom ?? 1,
    })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Before the refresh, so /authors re-renders with the new card.
  await syncPortraitCardById(supabase, id)
  await revalidateAuthor(supabase, id, [before?.slug as string | undefined])

  return NextResponse.json({ ok: true })
}
