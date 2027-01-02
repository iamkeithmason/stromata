import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foldName, matchAuthors, parseAlternateNames, suggestAlternateNames } from './names'

const AUTHORS = [
  { name: 'Ælfric of Eynsham', alternate_names: ['Ælfric the Grammarian'] },
  { name: 'Albert the Great', alternate_names: ['Albertus Magnus'] },
  { name: 'Augustine of Hippo', alternate_names: ['Aurelius Augustinus', 'Austin'] },
  { name: 'Hippolytus of Rome', alternate_names: [] },
  { name: 'Jan Hus', alternate_names: ['John Huss', 'John Hus'] },
  { name: 'John Calvin', alternate_names: ['Jean Calvin'] },
  { name: 'Juan de Valdés', alternate_names: null },
  { name: 'Pseudo-Dionysius the Areopagite', alternate_names: ['Dionysius the Areopagite'] },
  { name: 'Theodoret of Cyrrhus' },
]
const found = (q: string) => matchAuthors(AUTHORS, q).map((a) => a.name)

test('foldName drops accents, ligatures and case', () => {
  assert.equal(foldName('  Ælfric  of Eynsham '), 'aelfric of eynsham')
  assert.equal(foldName('Valdés'), 'valdes')
  assert.equal(foldName('Komenský'), 'komensky')
})

test('another name finds the author, and says which name it was', () => {
  const [hus] = matchAuthors(AUTHORS, 'john huss')
  assert.equal(hus.name, 'Jan Hus')
  assert.equal(hus.matchedName, 'John Huss')
  assert.deepEqual(found('Albertus Magnus'), ['Albert the Great'])
  assert.deepEqual(found('austin'), ['Augustine of Hippo'])
})

test('a match on the printed name carries no other name', () => {
  const [augustine] = matchAuthors(AUTHORS, 'augustine')
  assert.equal(augustine.matchedName, undefined)
  assert.equal(matchAuthors(AUTHORS, 'dionysius the areopagite')[0].matchedName, undefined)
})

test('accents and a leading Saint make no difference', () => {
  assert.deepEqual(found('Valdes'), ['Juan de Valdés'])
  assert.deepEqual(found('aelfric'), ['Ælfric of Eynsham'])
  assert.deepEqual(found('St. Augustine'), ['Augustine of Hippo'])
  assert.deepEqual(found('Saint Austin'), ['Augustine of Hippo'])
})

test('printed-name matches come first', () => {
  assert.deepEqual(found('john'), ['John Calvin', 'Jan Hus'])
})

test('printed names still match inside a word; other names only from the start of one', () => {
  assert.deepEqual(found('ippo'), ['Augustine of Hippo', 'Hippolytus of Rome'])
  assert.deepEqual(found('agnus'), [], 'inside Magnus')
})

test('a blank or unmatched query finds nobody', () => {
  assert.deepEqual(found('  '), [])
  assert.deepEqual(found('on the providence of god'), [])
  assert.equal(matchAuthors(AUTHORS, 'o', 3).length, 3, 'the limit holds')
})

test('parseAlternateNames reads the form field and drops repeats', () => {
  assert.deepEqual(parseAlternateNames(' John Huss, , John  Hus,john huss, Jan Hus', 'Jan Hus'), ['John Huss', 'John Hus'])
  assert.deepEqual(parseAlternateNames(['Austin', 3, 'austin']), ['Austin'])
  assert.deepEqual(parseAlternateNames(undefined), [])
})

test('suggestAlternateNames keeps only names search would otherwise miss', () => {
  assert.deepEqual(
    suggestAlternateNames('Jan Hus', ['John Huss', 'Hus', 'Hus, Jan', 'Jan Hus (priest)', 'Burning of 1415', 'John Huss']),
    ['John Huss'],
  )
})
