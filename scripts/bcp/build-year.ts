/**
 * Build a year of Prayer Book picks: one library text for each day, with the
 * rule that chose it and a one-line reason, written to a JSON file that is
 * read (and, where it needs to be, edited) before it ships.
 *
 *   npx tsx scripts/bcp/build-year.ts                          # from 18 Jan 2027, 365 days
 *   npx tsx scripts/bcp/build-year.ts --start=2028-01-18 --days=366
 *   npx tsx scripts/bcp/build-year.ts --input=texts.json       # no database: rows saved earlier
 *   npx tsx scripts/bcp/build-year.ts --dry                    # report coverage, write nothing
 *
 * The ladder lives in lib/liturgical/bcp1662/picks.ts; this script only fetches
 * the corpus and writes lib/liturgical/bcp1662/picks-<year>.json. Hand picks
 * go in lib/liturgical/bcp1662/hand-picks.json ('YYYY-MM-DD' → slug) and are
 * kept on every rebuild.
 *
 * Needs in .env.local: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * (the anon key sees only published texts, which is all a pick may be).
 *
 * METERS for one run (measured 4 Dec 2026, ~680 published texts):
 *   Supabase egress — metadata only, never `body`: slug, title, word_count,
 *     the author's name and feast day, and each text's Scripture references
 *     by book and chapter. About 1 MB, 0.02% of the 5 GB cycle.
 *   CPU — local, under a second.
 */
import dotenv from 'dotenv'
import path from 'node:path'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { buildYear, type CorpusText, type Pick } from '../../lib/liturgical/bcp1662/picks'
import { SEASON_PICKS } from '../../lib/liturgical/season-pick'
import type { Season } from '../../lib/liturgical/year'

dotenv.config({ path: path.join(__dirname, '..', '..', '.env.local'), override: true })

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const dry = process.argv.includes('--dry')
const start = new Date(`${arg('start') ?? '2027-01-18'}T00:00:00Z`)
const days = Number(arg('days') ?? 365)
const input = arg('input')
const DIR = path.join(__dirname, '..', '..', 'lib', 'liturgical', 'bcp1662')

type Row = { slug: string; title: string; author: string; feast_day: string | null; word_count: number | null; chs: string | null }

async function fetchCorpus(): Promise<Row[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local, or pass --input=')
  const db = createClient(url, key)
  const page = async <T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) => {
    const out: T[] = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await q(from, from + 999)
      if (error) throw error
      out.push(...(data ?? []))
      if (!data || data.length < 1000) return out
    }
  }
  type T = { id: string; slug: string; title: string; word_count: number | null; authors: { name: string; feast_day: string | null } | null }
  const texts = await page<T>((a, b) =>
    db.from('texts').select('id, slug, title, word_count, authors(name, feast_day)').eq('published', true).order('id').range(a, b) as never)
  const refs = await page<{ text_id: string; book: string; chapter: number }>((a, b) =>
    db.from('text_scripture_references').select('text_id, book, chapter').order('text_id').order('osis').range(a, b) as never)
  const byText = new Map<string, Map<string, number>>()
  for (const r of refs) {
    const m = byText.get(r.text_id) ?? new Map<string, number>()
    const k = `${r.book}.${r.chapter}`
    m.set(k, (m.get(k) ?? 0) + 1)
    byText.set(r.text_id, m)
  }
  return texts.map((t) => ({
    slug: t.slug, title: t.title, word_count: t.word_count,
    author: t.authors?.name ?? '', feast_day: t.authors?.feast_day ?? null,
    chs: byText.has(t.id) ? [...byText.get(t.id)!].map(([k, n]) => `${k}x${n}`).join(' ') : null,
  }))
}

/** Rows (from the database or a saved file) as the picker's corpus. */
export function toCorpus(rows: Row[]): CorpusText[] {
  return rows.map((r) => ({
    slug: r.slug, title: r.title, author: r.author, feastDay: r.feast_day, wordCount: r.word_count,
    chapters: Object.fromEntries((r.chs ?? '').split(' ').filter(Boolean).map((s) => {
      const [k, n] = s.split('x')
      return [k, Number(n)]
    })),
  }))
}

async function main() {
  const rows: Row[] = input ? JSON.parse(readFileSync(input, 'utf8')) : await fetchCorpus()
  const seasonPicks = Object.fromEntries(Object.entries(SEASON_PICKS)
    .map(([season, p]) => [season, p?.href.split('/').filter(Boolean).pop() ?? null])) as Record<Season, string | null>
  const handFile = path.join(DIR, 'hand-picks.json')
  const handPicks = existsSync(handFile) ? JSON.parse(readFileSync(handFile, 'utf8')) as Record<string, string> : {}

  const picks: Pick[] = buildYear({ start, days, corpus: toCorpus(rows), handPicks, seasonPicks })

  const by: Record<string, number> = {}
  for (const p of picks) by[p.rule] = (by[p.rule] ?? 0) + 1
  console.log(`${rows.length} texts; ${picks.length} of ${days} days picked; ${new Set(picks.map((p) => p.slug)).size} distinct texts`)
  console.log('by rule:', by)
  if (picks.length < days) console.log('days with no pick:', days - picks.length)

  if (dry) return
  const file = path.join(DIR, `picks-${start.getUTCFullYear()}.json`)
  const body = picks.map((p) => '  ' + JSON.stringify(p)).join(',\n')
  writeFileSync(file, `{\n"_built": ${JSON.stringify({ start: start.toISOString().slice(0, 10), days, texts: rows.length, by })},\n"picks": [\n${body}\n]}\n`)
  console.log('wrote', path.relative(process.cwd(), file))
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1) })
