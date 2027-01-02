import test from 'node:test'
import assert from 'node:assert/strict'
import { tallyBrowse, textCount } from './counts'

const row = (tradition: string | null, era: string | null, themes: string[]) => ({
  author: { tradition: tradition ? { slug: tradition } : null, era: era ? { slug: era } : null },
  text_themes: themes.map(slug => ({ theme: { slug } })),
})

test('a text counts once towards its tradition, its era and each of its themes', () => {
  const counts = tallyBrowse([
    row('patristic', 'nicene-post-nicene', ['prayer', 'rest']),
    row('patristic', 'ante-nicene', ['prayer', 'prayer']),
  ])
  assert.deepEqual(counts.traditions, { patristic: 2 })
  assert.deepEqual(counts.eras, { 'nicene-post-nicene': 1, 'ante-nicene': 1 })
  assert.deepEqual(counts.themes, { prayer: 2, rest: 1 })
})

test('a text with no author, tradition, era or theme is skipped, not counted as undefined', () => {
  const counts = tallyBrowse([{ author: null, text_themes: null }, row(null, null, [])])
  assert.deepEqual(counts, { themes: {}, traditions: {}, eras: {} })
})

test('one text is singular', () => {
  assert.equal(textCount(1), '1 text')
  assert.equal(textCount(335), '335 texts')
})
