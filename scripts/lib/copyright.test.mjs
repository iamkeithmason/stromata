import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { copyrightBasis, copyrightClear, OPEN_LICENSES } from './copyright.mjs';

test('an author who died before 1900 clears', () => {
  assert.equal(copyrightBasis({ death_year: 1892 }), 'author-death');
  assert.equal(copyrightClear({ death_year: 1900 }), false);
});

test('a translation clears only when marked clear and the translator died before 1928', () => {
  assert.equal(copyrightBasis({ death_year: 1950, translation_copyright_clear: true, translator_death_year: 1925 }), 'translator-death');
  assert.equal(copyrightClear({ death_year: 1950, translation_copyright_clear: false, translator_death_year: 1925 }), false);
  assert.equal(copyrightClear({ death_year: 1950, translation_copyright_clear: true, translator_death_year: 1931 }), false);
});

test('a pre-1929 publication clears only with a recorded ruling', () => {
  const jowett = { death_year: 1923, publication_year: 1905 };
  assert.equal(copyrightClear(jowett), false, 'the year alone is a claim, not a decision');
  assert.equal(copyrightBasis({ ...jowett, copyright_ruling: 'Keith, 20 Nov 2026' }), 'publication-ruling');
  assert.equal(copyrightClear({ ...jowett, publication_year: 1929, copyright_ruling: 'Keith' }), false);
  assert.equal(copyrightClear({ ...jowett, copyright_ruling: '   ' }), false);
});

test('an openly licensed translation clears only with a recorded ruling and a licence Stromata displays', () => {
  const jacobs = { death_year: null, license: 'cc-by-nc-4.0', translator: 'Andrew S. Jacobs' };
  assert.equal(copyrightClear(jacobs), false, 'the licence alone is a claim, not a decision');
  assert.equal(copyrightBasis({ ...jacobs, copyright_ruling: 'Keith, 16 Dec 2026' }), 'open-license');
  assert.equal(copyrightClear({ ...jacobs, license: 'cc-by-nd-4.0', copyright_ruling: 'Keith' }), false);
  assert.equal(copyrightClear({ ...jacobs, copyright_ruling: '  ' }), false);
});

test('OPEN_LICENSES matches the licences the reader page can display', () => {
  const src = fs.readFileSync(new URL('../../lib/licenses.ts', import.meta.url), 'utf8');
  const slugs = [...src.matchAll(/^\s+'([a-z0-9.-]+)': \{/gm)].map(m => m[1]).sort();
  assert.deepEqual([...OPEN_LICENSES].sort(), slugs);
});
