import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createServerClient } from '@/lib/supabase/server'
import { formatAuthorNames, resolveCollectionAuthors, type CollectionAuthorRef, type MaybeEmbedded } from '@/lib/collections/author'
import { draftIntroduction, usableCount } from '@/scripts/lib/introductions.mjs'

type Params = { params: Promise<{ id: string }> }

type TextRow = {
  editorial_introduction: string | null
  note_draft: string | null
  summary: string | null
  author: MaybeEmbedded<CollectionAuthorRef>
}

/**
 * Draft a collection's introduction with Claude, from its texts' notes and
 * summaries (never a body), and keep it in `description_draft`. The live
 * introduction (`description`) is untouched: Keith copies the draft across in
 * the edit form and saves, which is the only path that changes the public page.
 * One call, a few thousand input tokens, a cent or two on Opus.
 */
export async function POST(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = createServerClient()

  const { data: collection } = await supabase
    .from('collections')
    .select('id, title, author:authors(name, slug, draft)')
    .eq('id', id)
    .maybeSingle()
  if (!collection) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const { data } = await supabase
    .from('texts')
    .select('editorial_introduction, note_draft, summary, author:authors(name, slug, draft)')
    .eq('collection_id', id)
    .order('collection_order', { ascending: true, nullsFirst: false })
    .order('title')
  const texts = (data ?? []) as unknown as TextRow[]

  if (usableCount(texts) === 0) {
    return NextResponse.json(
      { error: 'None of this collection’s texts has a note or summary yet, so there is nothing to write from.' },
      { status: 422 }
    )
  }

  const author = formatAuthorNames(
    resolveCollectionAuthors(collection.author as MaybeEmbedded<CollectionAuthorRef>, texts.map(t => t.author))
  )

  let result
  try {
    result = await draftIntroduction({
      anthropic: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
      kind: 'collection',
      input: { title: collection.title as string, author, texts },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Claude API error: ${message}` }, { status: 502 })
  }
  if (!result.text) {
    return NextResponse.json({ error: 'No usable draft came back. Try again.' }, { status: 502 })
  }

  const { error } = await supabase.from('collections').update({ description_draft: result.text }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ draft: result.text, warnings: result.warnings })
}
