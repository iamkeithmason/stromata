/**
 * build-rv-data.ts: one-time generator for the bundled Revised Version text.
 *
 * Source: eBible.org's "Revised Version with Apocrypha" USFM (the 1881/1885 RV
 * with the 1895 Apocrypha), public domain:
 *   https://ebible.org/Scriptures/eng-rv_usfm.zip  (details: https://ebible.org/eng-rv/)
 *
 * Writes lib/scripture/data/rv.json, keyed by the same OSIS ids the reference
 * parser emits (e.g. "Matt.3.15", "Sir.38.1"), with the layout the reader needs:
 *
 *   verses  { "Matt.3.15": "And Jesus answering said…" }  poetry lines joined with "\n"
 *   paras   ["Matt.3.1", …]   verses that open a paragraph or stanza
 *   poetry  ["Ps.1.1", …]     verses set as verse lines rather than prose
 *   titles  { "Ps.3": "A Psalm of David…" }  psalm superscriptions (unnumbered)
 *
 * Supplied words (\add) and Strong's tags are flattened to plain text; the
 * translators' margin notes (\f) are dropped. The output is committed; re-run
 * only to regenerate it:
 *
 *   npx tsx scripts/build-rv-data.ts
 *
 * Server-only data: see lib/scripture/chapters.ts. Shared by the scripture
 * chapter reader and the church calendar's lessons reader (Keith, 10 Dec 2026).
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { parseUsfmBook, splitLetterOfJeremiah, USFM_TO_OSIS, type RvData } from '../lib/scripture/usfm'

const ZIP = 'https://ebible.org/Scriptures/eng-rv_usfm.zip'

const tmp = mkdtempSync(path.join(os.tmpdir(), 'rv-'))
execFileSync('curl', ['-sSL', '--max-time', '120', '-o', path.join(tmp, 'rv.zip'), ZIP])
execFileSync('unzip', ['-q', '-o', path.join(tmp, 'rv.zip'), '-d', path.join(tmp, 'usfm')])

const out: RvData = { verses: {}, paras: [], poetry: [], titles: {} }
const files = readdirSync(path.join(tmp, 'usfm')).filter(f => f.endsWith('.usfm')).sort()
const counts: Record<string, number> = {}
for (const file of files) {
  const src = readFileSync(path.join(tmp, 'usfm', file), 'utf8')
  const code = src.match(/^\\id\s+(\w+)/m)?.[1]
  if (!code) throw new Error(`No \\id line in ${file}`)
  const osis = USFM_TO_OSIS[code]
  if (!osis) {
    console.warn(`skipping ${code} (${file}): no OSIS id mapped`)
    continue
  }
  const book = osis === 'Bar' ? splitLetterOfJeremiah(parseUsfmBook(src, osis)) : parseUsfmBook(src, osis)
  Object.assign(out.verses, book.verses)
  out.paras.push(...book.paras)
  out.poetry.push(...book.poetry)
  Object.assign(out.titles, book.titles)
  counts[osis] = Object.keys(book.verses).length
}

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const target = path.join(__dirname, '..', 'lib', 'scripture', 'data', 'rv.json')
writeFileSync(target, JSON.stringify(out))
console.log(`${Object.keys(out.verses).length} verses in ${Object.keys(counts).length} books → ${target}`)
