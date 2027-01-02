import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { indexScripture } from './index-scripture.mjs'

test('indexes exactly the texts it is given, once each', () => {
  const calls = []
  const ok = indexScripture(['a', 'b', 'a'], { spawn: (...c) => (calls.push(c), { status: 0 }) })
  assert.equal(ok, true)
  assert.equal(calls.length, 1)
  assert.equal(calls[0][1].at(-1), '--slug=a,b')
})

test('does nothing when nothing was imported', () => {
  assert.equal(indexScripture([], { spawn: () => assert.fail('should not run') }), true)
})

test('a failure is reported with the command that repairs it', () => {
  const log = []
  assert.equal(indexScripture(['a'], { spawn: () => ({ status: 1 }), log: m => log.push(m) }), false)
  assert.match(log.join('\n'), /npx tsx scripts\/backfill-scripture-refs\.ts --slug=a/)
})

test('the import itself calls it, so no caller has to remember', () => {
  const src = fs.readFileSync(new URL('../pipeline-import.mjs', import.meta.url), 'utf8')
  assert.match(src, /indexScripture\(importedSlugs\)/)
})
