import { revalidatePath } from 'next/cache'
import { after } from 'next/server'

/**
 * Re-index a text's Scripture references after an admin save changed its body.
 *
 * Every admin route that writes `texts.body` calls this; sync-index.test.ts
 * fails on one that does not. Runs in `after()`, once the response has gone,
 * because the longest bodies take a few seconds to parse. The body is read back
 * then rather than passed in, so of two quick saves the last one wins.
 *
 * Best-effort, like the PDF rebuilds: a failure is logged, the save stands, and
 * the command it logs repairs it.
 */
export function scheduleScriptureIndex(textId: string): void {
  try {
    after(() => reindexText(textId))
  } catch {
    // Outside a request scope (a test, a script): nothing to schedule.
  }
}

async function reindexText(textId: string): Promise<void> {
  let slug = ''
  try {
    const [{ createServerClient }, { syncScriptureIndex }] = await Promise.all([
      import('@/lib/supabase/server'),
      import('@/lib/scripture/sync-index'),
    ])
    const supabase = createServerClient()
    const { data, error } = await supabase.from('texts').select('id, slug, body, published').eq('id', textId).maybeSingle()
    if (error) throw error
    if (!data) return
    const text = data as { id: string; slug: string; body: string | null; published: boolean }
    slug = text.slug
    const { added, removed } = await syncScriptureIndex(supabase, text)
    console.log(`[scripture-index] ${slug}: +${added} -${removed}`)
    // The save refreshed /scripture before these rows changed. The lookup pages
    // refresh daily on their own (lib/publishing/publish-text.ts says why).
    if (text.published && (added || removed)) revalidatePath('/scripture')
  } catch (err) {
    console.error(
      `[scripture-index] ${slug || textId}: failed. Repair: npx tsx scripts/backfill-scripture-refs.ts --slug=${slug || '<slug>'}`,
      err
    )
  }
}
