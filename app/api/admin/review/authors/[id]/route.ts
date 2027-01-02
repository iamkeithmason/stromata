import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { revalidateAuthor } from '@/lib/authors/revalidate'
import { BIO_MAX_CHARS, approvalProblems, cleanBio, editorialSource, sameBio } from '@/scripts/lib/author-bios.mjs'

type Params = { params: Promise<{ id: string }> }

/**
 * One author's bio in the review queue. Body: { action, bio }.
 *
 *   save     the draft only
 *   hold     the draft, set aside; the live bio is untouched
 *   approve  authors.bio and bio_source ("Editorial, <date>"), then every page
 *            that shows the bio. That includes each of the author's text pages,
 *            because the reader's aside prints it, so Augustine refreshes 208.
 *
 * Approve stores the draft and the bio it replaces first, then the live bio, and
 * marks the draft approved last. So a failed live write leaves the author waiting
 * with the edit intact, and a failed last write changes nothing anyone sees: a
 * draft equal to the live bio already counts as approved (bioLane).
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params

  let payload: { action?: unknown; bio?: unknown }
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 })
  }
  const { action } = payload
  if (action !== 'save' && action !== 'approve' && action !== 'hold') {
    return NextResponse.json({ error: 'action must be save, approve or hold.' }, { status: 400 })
  }
  if (typeof payload.bio !== 'string') {
    return NextResponse.json({ error: 'bio must be text.' }, { status: 400 })
  }
  const bio = cleanBio(payload.bio)
  if (bio.length > BIO_MAX_CHARS) {
    return NextResponse.json({ error: `The bio is ${bio.length} characters; at most ${BIO_MAX_CHARS}.` }, { status: 400 })
  }

  const supabase = createServerClient()
  const { data: author, error: readError } = await supabase
    .from('authors')
    .select('id, bio, bio_source')
    .eq('id', id)
    .maybeSingle()
  if (readError) return NextResponse.json({ error: readError.message }, { status: 500 })
  if (!author) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  if (action === 'approve') {
    const problems = approvalProblems(bio) as string[]
    if (problems.length) return NextResponse.json({ error: problems.join(' ') }, { status: 400 })
  }

  const { error: draftError } = await supabase.from('author_bio_drafts').upsert({
    author_id: id,
    draft: bio || null,
    state: action === 'hold' ? 'held' : 'pending',
    updated_at: new Date().toISOString(),
    ...(action === 'approve' && !sameBio(bio, author.bio) ? { replaced_bio: author.bio } : {}),
  })
  if (draftError) return NextResponse.json({ error: draftError.message }, { status: 500 })
  if (action !== 'approve') return NextResponse.json({ ok: true })

  const bio_source = editorialSource()
  const { error } = await supabase.from('authors').update({ bio, bio_source }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  await supabase.from('author_bio_drafts').update({ state: 'approved' }).eq('author_id', id)
  await revalidateAuthor(supabase, id)
  return NextResponse.json({ ok: true, bio_source })
}
