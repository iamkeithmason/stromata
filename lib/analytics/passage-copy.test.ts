import { test } from 'node:test'
import assert from 'node:assert/strict'
import { copiedWordCount } from './passage-copy'

test('counts words across lines and runs of space', () => {
  assert.equal(copiedWordCount('  There are two ways,\n one of life  and one of death '), 11)
})

test('an empty or whitespace selection is zero', () => {
  assert.equal(copiedWordCount(''), 0)
  assert.equal(copiedWordCount(' \n\t '), 0)
})
