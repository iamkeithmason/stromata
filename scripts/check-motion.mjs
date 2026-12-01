#!/usr/bin/env node
/**
 * check-motion — fails CI on new motion or hover drift (design guardrails,
 * 1 Dec 2026). The rules live in scripts/lib/motion-check.mjs; the tokens in
 * app/globals.css under "Motion, named by purpose".
 *
 * Scans app/**\/*.css, app/**\/*.{ts,tsx} and tailwind.config.ts. Exit 0 when
 * clean, 1 on any finding, 2 if it could not run.
 *
 * LEGACY is a ratchet, like .eslintrc.cjs's legacyRawColour: files that still
 * hold pre-rule motion, each with a reason. It may only shrink. It is empty
 * on the day the check landed; keep it that way by naming a token instead.
 *
 * This is the source half of the guardrail. It covers hover and focus states,
 * which a rendered check cannot see. The rendered check (every computed
 * transition is a token, at 390 and 1440) needs a browser and the database,
 * so it runs locally, not in this secret-free CI job.
 */
import { globSync, readFileSync } from 'node:fs'
import { checkCss, checkTsx, checkTailwindConfig } from './lib/motion-check.mjs'

const LEGACY = new Map([
  // ['app/path/file.tsx', 'reason'],
])

let findings = []
try {
  for (const file of globSync('app/**/*.css')) findings.push(...checkCss(readFileSync(file, 'utf8'), file))
  for (const file of globSync('app/**/*.{ts,tsx}')) findings.push(...checkTsx(readFileSync(file, 'utf8'), file))
  findings.push(...checkTailwindConfig(readFileSync('tailwind.config.ts', 'utf8'), 'tailwind.config.ts'))
} catch (err) {
  console.error(`check-motion could not run: ${err.message}`)
  process.exit(2)
}

const stale = [...LEGACY.keys()].filter(f => !findings.some(x => x.file === f))
findings = findings.filter(f => !LEGACY.has(f.file))

for (const f of findings) console.log(`${f.file}:${f.line}  ${f.rule}  ${f.text}`)
for (const f of stale) console.log(`${f}  legacy-entry-unused  remove it from LEGACY in scripts/check-motion.mjs`)

if (findings.length || stale.length) {
  console.log(`\n${findings.length} motion/hover finding(s). Use a token from app/globals.css ("Motion, named by purpose"), and put :hover inside @media (hover: hover) and (pointer: fine).`)
  process.exit(1)
}
console.log('Motion and hover: every value is a token and every hover is guarded.')
