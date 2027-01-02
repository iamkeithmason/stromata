/**
 * build-portrait-cards.mjs: make the small grid copy of every author portrait
 *
 * The admin forms build an author's card on save. This is the one-off backfill,
 * and the repair after a script changes image_url or the framing. It builds only
 * the cards that are missing or out of step, so it is safe to run again.
 *
 * Meter: Supabase egress, one download of each portrait it builds from (about
 * 10 MB for all 86 on 2 Jan 2027, 0.2% of the monthly allowance). Dry run reads
 * only the authors table.
 *
 * Needs migration 053 and the service-role key (.env.local or the environment).
 *
 *   node scripts/build-portrait-cards.mjs                 # preview
 *   node scripts/build-portrait-cards.mjs --write         # build, store, refresh the pages
 *   node scripts/build-portrait-cards.mjs --slug=<slug>   # one author
 */

import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import path from 'path'
import { createClient } from '@supabase/supabase-js'
import { cardIsCurrent, cardObjectName } from './lib/portrait-card.mjs'
import { CARD_COLUMNS, syncPortraitCard } from './lib/portrait-card-store.mjs'
import { revalidateSite } from './lib/revalidate.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '.env.local') })

const args = process.argv.slice(2)
const write = args.includes('--write')
const slug = args.find((a) => a.startsWith('--slug='))?.split('=')[1]

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

async function main() {
  let query = supabase.from('authors').select(CARD_COLUMNS).not('image_url', 'is', null).order('slug')
  if (slug) query = query.eq('slug', slug)
  const { data: authors, error } = await query
  if (error) throw new Error(`Failed to load authors: ${error.message}`)

  const due = authors.filter((a) => cardObjectName(a) && !cardIsCurrent(a))
  console.log(`${write ? 'WRITE' : 'DRY RUN (pass --write to apply)'}: ${due.length} of ${authors.length} portrait(s) need a card.\n`)

  let built = 0
  let bytes = 0
  let failed = 0
  for (const a of due) {
    if (!write) {
      console.log(`  ${a.slug}`)
      continue
    }
    try {
      const result = await syncPortraitCard(supabase, a)
      built++
      bytes += result.bytes
      console.log(`  ✓ ${a.slug}: ${Math.round(result.bytes / 1024)} KB`)
    } catch (err) {
      failed++
      console.warn(`  ! ${a.slug}: ${err.message}`)
    }
  }
  if (!write) return
  console.log(`\n${built} card(s) built, ${Math.round(bytes / 1024)} KB in all; ${failed} failed.`)
  if (built > 0) await revalidateSite({ paths: ['/authors'] })
  if (failed > 0) process.exitCode = 1
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
