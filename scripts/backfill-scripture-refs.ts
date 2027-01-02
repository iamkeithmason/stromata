/**
 * backfill-scripture-refs.ts — Populate text_scripture_references from bodies.
 *
 * Parses a text's Markdown body with lib/scripture and writes one row per
 * distinct scripture reference (deduplicated by OSIS within the text) into the
 * text_scripture_references table. pipeline-import.mjs runs it over the texts it
 * has just imported, and an admin save indexes the text it changed
 * (lib/scripture/schedule-index.ts). Run it by hand after a script edits a
 * body, or to index texts that were missed.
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

import { syncScriptureIndex } from '../lib/scripture/sync-index'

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
      const d = await syncScriptureIndex(supabase, text, { dryRun })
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
