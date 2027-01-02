#!/usr/bin/env node
/**
 * backfill-translator-notes — put the NPNF/ANF translators' notes back into published texts.
 * Dry-run by default: reports, per text, how many of the volume's notes it could place exactly.
 *
 *   node scripts/backfill-translator-notes.mjs --collection=on-the-priesthood   # dry run, one work
 *   node scripts/backfill-translator-notes.mjs                                  # dry run, all NPNF/ANF texts
 *   node scripts/backfill-translator-notes.mjs --slug=on-the-priesthood-book-i --write --backup=<dir>
 *   node scripts/backfill-translator-notes.mjs --json=<file>                    # write the report as JSON
 *   node scripts/backfill-translator-notes.mjs --collection=… --out=<dir>       # save each proposed body as <slug>.md
 *
 * Card: Import translators' notes into published NPNF/ANF texts. The method and its guarantees are in
 * scripts/lib/translator-notes.mjs: notes come from CCEL's plain-text export of the volume the text's
 * `source_attribution` cites; each marker is placed by the words around it or not at all; the body
 * is byte-identical outside the inserted `[^n]` and the definitions block.
 *
 * Notes that are only a Scripture reference are left out (Keith, 21 Nov 2026): New Advent already
 * prints the reference inline, and on a phone each would be a tap with nothing new behind it. They
 * are counted in the report, and an unplaced one does not hold a text back.
 *
 * The exception is a text whose page prints almost none of those references (printsReferences; 38 texts on
 * 2 Jan 2027, among them Against Heresies and Contra Celsum): it gets them as notes (Keith, 2 Jan 2027).
 *
 * --leave-out imports what can be read and leaves out each unplaced or garbled note, instead of refusing the
 * text. --write also needs --backup=<dir>, where each original body is saved before it is changed.
 *
 * Where a checked print edition exists, its notes are used instead of CCEL's wording:
 * print/<collection-slug>/notes.json lists each text's notes in reading order, keeping the Greek that
 * CCEL's plain-text export transliterates; they are paired with CCEL's markers by position, and only
 * when every note without Greek reads the same in both (alignEditionNotes).
 *
 * A collection's corrections are applied to its notes when print/<collection-slug>/corrections.json
 * exists (the print edition's checked fixes: `fixes` and `xrefs`, each [from, to, …]). A fix that
 * matches no note is reported, so a stale file shows up.
 *
 * --write is refused for any text with an unplaced marker, a garbled definition, existing footnotes,
 * or a body that changes outside the notes (--leave-out relaxes the first two). It needs SUPABASE_SERVICE_ROLE_KEY and calls
 * revalidateSite() for the slugs it changed. **Run it only with Keith's approval** (the card's last
 * step): it edits published bodies.
 *
 * METERS: Supabase egress for the bodies read. Measured 2 Jan 2027: On the Priesthood (6 texts) is 250 KB, 109 KB
 * compressed on the wire; all 433 texts are ~26 MB, so ~11 MB on the wire, about 0.2% of the 5 GB cycle shared
 * with Paideia. A dry run costs the same as a write. CCEL: one download per volume (~3 MB each, ~35 volumes),
 * cached under data/ccel/ (gitignored) so a rerun downloads nothing.
 */
import dotenv from 'dotenv'
import path from 'node:path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import {
  alignEditionNotes, applyNotes, ccelUrl, isScriptureOnly, locateSpan, looksGarbled, placeMarkers, printsReferences, readDefinitions,
  readMarkers, stripNotes, volumeFor,
} from './lib/translator-notes.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: path.join(ROOT, '.env.local'), override: false, quiet: true })

const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true] }))
const write = args.write === true
if (write && typeof args.backup !== 'string') {
  console.error('--write needs --backup=<dir>: each original body is saved there first')
  process.exit(1)
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = write ? process.env.SUPABASE_SERVICE_ROLE_KEY : (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
if (!url || !key) {
  console.error(`Missing NEXT_PUBLIC_SUPABASE_URL or ${write ? 'SUPABASE_SERVICE_ROLE_KEY' : 'a Supabase key'}`)
  process.exit(1)
}
const supabase = createClient(url, key)
const CACHE = path.join(ROOT, 'data', 'ccel')
const PAGE = 40
/** Texts whose attribution names the series but no volume (Justin is ANF, Vol. I). locateSpan still has to find them there. */
const VOLUME_OF = { 'first-apology-martyr': 'anf01', 'second-apology-martyr': 'anf01', 'on-the-resurrection-martyr': 'anf01' }

/** The print edition's checked fixes for one collection's notes, or null when it has none. */
function correctionsFor(collection) {
  if (!collection) return null
  const file = path.join(ROOT, 'print', collection, 'corrections.json')
  if (!existsSync(file)) return null
  const c = JSON.parse(readFileSync(file, 'utf8'))
  // NFC on both sides: the same Greek can be stored precomposed or as letter + combining accent.
  return [...(c.fixes ?? []), ...(c.xrefs ?? [])].map(([from, to]) => ({ from: from.normalize('NFC'), to: to.normalize('NFC'), used: 0 }))
}
const correctionSets = new Map()

/** A checked edition's notes for one collection (print/<collection>/notes.json), keyed by text slug. */
function editionNotesFor(collection) {
  if (!collection) return null
  const file = path.join(ROOT, 'print', collection, 'notes.json')
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}
const editionSets = new Map()

async function volumeText(vol) {
  mkdirSync(CACHE, { recursive: true })
  const file = path.join(CACHE, `${vol}.txt`)
  if (existsSync(file)) return readFileSync(file, 'utf8')
  const res = await fetch(ccelUrl(vol))
  if (!res.ok) throw new Error(`CCEL ${vol}: HTTP ${res.status}`)
  const text = await res.text()
  writeFileSync(file, text)
  return text
}

async function texts() {
  let q = supabase.from('texts')
    .select('id, slug, body, updated_at, source_attribution, collection:collections(slug)')
    .eq('published', true)
    .or('source_attribution.ilike.%NPNF%,source_attribution.ilike.%ANF%,source_attribution.ilike.%Nicene%')
    .order('slug')
  if (args.slug) q = q.eq('slug', args.slug)
  // Filter on the server: a one-work run must not read every NPNF/ANF body (~25 MB) to keep six.
  if (args.collection) {
    const { data: c, error: ce } = await supabase.from('collections').select('id').eq('slug', args.collection).maybeSingle()
    if (ce) throw ce
    if (!c) return []
    q = q.eq('collection_id', c.id)
  }
  // In pages: reading every body in one query passes the anon role's statement timeout (found 2 Jan 2027).
  const out = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await q.range(from, from + PAGE - 1)
    if (error) throw error
    out.push(...(data ?? []))
    if ((data ?? []).length < PAGE) return out
  }
}

const rows = []
for (const t of await texts()) {
  const row = { slug: t.slug, collection: t.collection?.slug ?? null, volume: volumeFor(t.source_attribution) ?? VOLUME_OF[t.slug] ?? null }
  rows.push(row)
  if (!row.volume) { row.status = 'no-volume'; continue }
  if (/\[\^\d+\]/.test(t.body)) { row.status = 'has-footnotes'; continue }
  let vol
  try { vol = await volumeText(row.volume) } catch (e) { row.status = 'no-ccel'; row.detail = e.message; continue }
  const span = locateSpan(vol, t.body)
  if (!span) { row.status = 'not-located'; continue }
  const { placed: found, unmatched: missed, total } = placeMarkers(span, t.body)
  let defs = readDefinitions(vol)
  const key = row.collection ?? ''
  if (!editionSets.has(key)) editionSets.set(key, editionNotesFor(row.collection))
  const edition = editionSets.get(key)?.[t.slug]
  if (edition) {
    const aligned = alignEditionNotes(readMarkers(span).markers.map(m => m.n), defs, edition)
    if (!aligned.ok) { row.status = 'edition-mismatch'; row.detail = aligned.reason; continue }
    defs = aligned.definitions
    row.source = 'edition'
    if (aligned.longerInCcel.length) row.detail = `CCEL's fuller wording kept for [${aligned.longerInCcel.join(',')}] (the edition's is cut short)`
  }
  if (!correctionSets.has(key)) correctionSets.set(key, correctionsFor(row.collection))
  const fixes = correctionSets.get(key)
  if (fixes) {
    for (const [n, def] of defs) {
      let d = def.normalize('NFC')
      for (const f of fixes) if (d.includes(f.from)) { d = d.split(f.from).join(f.to); f.used++ }
      defs.set(n, d)
    }
  }
  row.keepsScripture = !printsReferences(t.body, found, defs)
  const scriptureOnly = n => !row.keepsScripture && defs.has(n) && isScriptureOnly(defs.get(n))
  // A number CCEL prints with nothing after it has no note to import.
  const empty = n => defs.get(n) === ''
  const skip = n => scriptureOnly(n) || empty(n)
  let placed = found.filter(p => !skip(p.n))
  const unmatched = missed.filter(u => !skip(u.n))
  row.markers = total
  row.placed = placed.length
  row.unmatched = unmatched
  row.missingDefs = placed.filter(p => !defs.has(p.n)).map(p => p.n)
  row.scriptureOnly = [...found, ...missed].filter(p => scriptureOnly(p.n)).length
  row.empty = [...found, ...missed].filter(p => empty(p.n)).length
  row.garbled = placed.filter(p => defs.has(p.n) && looksGarbled(defs.get(p.n))).map(p => p.n)
  if (args['leave-out']) {
    placed = placed.filter(p => defs.has(p.n) && !row.garbled.includes(p.n))
    row.importing = placed.length
  }
  const complete = !unmatched.length && !row.missingDefs.length && !row.garbled.length
  row.status = total === 0 ? 'no-notes' : complete || args['leave-out'] || !(unmatched.length || row.missingDefs.length) ? 'matched' : 'partial'
  if (row.status === 'matched' && placed.length === 0) row.status = 'no-notes'
  if (row.status === 'matched') {
    const out = applyNotes(t.body, placed, defs)
    row.identical = stripNotes(out.body).trimEnd() === t.body.trimEnd()
    if (!row.identical) row.status = 'changed-text'
    // --out=<dir>: save the body --write would store, for review or a local render. Reads only.
    if (args.out && row.status === 'matched') {
      mkdirSync(args.out, { recursive: true })
      writeFileSync(path.join(args.out, `${t.slug}.md`), out.body)
    }
    if (write && row.status === 'matched' && (args['leave-out'] || !row.garbled.length)) {
      mkdirSync(args.backup, { recursive: true })
      writeFileSync(path.join(args.backup, `${t.slug}.md`), t.body)
      // Only if nobody has saved the text since it was read.
      const { data: saved, error } = await supabase.from('texts').update({ body: out.body })
        .eq('id', t.id).eq('published', true).eq('updated_at', t.updated_at).select('id')
      row.written = !error && saved.length === 1
      if (!row.written) row.detail = error?.message ?? 'changed since it was read; run it again'
    }
  }
}

const by = s => rows.filter(r => r.status === s).length
console.log(`${write ? 'WRITE' : 'DRY RUN'}: ${rows.length} NPNF/ANF text(s)\n`)
for (const r of rows) {
  const n = r.markers !== undefined ? ` ${r.placed}/${r.markers}` : ''
  const extra = r.unmatched?.length ? `  unplaced: ${r.unmatched.slice(0, 3).map(u => `[${u.n}] "…${u.context}"`).join('; ')}${r.unmatched.length > 3 ? ' …' : ''}` : ''
  const flags = [r.garbled?.length ? `garbled [${r.garbled.join(',')}]` : '', r.written ? 'WRITTEN' : ''].filter(Boolean).join(' ')
  const from = r.source === 'edition' ? ' (notes from print/)' : ''
  console.log(`  ${r.status.padEnd(13)} ${(r.volume ?? '-').padEnd(8)} ${r.slug}${n}${from}${flags ? ` ${flags}` : ''}${extra}${r.detail ? `  ${r.detail}` : ''}`)
}
const markers = rows.reduce((s, r) => s + (r.markers ?? 0), 0)
const placed = rows.reduce((s, r) => s + (r.placed ?? 0), 0)
console.log(`\nmatched ${by('matched')} · partial ${by('partial')} · no notes ${by('no-notes')} · not located ${by('not-located')} · no volume ${by('no-volume')} · no CCEL ${by('no-ccel')} · changed text ${by('changed-text')} · edition mismatch ${by('edition-mismatch')}`)
const scripture = rows.reduce((s, r) => s + (r.scriptureOnly ?? 0) + (r.empty ?? 0), 0)
console.log(`notes placed ${placed} of ${markers - scripture} to import${markers - scripture ? ` (${(100 * placed / (markers - scripture)).toFixed(1)}%)` : ''}; ${scripture} left out as only a Scripture reference (New Advent already prints these inline)`)
for (const [collection, fixes] of correctionSets) {
  if (!fixes) continue
  const unused = fixes.filter(f => !f.used)
  console.log(`corrections for ${collection}: ${fixes.length - unused.length} of ${fixes.length} applied${unused.length ? `; unused: ${unused.map(f => JSON.stringify(f.from)).join(', ')}` : ''}`)
}
if (args.json) writeFileSync(args.json, JSON.stringify(rows, null, 2))

if (write) {
  const changed = rows.filter(r => r.written).map(r => r.slug)
  if (changed.length) {
    const { revalidateSite } = await import('./lib/revalidate.mjs')
    await revalidateSite({ texts: changed })
  }
}
