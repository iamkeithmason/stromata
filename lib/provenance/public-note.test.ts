import { test } from 'node:test'
import assert from 'node:assert/strict'
import { publicTranslationNote } from './public-note'

test('drops the pipeline clause and keeps the translation facts', () => {
  assert.equal(
    publicTranslationNote('NPNF1 vol. 7 translation by John Gibb and James Innes, pre-1900 public domain. Author d. 430. — copyright pre-verified (author pre-1900; PD English translation identified).'),
    'NPNF1 vol. 7 translation by John Gibb and James Innes, pre-1900 public domain. Author d. 430.',
  )
})

test('handles the variant without "author"', () => {
  assert.equal(
    publicTranslationNote('ANF vol. 7 translation by James Donaldson, 1886; long public domain. Compiled c. 375–380 (author unknown). — copyright pre-verified (pre-1900; PD English translation identified).'),
    'ANF vol. 7 translation by James Donaldson, 1886; long public domain. Compiled c. 375–380 (author unknown).',
  )
})

test('leaves an ordinary note untouched', () => {
  const note = 'Gifford translation, 1894. Edwin Hamilton Gifford (1820–1905) — translation public domain. No separate translation copyright applies.'
  assert.equal(publicTranslationNote(note), note)
})

test('empty and missing notes give null', () => {
  assert.equal(publicTranslationNote(null), null)
  assert.equal(publicTranslationNote(''), null)
  assert.equal(publicTranslationNote('— copyright pre-verified (pre-1900).'), null)
})
