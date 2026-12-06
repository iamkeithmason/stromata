import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { createServerClient } from '@/lib/supabase/server'
import { draftIntroduction, usableCount } from '@/scripts/lib/introductions.mjs'

type Params = { params: Promise<{ id: string }> }

type TextRow = {
  id: string
  title: string
  editorial_introduction: string | null
  note_draft: string | null
  summary: string | null
  author: { name: string } | { name: string }[] | null
}

/**
 * Draft a Reading's introduction with Claude and hand it back to the form.
 * Nothing is written: the form shows the draft beside the introduction field,
 * and only Keith's save changes the Reading. It drafts from what is on screen
 * (title, subtitle, the texts in their current order with Keith's one-line
 * notes), so he can draft before saving a reordering. Metadata only, never a
 * body: a cent or two on Opus.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  const payload = (await request.json().catch(() => ({}))) as {
    title?: string
    subtitle?: string | null
    texts?: { text_id: string; note?: string | null }[]
  }
  const members = payload.texts ?? []
  if (!payload.title) return NextResponse.json({ error: 'The Reading needs a title first.' }, { status: 400 })
  if (members.length === 0) return NextResponse.json({ error: 'Add some texts first.' }, { status: 400 })

  const supabase = createServerClient()
  const { data: reading } = await supabase.from('readings').select('id').eq('id', id).maybeSingle()
  if (!reading) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const { data } = await supabase
    .from('texts')
    .select('id, title, editorial_introduction, note_draft, summary, author:authors(name)')
    .in('id', members.map(m => m.text_id))
  const byId = new Map(((data ?? []) as unknown as TextRow[]).map(t => [t.id, t]))

  const texts = members
    .map(m => {
      const t = byId.get(m.text_id)
      if (!t) return null
      const author = Array.isArray(t.author) ? t.author[0] : t.author
      return { ...t, authorName: author?.name ?? null, readingNote: m.note ?? null }
    })
    .filter((t): t is NonNullable<typeof t> => t !== null)

  if (usableCount(texts) === 0) {
    return NextResponse.json({ error: 'None of these texts has a note or summary yet, so there is nothing to write from.' }, { status: 422 })
  }

  try {
    const result = await draftIntroduction({
      anthropic: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
      kind: 'reading',
      input: { title: payload.title, subtitle: payload.subtitle ?? null, texts },
    })
    if (!result.text) return NextResponse.json({ error: 'No usable draft came back. Try again.' }, { status: 502 })
    return NextResponse.json({ draft: result.text, warnings: result.warnings })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: `Claude API error: ${message}` }, { status: 502 })
  }
}
