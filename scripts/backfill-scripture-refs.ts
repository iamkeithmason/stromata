/**
 * backfill-scripture-refs.ts — Populate text_scripture_references from bodies.
 *
 * Parses a text's Markdown body with lib/scripture and writes one row per
 * distinct scripture reference (deduplicated by OSIS within the text) into the
 * text_scripture_references table. pipeline-import.mjs runs it over the texts it
 * has just imported, so imports index themselves. Run it by hand after editing
 * a body, or to index texts that were missed.
 *
 * Usage:
 *   npx tsx scripts/backfill-scripture-refs.ts                # texts with no references indexed
 *   npx tsx scripts/backfill-scripture-refs.ts --slug=foo,bar # only these texts, brought up to date
 *   npx tsx scripts/backfill-scripture-refs.ts --force        # every text, brought up to date
 *   npx tsx scripts/backfill-scripture-refs.ts --dry-run      # report only; no writes
 *
 * "Brought up to date" adds the missing rows first and then removes the ones the
 * body no longer supports, so a text is never left without its index.
 *
 * Meter: Supabase egress. It reads texts.body, so --force costs one full-corpus
 * read (~45 MB uncompressed), and the default mode re-reads every text that
 * cites nothing. Prefer --slug. Parsing is slow too: about 7 minutes for all.
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 */

import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

import { parseReferences } from '../lib/scripture'
import type { ScriptureRef } from '../lib/scripture'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env.local'), override: true })

const dryRun = process.argv.includes('--dry-run')
const force = process.argv.includes('--force')
const slugs = process.argv
  .find((a) => a.startsWith('--slug='))
  ?.slice('--slug='.length)
  .split(',')
  .filter(Boolean)

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}
const supabase = createClient(url, key)

interface TextRow {
  id: string
  slug: string
  body: string
}

interface RefRow {
  text_id: string
  osis: string
  book: string
  chapter: number
  verse_start: number | null
  verse_end: number | null
  raw: string
}

/** Collapse repeated citations of the same reference in one text to one row each. */
function toRows(textId: string, refs: ScriptureRef[]): RefRow[] {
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

const PAGE = 1000 // PostgREST returns at most 1,000 rows, silently
const SLUG_BATCH = 40 // keeps the request URL short
const BODY_BATCH = 10 // 40 long bodies at once hit the statement timeout

/** Ids of the texts to process. Bodies are fetched later, in batches. */
async function selectIds(): Promise<string[]> {
  if (slugs) {
    const found: { id: string; slug: string }[] = []
    for (let i = 0; i < slugs.length; i += SLUG_BATCH) {
      const { data, error } = await supabase
        .from('texts')
        .select('id, slug')
        .in('slug', slugs.slice(i, i + SLUG_BATCH))
      if (error) throw error
      found.push(...(data ?? []))
    }
    const missing = slugs.filter((s) => !found.some((t) => t.slug === s))
    if (missing.length) throw new Error(`No such text: ${missing.join(', ')}`)
    return found.map((t) => t.id)
  }

  const ids: string[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase.from('texts').select('id').order('id').range(from, from + PAGE - 1)
    if (error) throw error
    ids.push(...(data ?? []).map((t: { id: string }) => t.id))
    if ((data ?? []).length < PAGE) break
  }
  if (force) return ids

  // Incremental: skip texts that already have references indexed.
  const indexed = new Set<string>()
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('text_scripture_references')
      .select('text_id, osis')
      .order('text_id')
      .order('osis')
      .range(from, from + PAGE - 1)
    if (error) throw error
    for (const r of data ?? []) indexed.add(r.text_id)
    if ((data ?? []).length < PAGE) break
  }
  return ids.filter((id) => !indexed.has(id))
}

async function storedOsis(textId: string): Promise<string[]> {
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

/** Add the rows the index lacks, then drop the ones the body no longer has. */
async function sync(text: TextRow): Promise<{ added: number; removed: number }> {
  const rows = toRows(text.id, parseReferences(text.body || ''))
  const stored = new Set(await storedOsis(text.id))
  const wanted = new Set(rows.map((r) => r.osis))
  const toAdd = rows.filter((r) => !stored.has(r.osis))
  const toRemove = [...stored].filter((o) => !wanted.has(o))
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

async function main() {
  const ids = await selectIds()
  const mode = slugs ? 'named' : force ? 'all' : 'unindexed only'
  console.log(`Scripture index: checking ${ids.length} text(s) (${mode})${dryRun ? ' [dry run]' : ''}`)

  let added = 0
  let removed = 0
  let changed = 0
  for (let i = 0; i < ids.length; i += BODY_BATCH) {
    const { data, error } = await supabase.from('texts').select('id, slug, body').in('id', ids.slice(i, i + BODY_BATCH))
    if (error) throw error
    for (const text of (data ?? []) as TextRow[]) {
      const d = await sync(text)
      if (!d.added && !d.removed) continue
      changed++
      added += d.added
      removed += d.removed
      console.log(`  ${text.slug.padEnd(40)} +${d.added} -${d.removed}`)
    }
  }
  console.log(`\nDone. ${changed} text(s) ${dryRun ? 'would change' : 'changed'}: +${added} -${removed} references.`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
