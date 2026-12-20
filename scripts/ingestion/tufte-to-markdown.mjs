#!/usr/bin/env node
/**
 * tufte-to-markdown.mjs — stage a Tufte-CSS translation page (Andrew S. Jacobs's, at
 * andrewjacobs.org/translations/) as one markdown file per book, with his sidenotes as
 * translator's notes. The conversion is `scripts/lib/tufte-html.mjs`; the metadata per work is
 * `tufte-config.mjs`.
 *
 *   node scripts/ingestion/tufte-to-markdown.mjs <config-key> [--html=<saved page>] [--dry]
 *
 * Writes scripts/ingestion/output/<config-key>/<book slug>.md. No database access.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import config from './tufte-config.mjs'
import { tufteToBooks } from '../lib/tufte-html.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const key = args.find(a => !a.startsWith('--'))
const flag = (n) => args.find(a => a.startsWith(`--${n}`))?.split('=')[1] ?? (args.includes(`--${n}`) ? true : undefined)
const entry = config[key]
if (!entry) {
  console.error(`Unknown key "${key}". Known: ${Object.keys(config).join(', ')}`)
  process.exit(1)
}

const html = flag('html') ? fs.readFileSync(flag('html'), 'utf8') : await (await fetch(entry.url)).text()
const books = tufteToBooks(html, { base: entry.url, ...(entry.parse || {}) })
if (books.length !== entry.books.length) {
  console.error(`Found ${books.length} divisions on the page, config lists ${entry.books.length}: ${books.map(b => b.heading).join(' | ')}`)
  process.exit(1)
}

const q = (s) => JSON.stringify(s)
const outDir = path.join(__dirname, 'output', key)
if (!flag('dry')) fs.mkdirSync(outDir, { recursive: true })
books.forEach((book, i) => {
  const meta = entry.books[i]
  const front = [
    '---',
    `title: ${q(meta.title)}`,
    `slug: ${q(meta.slug)}`,
    `author: ${q(entry.author)}`,
    `genre: ${q(entry.genre)}`,
    `themes: [${entry.themes.join(', ')}]`,
    `collection: ${q(key)}`,
    `collection_order: ${i + 1}`,
    `source_url: ${q(entry.url)}`,
    `source_attribution: ${q(entry.sourceAttribution)}`,
    `provenance_notes: ${q(entry.provenanceNotes)}`,
    `translation_notes: ${q(entry.translationNotes)}`,
    `license: ${q(entry.license)}`,
    'ocr_quality: "high"',
    'published: false',
    `note_draft: ${q(meta.note_draft)}`,
    '---',
    '',
  ].join('\n')
  const notes = (book.body.match(/^\[\^\d+\]:/gm) || []).length
  const words = book.body.split(/\s+/).filter(Boolean).length
  console.log(`${book.heading} → ${meta.slug}: ${words} words, ${notes} notes`)
  if (!flag('dry')) fs.writeFileSync(path.join(outDir, `${meta.slug}.md`), front + book.body)
})
