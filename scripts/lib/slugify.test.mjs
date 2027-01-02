import { test } from 'node:test'
import assert from 'node:assert/strict'
import { slugify } from './slugify.mjs'

test('accented letters keep their base letter', () => {
  assert.equal(slugify('Vincent of Lérins'), 'vincent-of-lerins')
  assert.equal(slugify('Juan de Valdés'), 'juan-de-valdes')
  assert.equal(slugify('Ælfric of Eynsham'), 'aelfric-of-eynsham')
})

test('plain names and punctuation are unchanged from before', () => {
  assert.equal(slugify('G. K. Chesterton'), 'g-k-chesterton')
  assert.equal(slugify(' On Prayer  (De Oratione) '), 'on-prayer-de-oratione')
  assert.equal(slugify('Ante - Nicene'), 'ante-nicene')
})
