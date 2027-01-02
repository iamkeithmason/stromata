import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { approveBatch } from '@/lib/review/batch'

type Params = { params: Promise<{ id: string }> }

/**
 * Approve a collection's ready drafts in one action, or undo that.
 *
 * Changes review_state only. Nothing becomes public here: publishing stays a
 * separate action through the publish route, so no page needs refreshing.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params

  let payload: { text_ids?: unknown; action?: unknown } | null
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Body must be JSON.' }, { status: 400 })
  }

  const ids = Array.isArray(payload?.text_ids)
    ? payload.text_ids.filter((v): v is string => typeof v === 'string')
    : []
  if (ids.length === 0) {
    return NextResponse.json({ error: 'text_ids must be a non-empty array.' }, { status: 400 })
  }
  const action = payload?.action
  if (action !== 'approve' && action !== 'undo') {
    return NextResponse.json({ error: 'action must be approve or undo.' }, { status: 400 })
  }

  const result = await approveBatch(createServerClient(), id, ids, action)
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
  return NextResponse.json({ changed: result.changed, skipped: result.skipped })
}
