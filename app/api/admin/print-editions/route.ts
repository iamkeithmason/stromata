import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { revalidatePaths } from '@/lib/publishing/revalidate-entities'
import { parsePrintEdition } from '@/lib/print-editions/validate'

/**
 * Create a print edition (migration 050). It starts unpublished and linked to
 * nothing, so no public page changes yet; the call below is a no-op kept so the
 * route follows the admin-write rule (lib/cache/no-route-wide-revalidation.test.ts).
 */
export async function POST(request: NextRequest) {
  const parsed = parsePrintEdition({ ...(await request.json()), published: false })
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const supabase = createServerClient()
  const { data, error } = await supabase.from('print_editions').insert(parsed.value).select('id').single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  revalidatePaths([])
  return NextResponse.json({ ok: true, id: data.id })
}
