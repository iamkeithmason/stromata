/**
 * Index the Scripture references of texts a script has just written.
 *
 * The parser is TypeScript (lib/scripture) and the import runs under plain
 * `node`, so this starts scripts/backfill-scripture-refs.ts under tsx, scoped to
 * the given slugs. Meter: Supabase egress, one body read per slug.
 */
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const SCRIPT = 'scripts/backfill-scripture-refs.ts'

/**
 * @param {string[]} slugs
 * @param {{ spawn?: typeof spawnSync, log?: (msg: string) => void }} [deps]
 * @returns {boolean} true when every text was indexed (or there were none)
 */
export function indexScripture(slugs, deps = {}) {
  const spawn = deps.spawn ?? spawnSync
  const log = deps.log ?? (msg => console.error(msg))
  const unique = [...new Set(slugs)]
  if (unique.length === 0) return true

  const arg = `--slug=${unique.join(',')}`
  const run = spawn(process.execPath, ['--import', 'tsx', path.join(ROOT, SCRIPT), arg], { cwd: ROOT, stdio: 'inherit' })
  if (run.status === 0) return true

  log(`✗ The texts were imported, but their Scripture references were not indexed${run.error ? ` (${run.error.message})` : ''}.`)
  log(`  Until they are, /scripture will not find them. Run: npx tsx ${SCRIPT} ${arg}`)
  return false
}
