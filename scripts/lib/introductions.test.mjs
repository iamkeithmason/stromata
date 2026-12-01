/**
 * Unit tests for the pure helpers in introductions.mjs.
 *   node --test scripts/lib/introductions.test.mjs
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanDraft,
  collectionMessage,
  draftIntroduction,
  noteFor,
  readingMessage,
  selectIntroTargets,
  spread,
  usableCount,
} from './introductions.mjs';

test('noteFor prefers Keith’s introduction, then the draft, then the summary', () => {
  assert.equal(noteFor({ editorial_introduction: 'Mine.', note_draft: 'Draft.', summary: 'S.' }), 'Mine.');
  assert.equal(noteFor({ editorial_introduction: '  ', note_draft: 'Draft.', summary: 'S.' }), 'Draft.');
  assert.equal(noteFor({ summary: ' S. ' }), 'S.');
  assert.equal(noteFor({}), null);
});

test('selectIntroTargets never touches a collection with a live introduction', () => {
  const rows = [
    { slug: 'live', description: 'Written by Keith.', description_draft: null },
    { slug: 'live-and-draft', description: 'Written.', description_draft: 'Old draft.' },
    { slug: 'draft-waiting', description: null, description_draft: 'A draft.' },
    { slug: 'empty', description: '  ', description_draft: null },
  ];
  assert.deepEqual(selectIntroTargets(rows).map((r) => r.slug), ['empty']);
  assert.deepEqual(selectIntroTargets(rows, { force: true }).map((r) => r.slug), ['draft-waiting', 'empty']);
});

test('spread samples beginning, middle and end of a long work', () => {
  const items = Array.from({ length: 124 }, (_, i) => i);
  const picked = spread(items, 10);
  assert.equal(picked.length, 10);
  assert.equal(picked[0], 0);
  assert.equal(picked[9], 123);
  assert.deepEqual(spread([1, 2, 3], 10), [1, 2, 3]);
});

test('collectionMessage carries title, author and notes in order', () => {
  const msg = collectionMessage({
    title: 'Confessions',
    author: 'Augustine of Hippo',
    texts: [{ editorial_introduction: 'Book one.' }, { note_draft: 'Book two.' }, { body: 'never sent' }],
  });
  assert.match(msg, /^Collection: Confessions\nAuthor: Augustine of Hippo/);
  assert.match(msg, /\(1\) Book one\.\n {2}\(2\) Book two\.$/);
  assert.doesNotMatch(msg, /never sent/);
});

test('readingMessage lists each text with its author, line and note', () => {
  const msg = readingMessage({
    title: 'The Fathers on Education',
    subtitle: 'Four letters and treatises',
    texts: [
      { title: 'Address to Young Men', authorName: 'Basil', readingNote: 'On pagan books.', summary: 'S.' },
      { title: 'Letter 107', authorName: 'Jerome' },
    ],
  });
  assert.match(msg, /Subtitle: Four letters and treatises/);
  assert.match(msg, /1\. Basil, Address to Young Men\n {5}Why it is here: On pagan books\.\n {5}Editorial note: S\./);
  assert.match(msg, /2\. Jerome, Letter 107$/);
  assert.equal(usableCount([{ summary: 'S.' }, {}]), 1);
});

test('cleanDraft strips a heading and quotes, and cuts a truncated sentence', () => {
  assert.equal(cleanDraft('## Introduction\n\n“First. Second.”'), 'First. Second.');
  assert.equal(cleanDraft('One.\n\n\n\nTwo is cut off mid'), 'One.');
  assert.equal(cleanDraft('Introduction: Plain.'), 'Plain.');
  assert.equal(cleanDraft('no sentence at all'), '');
});

test('draftIntroduction picks the prompt by kind and reports usage', async () => {
  const calls = [];
  const anthropic = {
    messages: {
      create: async (req) => {
        calls.push(req);
        return { content: [{ type: 'text', text: 'A paragraph.\n\nRead it slowly.' }], usage: { input_tokens: 900, output_tokens: 80 } };
      },
    },
  };
  const out = await draftIntroduction({
    anthropic,
    kind: 'reading',
    model: 'test-model',
    input: { title: 'R', texts: [{ title: 'T', authorName: 'A', summary: 'S.' }] },
  });
  assert.match(calls[0].system, /Reading is an editor's selection/);
  assert.equal(calls[0].model, 'test-model');
  assert.equal(out.text, 'A paragraph.\n\nRead it slowly.');
  assert.deepEqual(out.usage, { inputTokens: 900, outputTokens: 80 });
  assert.ok(out.warnings.some((w) => w.includes('Read it')));
});
