import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseMarkdownBlocks, splitFootnotes } from './markdown'

const BODY = [
  'Employed the same teachers.[^1] We had the same eagerness.',
  '',
  'The true philosophy,[^2] our balance was no longer even.',
  '',
  '[^1]: Androgathius in philosophy, Libanius in rhetoric.',
  '[^2]: First paragraph.',
  '',
  '    Second paragraph.',
].join('\n')

test('references become [n] and definitions leave the body', () => {
  const { body, notes } = splitFootnotes(BODY)
  assert.ok(body.includes('teachers.[1] We'))
  assert.ok(body.includes('philosophy,[2] our'))
  assert.ok(!body.includes('[^'))
  assert.ok(!body.includes('Androgathius'))
  assert.deepEqual(notes, [
    { num: 1, text: 'Androgathius in philosophy, Libanius in rhetoric.' },
    { num: 2, text: 'First paragraph. Second paragraph.' },
  ])
})

test('notes are numbered in reading order, whatever their labels', () => {
  const { body, notes } = splitFootnotes('A.[^ed1] B.[^7]\n\n[^7]: Seven.\n[^ed1]: Ours.')
  assert.equal(body.trim(), 'A.[1] B.[2]')
  assert.deepEqual(notes.map(n => n.text), ['Ours.', 'Seven.'])
})

test('the PDF ends with a Notes list', () => {
  const blocks = parseMarkdownBlocks(BODY)
  const i = blocks.findIndex(b => b.type === 'h2' && b.runs[0].text === 'Notes')
  assert.ok(i > 0)
  assert.equal(blocks[i - 1].type, 'hr')
  const after = blocks.slice(i + 1)
  assert.equal(after.length, 2)
  assert.ok(after[0].type === 'p' && after[0].runs.map(r => r.text).join('').startsWith('1. Androgathius'))
})

test('a body without notes parses as before', () => {
  const md = 'One.\n\nTwo [1] with a bracket.'
  assert.equal(splitFootnotes(md).body, md)
  assert.equal(parseMarkdownBlocks(md).length, 2)
})
