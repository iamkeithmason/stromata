import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { revalidateEntity } from '@/lib/publishing/revalidate-entities'

/** Create a Reading (migration 045). Always starts unpublished, with no texts. */
export async function POST(request: NextRequest) {
  const { title, slug } = await request.json()
  if (!title || !slug) {
    return NextResponse.json({ error: 'Title and slug are required.' }, { status: 400 })
  }
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('readings')
    .insert({ title, slug, published: false })
    .select('id')
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidateEntity('reading', [slug])
  return NextResponse.json({ ok: true, id: data.id })
}
