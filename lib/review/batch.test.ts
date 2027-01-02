/**
 * Which drafts one approval may cover, and what the write refuses.
 *   npx tsx --test lib/review/batch.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import type { SupabaseClient } from '@supabase/supabase-js'
import {
  SUMMARY_LIMIT, approvalBlockers, approveBatch, compareByCloseness, isAiTranslation, planBatch,
  type BatchRow, type BatchText,
} from './batch'

const text = (id: string, over: Partial<BatchText> = {}): BatchText => ({
  id, title: `Text ${id}`, introduction: 'An introduction.', summary: 'A summary.',
  reviewState: 'pending', wordCount: 900, translationNotes: null, warnings: [], ...over,
})
const ids = (ts: { id: string }[]) => ts.map(t => t.id)

test('the summary limit matches the one publishing enforces', () => {
  const source = fs.readFileSync(path.resolve(__dirname, '../publishing/publish-text.ts'), 'utf8')
  assert.equal(Number(source.match(/SUMMARY_MAX = (\d+)/)?.[1]), SUMMARY_LIMIT)
})

test('a text needs an introduction and a summary that fits', () => {
  assert.deepEqual(approvalBlockers({ introduction: 'x', summary: 'y' }), [])
  assert.equal(approvalBlockers({ introduction: ' ', summary: '' }).length, 2)
  assert.deepEqual(approvalBlockers({ introduction: 'x', summary: 'y'.repeat(SUMMARY_LIMIT) }), [])
  assert.equal(approvalBlockers({ introduction: 'x', summary: 'y'.repeat(SUMMARY_LIMIT + 1) }).length, 1)
})

test('covers only undecided texts that are ready', () => {
  const plan = planBatch([
    text('a'), text('held', { reviewState: 'held' }), text('done', { reviewState: 'approved' }),
    text('b', { summary: '' }), text('c'),
  ])
  assert.deepEqual(ids(plan.ready), ['a', 'c'])
  assert.deepEqual(plan.leftOut.map(g => [g.reason, ids(g.texts)]), [['No summary yet', ['b']]])
  assert.equal(plan.leftOutCount, 1)
})

test('a warning every text carries is shown once and stops nothing', () => {
  const plan = planBatch([text('a', { warnings: ['draft author'] }), text('b', { warnings: ['draft author'] })])
  assert.deepEqual(plan.shared, ['draft author'])
  assert.deepEqual(ids(plan.ready), ['a', 'b'])
})

test('a warning only some texts carry leaves those out', () => {
  const plan = planBatch([text('a', { warnings: ['no themes'] }), text('b')])
  assert.deepEqual(plan.shared, [])
  assert.deepEqual(ids(plan.ready), ['b'])
  assert.equal(plan.leftOut[0].reason, 'no themes')
})

test('AI translations and very short texts are left for their own card', () => {
  const plan = planBatch([
    text('ai', { translationNotes: 'Claude, an AI model, January 2027. Not checked by a Latin scholar.' }),
    text('short', { wordCount: 45 }), text('unknown', { wordCount: null }),
  ])
  assert.deepEqual(ids(plan.ready), ['unknown'])
  assert.equal(plan.leftOutCount, 2)
})

test('AI translations are caught however the note is worded', () => {
  for (const note of ['Translated with Claude, 2027.', 'AI-assisted translation.', 'Machine-translated.', 'Made with GPT-5.']) {
    assert.ok(isAiTranslation(note), note)
  }
  assert.ok(!isAiTranslation('James Barmby (d. 1897). Said to be the first English version.'))
  assert.ok(!isAiTranslation(null))
})

test('a text with unsaved changes is left out', () => {
  assert.deepEqual(ids(planBatch([text('a', { unsaved: true }), text('b')]).ready), ['b'])
})

test('a text left out for two reasons is counted once', () => {
  assert.equal(planBatch([text('a', { summary: '', introduction: '' }), text('b')]).leftOutCount, 1)
})

test('an empty collection plans nothing', () => {
  assert.deepEqual(planBatch([]), { ready: [], leftOut: [], leftOutCount: 0, shared: [] })
})

// ── The write, against an in-memory stand-in for the two tables ──────────────

type Row = BatchRow & { collection_id: string; published: boolean }
const row = (id: string, over: Partial<Row> = {}): Row => ({
  id, title: `Text ${id}`, note_draft: 'Note.', editorial_introduction: null, summary: null,
  summary_draft: 'Summary.', review_state: 'pending', word_count: 900, translation_notes: null,
  author: { name: 'Augustine', draft: false, death_year: 430, tradition: { slug: 'patristic', name: 'Patristic' } },
  text_themes: [{ theme: { name: 'Prayer' } }], collection_id: 'col', published: false, ...over,
})

function fakeDb(rows: Row[], verified = true, beforeWrite: () => void = () => {}) {
  const writes: Record<string, unknown>[] = []
  const client = {
    from(table: string) {
      const filters: ((r: Row) => boolean)[] = []
      let change: Record<string, unknown> | null = null
      const q = {
        select: () => q,
        update: (v: Record<string, unknown>) => { change = v; return q },
        eq: (k: keyof Row, v: unknown) => { filters.push(r => r[k] === v); return q },
        in: (k: keyof Row, vs: unknown[]) => { filters.push(r => vs.includes(r[k])); return q },
        or: (expr: string) => {
          assert.equal(expr, 'review_state.is.null,review_state.eq.pending')
          filters.push(r => r.review_state === null || r.review_state === 'pending')
          return q
        },
        maybeSingle: async () => ({
          data: table === 'collections' ? { id: 'col', provenance_verified_at: verified ? 'now' : null } : null,
          error: null,
        }),
        then: (resolve: (v: unknown) => void) => {
          if (change) beforeWrite()
          const hit = rows.filter(r => filters.every(f => f(r)))
          if (change) { writes.push(change); for (const r of hit) Object.assign(r, change) }
          resolve({ data: hit.map(r => ({ ...r })), error: null })
        },
      }
      return q
    },
  }
  return { client: client as unknown as SupabaseClient, writes }
}

test('approves the named ready drafts and nothing else, and never publishes', async () => {
  const rows = [row('a'), row('b', { review_state: null }), row('c', { review_state: 'held' }), row('d'),
    row('e', { summary_draft: null }), row('live', { published: true, review_state: null }), row('x', { collection_id: 'other' })]
  const { client, writes } = fakeDb(rows)
  const result = await approveBatch(client, 'col', ['a', 'b', 'c', 'e', 'live', 'x'], 'approve')
  assert.ok(result.ok)
  assert.deepEqual(result.changed, ['a', 'b'])
  assert.deepEqual(ids(result.skipped), ['c', 'e', 'live', 'x'])
  assert.deepEqual(rows.map(r => r.review_state), ['approved', 'approved', 'held', 'pending', 'pending', null, 'pending'])
  assert.deepEqual(writes, [{ review_state: 'approved' }])
})

test('a hold made between the read and the write wins', async () => {
  const rows = [row('a'), row('b')]
  const { client } = fakeDb(rows, true, () => { rows[1].review_state = 'held' })
  const result = await approveBatch(client, 'col', ['a', 'b'], 'approve')
  assert.ok(result.ok)
  assert.deepEqual(result.changed, ['a'])
  assert.equal(rows[1].review_state, 'held')
})

test('refuses while provenance is unverified', async () => {
  const rows = [row('a')]
  const { client, writes } = fakeDb(rows, false)
  const result = await approveBatch(client, 'col', ['a'], 'approve')
  assert.ok(!result.ok && result.status === 409)
  assert.deepEqual(writes, [])
})

test('undo puts back only the named approved drafts', async () => {
  const rows = [row('a', { review_state: 'approved' }), row('b', { review_state: 'approved' }), row('c', { review_state: 'held' })]
  const { client } = fakeDb(rows)
  const result = await approveBatch(client, 'col', ['a', 'c'], 'undo')
  assert.ok(result.ok)
  assert.deepEqual(rows.map(r => r.review_state), ['pending', 'approved', 'held'])
})

test('a 122-text collection goes through in slices', async () => {
  const rows = Array.from({ length: 122 }, (_, i) => row(`t${i}`))
  const { client, writes } = fakeDb(rows)
  const result = await approveBatch(client, 'col', ids(rows), 'approve')
  assert.ok(result.ok && result.changed.length === 122 && result.skipped.length === 0)
  assert.equal(writes.length, 2)
})

test('the queue puts the closest to done first, and what cannot move yet after it', () => {
  const g = (title: string, approved: number, pending: number, waiting = 0, standalone = false) =>
    ({ title, approved, pending, waiting, standalone })
  const sorted = [
    g('Standalone', 0, 1, 0, true), g('No summaries', 0, 3, 3), g('Big', 0, 43, 5), g('All held', 0, 0),
    g('Small', 1, 4, 1), g('To publish', 9, 0),
  ].sort(compareByCloseness)
  assert.deepEqual(sorted.map(s => s.title), ['To publish', 'Small', 'Big', 'No summaries', 'All held', 'Standalone'])
})
