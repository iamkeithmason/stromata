/**
 *   npx tsx --test lib/read-next-library.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { SupabaseClient } from '@supabase/supabase-js'
import { pickReadNext, type ReadNextPick } from './read-next'
import { fetchReadNextLibrary, readNextPools, withCardDetails, type LibraryText } from './read-next-library'

const t = (n: number, over: Partial<LibraryText> = {}): LibraryText => ({
  id: `id-${String(n).padStart(5, '0')}`, title: `Text ${n}`, slug: `text-${n}`, word_count: 3000,
  collection_id: null, authorId: `author-${n}`, authorName: null, genreId: 'treatise', themeSlugs: ['prayer'], ...over,
})
const self = { id: 'self', authorId: 'me', genreId: 'treatise', themeSlugs: ['prayer', 'humility'] }

/** A stand-in for the query builder: every call chains, awaiting gives `answer(from)`. */
function client(answer: (from: number) => { data: unknown[] | null; error: unknown }) {
  let from = 0
  const q: Record<string, unknown> = {}
  for (const m of ['from', 'select', 'eq', 'order', 'in']) q[m] = () => q
  q.range = (a: number) => { from = a; return q }
  q.then = (ok: (v: unknown) => unknown) => Promise.resolve(answer(from)).then(ok)
  return q as unknown as SupabaseClient
}

test('the best match wins wherever it sits in a large library', () => {
  const library = Array.from({ length: 900 }, (_, i) => t(i))
  library.push(t(9999, { title: 'Zeal', themeSlugs: ['prayer', 'humility'] }))
  const pools = readNextPools(library, self)
  assert.equal(pools.sameTheme.length, 901)
  assert.equal(pools.sameGenre.length, 901)
  const picks = pickReadNext({
    self: { id: 'self', collectionId: null, authorId: 'me', wordCount: 3000 }, authorName: null, genreName: 'Treatise',
    themes: [{ name: 'Prayer', slug: 'prayer' }, { name: 'Humility', slug: 'humility' }], ...pools,
  })
  assert.equal(picks.find(p => p.kind === 'theme')?.slug, 'text-9999')
})

test('pools hold the author, theme and genre matches, never the text itself', () => {
  const library = [
    t(1, { authorId: 'me', genreId: 'letter', themeSlugs: ['death'] }),
    t(2, { genreId: 'letter' }),
    t(3, { themeSlugs: ['death'] }),
    t(4, { id: 'self', authorId: 'me' }),
  ]
  const p = readNextPools(library, self)
  assert.deepEqual([p.sameAuthor, p.sameTheme, p.sameGenre].map(l => l.map(x => x.slug)), [['text-1'], ['text-2'], ['text-3']])
  const none = readNextPools([t(5, { authorId: null, genreId: null })], { ...self, authorId: null, genreId: null })
  assert.deepEqual([none.sameAuthor, none.sameGenre], [[], []])
})

const row = (n: number) => ({ id: `id-${n}`, title: `T${n}`, slug: `text-${n}`, word_count: 1, collection_id: null, author_id: 'a', genre_id: 'g', text_themes: [{ theme: { slug: 'prayer' } }] })

test('the library read goes past the 1,000-row page', async () => {
  const all = Array.from({ length: 1003 }, (_, i) => row(i))
  const library = await fetchReadNextLibrary(client(from => ({ data: all.slice(from, from + 1000), error: null })))
  assert.equal(library.length, 1003)
  assert.deepEqual(library[1002].themeSlugs, ['prayer'])
})

test('a failed page gives no library, not part of one', async () => {
  const full = Array.from({ length: 1000 }, (_, i) => row(i))
  const library = await fetchReadNextLibrary(client(from => (from === 0 ? { data: full, error: null } : { data: null, error: { message: 'down' } })))
  assert.deepEqual(library, [])
})

const pick = (slug: string, kind: ReadNextPick['kind'] = 'theme'): ReadNextPick => ({
  slug, title: slug, authorName: null, reason: 'On Prayer', kind, wordCount: 1,
  accessionNumber: null, deathYear: null, traditionSlug: null, genreName: null,
})

test('card details are added, and a pick that is no longer published is dropped', async () => {
  const card = { id: '1', title: 'x', slug: 'kept', word_count: 1, collection_id: null, author_id: 'a', accession_number: 7, author: { name: 'Basil', death_year: 379, tradition: { slug: 'patristic' } }, genre: { name: 'Letter' } }
  const out = await withCardDetails(client(() => ({ data: [card], error: null })), [pick('editors', 'editorial'), pick('kept'), pick('gone')])
  assert.deepEqual(out.map(p => p.slug), ['editors', 'kept'])
  assert.deepEqual([out[1].authorName, out[1].accessionNumber, out[1].traditionSlug, out[1].genreName], ['Basil', 7, 'patristic', 'Letter'])
  assert.equal(out[1].reason, 'On Prayer')
})
