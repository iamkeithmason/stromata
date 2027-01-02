import test from 'node:test'
import assert from 'node:assert/strict'
import { traditionEntries } from './traditions'
import { TRADITIONS } from '../constants'

const all = (rows: { slug: string }[]) => Object.fromEntries(rows.map(r => [r.slug, 1]))

test('every tradition in the vocabulary has a line, in the vocabulary order', () => {
  const rows = TRADITIONS.map(({ slug, name }) => ({ slug, name }))
  const entries = traditionEntries([...rows].reverse(), all(rows))
  assert.deepEqual(entries.map(e => e.slug), rows.map(r => r.slug))
  assert.ok(entries.every(e => e.line))
})

test('renaming Imperial changes its line even when the slug stays (STR-268)', () => {
  const [before] = traditionEntries([{ slug: 'imperial', name: 'Imperial' }], { imperial: 1 })
  const [after] = traditionEntries([{ slug: 'imperial', name: 'Greek East' }], { imperial: 1 })
  assert.notEqual(before.line, after.line)
  assert.match(after.line ?? '', /Constantinople/)
})

test('an empty tradition is left out; an unknown one still shows, last', () => {
  const rows = [{ slug: 'new', name: 'Brand New' }, { slug: 'empty', name: 'Patristic' }, { slug: 'methodist', name: 'Methodist' }]
  const entries = traditionEntries(rows, { new: 2, methodist: 4 })
  assert.deepEqual(entries.map(e => [e.slug, e.line === null]), [['methodist', false], ['new', true]])
})
