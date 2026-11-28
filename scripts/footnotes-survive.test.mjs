/**
 * Notes in a body (`[^1]` markers, `[^1]: …` definitions) must come through every script that rewrites
 * published bodies unchanged (card "Reader footnotes: show translators' notes on text pages"). The
 * translators' notes for On the Priesthood went in on 28 Nov 2026 and the rest of the NPNF/ANF library
 * follows, so a clean-up run over the corpus must not join a definition onto the paragraph above it,
 * strip it as source furniture, or quote it.
 *
 * The fixture is from On the Priesthood, Book I, as stored: markers mid-sentence and a definitions
 * block at the end, plus a two-paragraph note (an indented continuation) of the kind CCEL has.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normaliseMarkdown, rejoinSpuriousBreaks } from './normalise-markdown.mjs'
import { stripChrome, detectChrome } from './lib/source-chrome.mjs'
import { dewittenbergBlockquote } from './lib/dewittenberg-blockquote.mjs'
import { paragraphStats, paragraphBlocks } from './lib/paragraphs.mjs'

const BODY = [
  'He was one of those who were constantly at my side; for we were engaged in the same studies, and employed the same teachers.[^1] We had the same eagerness and zeal about the studies at which we worked.',
  '',
  'But when it became our duty to pursue the blessed life of monks, and the true philosophy,[^2] our balance was no longer even.',
  '',
  '[^1]: Androgathius in philosophy, Libanius in rhetoric.',
  '[^2]: An expression frequently employed by St. Chrysostom in the sense of a life of religious contemplation and study.',
  '[^3]: For an account of the oppressive way in which the public taxes were collected, see Gibbon’s History (Milman’s edition), vol. iii. 78.',
  '',
  '    A second paragraph of the same note, as CCEL sometimes has.',
].join('\n')

const definitions = s => s.split('\n').filter(l => /^\[\^[^\]]+\]:/.test(l))
const markers = s => [...s.matchAll(/\[\^[^\]\s]+\](?!:)/g)].map(m => m[0])

function assertNotesIntact(out) {
  assert.deepEqual(definitions(out), definitions(BODY))
  assert.deepEqual(markers(out), markers(BODY))
  assert.ok(out.includes('    A second paragraph of the same note') || out.includes('A second paragraph of the same note'))
}

test('rejoinSpuriousBreaks (rejoin-text-paragraphs, pipeline-import) leaves notes alone', () => {
  const { output } = rejoinSpuriousBreaks(BODY)
  assert.equal(output, BODY)
})

test('normaliseMarkdown keeps each definition on its own line', () => {
  // It may put a blank line between definitions, which markdown reads the same.
  assertNotesIntact(normaliseMarkdown(BODY).output)
})

test('stripChrome (strip-source-chrome) sees no chrome in notes and removes none', () => {
  const { output, removed } = stripChrome(BODY)
  assert.equal(output, BODY)
  assert.deepEqual(removed, [])
  assert.deepEqual(detectChrome(BODY), [])
})

test('dewittenbergBlockquote leaves notes alone', () => {
  assert.equal(dewittenbergBlockquote(BODY), BODY)
})

test('the paragraph-wall check does not count the definitions block as prose', () => {
  const blocks = paragraphBlocks(BODY)
  for (const b of blocks.filter(b => b.kind === 'prose')) assert.ok(!/^\[\^/.test(b.text), 'a definition was treated as prose')
  assert.ok(blocks.some(b => b.kind === 'footnote'))
  assert.ok(paragraphStats(BODY).max_words < 800)
})
