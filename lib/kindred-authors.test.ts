/**
 *   npx tsx --test lib/kindred-authors.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickKindredAuthors, themeProfiles, type KindredAuthor } from './kindred-authors'
import type { LibraryText } from './read-next-library'

const ERAS = ['ante-nicene', 'nicene', 'medieval', 'modern']
const author = (id: string, over: Partial<KindredAuthor> = {}): KindredAuthor =>
  ({ id, name: id, traditionId: 'patristic', eraSlug: 'nicene', ...over })
const text = (authorId: string | null, ...themeSlugs: string[]) => ({ authorId, themeSlugs }) as LibraryText
const ids = (list: KindredAuthor[]) => list.map(a => a.id)

test('shared themes beat the alphabet', () => {
  const library = [text('Zeno', 'vice', 'virtue'), text('Ambrose', 'marriage'), text('self', 'vice', 'virtue')]
  assert.deepEqual(ids(pickKindredAuthors(author('self'), [author('Ambrose'), author('Zeno')], library, ERAS)), ['Zeno', 'Ambrose'])
})

test('with the same themes, the nearer era comes first, then the same tradition', () => {
  const people = [
    author('far', { eraSlug: 'modern' }), author('next', { eraSlug: 'medieval' }),
    author('same-other', { traditionId: 'reformed' }), author('same'), author('unknown', { eraSlug: null }),
  ]
  const library = ['self', ...ids(people)].map(id => text(id, 'prayer'))
  assert.deepEqual(ids(pickKindredAuthors(author('self'), people, library, ERAS)), ['same', 'next', 'same-other', 'far', 'unknown'])
})

test('a distant era counts against: a near one wins over a fair match of themes', () => {
  const eras = ['1', '2', '3', '4', '5', '6', '7', '8']
  const people = [author('match', { eraSlug: '8' }), author('near', { eraSlug: '2' })]
  const library = [text('self', 'liturgy', 'martyrdom'), text('match', 'liturgy', 'work'), text('near', 'vice')]
  assert.deepEqual(ids(pickKindredAuthors(author('self', { eraSlug: '1' }), people, library, eras)), ['near', 'match'])
})

test('never the author, nor one with nothing published; six at most; ties by name', () => {
  const people = ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'self', 'a-unpublished'].map(id => author(id))
  const library = ids(people).filter(id => id !== 'a-unpublished').map(id => text(id, 'prayer'))
  assert.deepEqual(ids(pickKindredAuthors(author('self'), people, library, ERAS)), ['b', 'c', 'd', 'e', 'f', 'g'])
})

test('an author with no themes still gets a row, from era and tradition', () => {
  const people = [author('far', { eraSlug: 'modern', traditionId: null }), author('near')]
  assert.deepEqual(ids(pickKindredAuthors(author('self'), people, [text('far', 'prayer'), text('near', 'prayer')], ERAS)), ['near', 'far'])
})

test('no library, no row', () => {
  assert.deepEqual(pickKindredAuthors(author('self'), [author('near')], [], ERAS), [])
})

test('a theme few authors write on weighs more, and volume does not', () => {
  const library = [text('a', 'salvation', 'martyrdom'), text('b', 'salvation'), text('c', 'salvation'), text(null, 'martyrdom')]
  const a = themeProfiles(library).get('a')!
  assert.ok(a.get('martyrdom')! > a.get('salvation')!)
  const twice = themeProfiles([...library, text('a', 'salvation', 'martyrdom')]).get('a')
  assert.deepEqual(twice, a)
})
