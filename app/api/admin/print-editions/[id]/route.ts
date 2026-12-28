import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { printEditionPaths, revalidatePaths } from '@/lib/publishing/revalidate-entities'
import { parseItems, parsePrintEdition } from '@/lib/print-editions/validate'

type Params = { params: Promise<{ id: string }> }

/**
 * Save a print edition and what it contains, in one go. `items` is the full
 * list of linked texts and collections. Refreshes every page that showed the
 * edition's block before the save or shows it after (the linked texts, the
 * linked collections and their chapters), and nothing else: no route-wide
 * purge, and no collection PDF rebuild, since the PDF does not carry the block.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  const body = await request.json()
  const parsed = parsePrintEdition(body)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const items = parseItems(body.items)
  if (!items.ok) return NextResponse.json({ error: items.error }, { status: 400 })

  const supabase = createServerClient()
  const { data: prior } = await supabase
    .from('print_editions')
    .select('id, print_edition_items(text_id, collection_id)')
    .eq('id', id)
    .maybeSingle()
  if (!prior) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const { error } = await supabase
    .from('print_editions')
    .update({ ...parsed.value, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Replace the links: delete-then-insert keeps the unique pairs simple.
  const { error: delError } = await supabase.from('print_edition_items').delete().eq('edition_id', id)
  if (delError) return NextResponse.json({ error: delError.message }, { status: 500 })
  if (items.value.length > 0) {
    const { error: insError } = await supabase
      .from('print_edition_items')
      .insert(items.value.map(i => ({ edition_id: id, ...i })))
    if (insError) return NextResponse.json({ error: insError.message }, { status: 500 })
  }

  const before = (prior.print_edition_items ?? []) as { text_id: string | null; collection_id: string | null }[]
  revalidatePaths(await printEditionPaths(supabase, [...before, ...items.value]))
  return NextResponse.json({ ok: true })
}
