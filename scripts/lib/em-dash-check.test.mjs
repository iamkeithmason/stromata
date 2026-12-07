import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findEmDashes } from './em-dash-check.mjs'

const D = '—'

test('flags an em dash in a string literal, template text and JSX text', () => {
  const src = [
    `const a = 'About ${D} The Stromata'`,
    'const b = `${x} ' + D + ' more`',
    `const c = <p>Usually temporary ${D} try again</p>`,
  ].join('\n')
  const hits = findEmDashes(src, 'page.tsx')
  assert.deepEqual(hits.map(h => h.line), [1, 2, 3])
})

test('ignores comments, regex literals and en dashes', () => {
  const src = [
    `// a comment ${D} with a dash`,
    `/* block ${D} comment */`,
    `const re = /[${D}–-]/`,
    `const ok = 'Title – The Stromata'`,
    `const j = <div>{/* jsx comment ${D} */}</div>`,
  ].join('\n')
  assert.deepEqual(findEmDashes(src, 'page.tsx'), [])
})

test('an em-dash-ok comment on the line or the line above allows one string', () => {
  const src = [
    '// em-dash-ok: matches dashes in source titles',
    `const SEP = [' ${D} ']`,
    `const ORN = <span>{/* em-dash-ok: ornament */}${D}</span>`,
    'const gap = 1',
    `const bad = 'still ${D} caught'`,
  ].join('\n')
  assert.deepEqual(findEmDashes(src, 'x.tsx').map(h => h.line), [5])
})

test('a file with no em dash at all is not parsed and returns nothing', () => {
  assert.deepEqual(findEmDashes('const a = "fine"', 'a.ts'), [])
})
