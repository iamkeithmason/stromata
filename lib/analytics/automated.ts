// The automated-visit rule for the app and TypeScript scripts. The rule itself lives in
// scripts/lib/automated-visits.mjs, so the digest (bare `node`) uses the same one; keep it there.
export { countReaders, looksAutomated } from '../../scripts/lib/automated-visits.mjs'
export type { EventRow } from '../../scripts/lib/automated-visits.mjs'
