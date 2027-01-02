import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

import { planSync, syncScriptureIndex } from './sync-index'

test('an edit adds the new citations and drops the ones it took out', () => {
  const plan = planSync('t1', 'See John 3:16, John 3:16 again, and Matthew 5:3.', ['John.3.16', 'Rom.8.28'])
  assert.deepEqual(plan.toAdd.map((r) => r.osis), ['Matt.5.3'])
  assert.equal(plan.toAdd[0].text_id, 't1')
  assert.deepEqual(plan.toRemove, ['Rom.8.28'])
})

test('a body that now cites nothing loses all its rows', () => {
  assert.deepEqual(planSync('t1', 'No citations here.', ['John.3.16']), { toAdd: [], toRemove: ['John.3.16'] })
})

/** Just enough of the client to record the writes. */
function fakeClient(stored: string[]) {
  const calls: string[] = []
  const client = {
    from: () => ({
      select: () => ({
        eq: () => ({ order: () => ({ range: async () => ({ data: stored.map((osis) => ({ osis })), error: null }) }) }),
      }),
      upsert: async (rows: { osis: string }[]) => {
        calls.push(`add ${rows.map((r) => r.osis)}`)
        return { error: null }
      },
      delete: () => ({
        eq: () => ({
          in: async (_column: string, osis: string[]) => {
            calls.push(`remove ${osis}`)
            return { error: null }
          },
        }),
      }),
    }),
  }
  return { calls, client: client as unknown as Parameters<typeof syncScriptureIndex>[0] }
}

test('rows are added before any are removed, and a dry run writes nothing', async () => {
  const text = { id: 't1', body: 'See Matthew 5:3.' }
  const live = fakeClient(['Rom.8.28'])
  assert.deepEqual(await syncScriptureIndex(live.client, text), { added: 1, removed: 1 })
  assert.deepEqual(live.calls, ['add Matt.5.3', 'remove Rom.8.28'])

  const dry = fakeClient(['Rom.8.28'])
  assert.deepEqual(await syncScriptureIndex(dry.client, text, { dryRun: true }), { added: 1, removed: 1 })
  assert.deepEqual(dry.calls, [])
})

/**
 * Editing a body without re-indexing it is silent: the text just stops matching
 * its lookups. So every admin route that writes `texts.body` must schedule it.
 */
test('every admin route that writes a body re-indexes it', () => {
  const root = path.resolve(__dirname, '..', '..', 'app', 'api')
  const writers = fs
    .readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('route.ts'))
    .map((f) => ({ f, src: fs.readFileSync(path.join(root, f), 'utf8') }))
    .filter(({ src }) =>
      [...src.matchAll(/\.from\('texts'\)\s*\.(?:update|insert|upsert)\(([\s\S]*?)\)\s*(?:\.|\n)/g)].some((m) => /\bbody\b\s*[:,]/.test(m[1]))
    )
  assert.deepEqual(writers.map((w) => w.f).sort(), [
    'admin/review/paragraphs/[id]/route.ts',
    'admin/texts/[id]/route.ts',
    'admin/texts/route.ts',
  ])
  for (const { f, src } of writers) assert.match(src, /^\s*(if \(.*\) )?scheduleScriptureIndex\(/m, `${f} writes a body but never re-indexes it`)
})
