#!/usr/bin/env node
/**
 * check-em-dashes — fails CI when an em dash appears in the site's own copy
 * (Keith, 7 Dec 2026; see "House style: no em dashes" in CLAUDE.md). The
 * judgement lives in scripts/lib/em-dash-check.mjs.
 *
 * Scans app/ and lib/ .ts/.tsx (tests excluded), plus the AI prompts that
 * write editorial copy, since a dash in a prompt invites one in the output.
 * Exit 0 when clean, 1 on any finding, 2 if it could not run.
 */
import { globSync, readFileSync } from 'node:fs'
import { findEmDashes } from './lib/em-dash-check.mjs'

const PATTERNS = ['app/**/*.{ts,tsx}', 'lib/**/*.{ts,tsx}']
const PROMPTS = ['scripts/lib/note-prompt.mjs', 'scripts/lib/summary-prompt.mjs', 'scripts/lib/introductions.mjs', 'scripts/lib/author-bios.mjs']

let findings = []
try {
  const files = PATTERNS.flatMap(p => globSync(p)).filter(f => !/\.test\.tsx?$/.test(f))
  for (const file of files) findings.push(...findEmDashes(readFileSync(file, 'utf8'), file))
  for (const file of PROMPTS) findings.push(...findEmDashes(readFileSync(file, 'utf8'), file))
} catch (err) {
  console.error(`check-em-dashes could not run: ${err.message}`)
  process.exit(2)
}

for (const f of findings) console.log(`${f.file}:${f.line}  ${f.text}`)
if (findings.length) {
  console.log(`\n${findings.length} em dash(es) in site copy. Use a comma, colon, brackets or an ellipsis; where a dash is unavoidable, an en dash (–). A string that must keep one gets an "em-dash-ok" comment with its reason.`)
  process.exit(1)
}
console.log('Em dashes: none in the site\'s own copy.')
