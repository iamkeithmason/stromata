import { test } from 'node:test'
import assert from 'node:assert/strict'
import { metaDescriptionFrom } from './meta-description'

test('empty introductions give null', () => {
  assert.equal(metaDescriptionFrom(null), null)
  assert.equal(metaDescriptionFrom('   '), null)
})

test('a short introduction is used whole, without markdown', () => {
  assert.equal(metaDescriptionFrom('Against the *Capitula* of Faustus.'), 'Against the Capitula of Faustus.')
})

test('keeps the whole sentences that fit', () => {
  const intro = 'First sentence is here. Second sentence is also here. ' + 'Third goes on and on. '.repeat(10)
  assert.equal(metaDescriptionFrom(intro, 60), 'First sentence is here. Second sentence is also here.')
})

test('cuts a long first sentence at a word with an ellipsis', () => {
  const out = metaDescriptionFrom('word '.repeat(60) + 'end.', 100)!
  assert.ok(out.length <= 100)
  assert.ok(out.endsWith('word…'))
})
