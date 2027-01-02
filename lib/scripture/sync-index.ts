import type { SupabaseClient } from '@supabase/supabase-js'
import { parseReferences } from './parse'
import type { ScriptureRef } from './types'

/**
 * Bring one text's rows in text_scripture_references into step with its body.
 *
 * The one implementation, shared by the admin saves (schedule-index.ts) and
 * scripts/backfill-scripture-refs.ts, which pipeline-import.mjs runs.
 */

export interface RefRow {
  text_id: string
  osis: string
  book: string
  chapter: number
  verse_start: number | null
  verse_end: number | null
  raw: string
}

const PAGE = 1000 // PostgREST returns at most 1,000 rows, silently

/** Collapse repeated citations of the same reference in one text to one row each. */
export function toRows(textId: string, refs: ScriptureRef[]): RefRow[] {
  const byOsis = new Map<string, RefRow>()
  for (const r of refs) {
    if (byOsis.has(r.osis)) continue
    byOsis.set(r.osis, {
      text_id: textId,
      osis: r.osis,
      book: r.book,
      chapter: r.chapter,
      verse_start: r.verse,
      verse_end: r.verseEnd,
      raw: r.raw.trim().slice(0, 200),
    })
  }
  return [...byOsis.values()]
}

/** What to add and what to remove. Pure. */
export function planSync(textId: string, body: string, storedOsis: Iterable<string>): { toAdd: RefRow[]; toRemove: string[] } {
  const rows = toRows(textId, parseReferences(body))
  const stored = new Set(storedOsis)
  const wanted = new Set(rows.map((r) => r.osis))
  return {
    toAdd: rows.filter((r) => !stored.has(r.osis)),
    toRemove: [...stored].filter((o) => !wanted.has(o)),
  }
}

async function fetchStoredOsis(supabase: SupabaseClient, textId: string): Promise<string[]> {
  const out: string[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('text_scripture_references')
      .select('osis')
      .eq('text_id', textId)
      .order('osis')
      .range(from, from + PAGE - 1)
    if (error) throw error
    out.push(...(data ?? []).map((r: { osis: string }) => r.osis))
    if ((data ?? []).length < PAGE) return out
  }
}

/** Add the rows the index lacks, then drop the ones the body no longer has. Throws on a database error. */
export async function syncScriptureIndex(
  supabase: SupabaseClient,
  text: { id: string; body: string | null },
  { dryRun = false }: { dryRun?: boolean } = {}
): Promise<{ added: number; removed: number }> {
  const { toAdd, toRemove } = planSync(text.id, text.body ?? '', await fetchStoredOsis(supabase, text.id))
  if (!dryRun) {
    for (let i = 0; i < toAdd.length; i += 500) {
      const { error } = await supabase
        .from('text_scripture_references')
        .upsert(toAdd.slice(i, i + 500), { onConflict: 'text_id,osis', ignoreDuplicates: true })
      if (error) throw error
    }
    for (let i = 0; i < toRemove.length; i += 50) {
      const { error } = await supabase
        .from('text_scripture_references')
        .delete()
        .eq('text_id', text.id)
        .in('osis', toRemove.slice(i, i + 50))
      if (error) throw error
    }
  }
  return { added: toAdd.length, removed: toRemove.length }
}
