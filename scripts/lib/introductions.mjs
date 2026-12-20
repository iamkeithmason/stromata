/**
 * introductions.mjs — the editor's introduction for a collection or a Reading,
 * drafted by Claude for Keith to edit.
 *
 * Two callers, one prompt: the backfill in `scripts/generate-review-drafts.mjs`
 * (`--intros`) and the "Draft with AI" buttons in the admin collection and
 * Reading forms (`app/api/admin/{collections,readings}/[id]/draft-introduction`).
 * Before this module the collection prompt lived inside the script; a second
 * caller is the point at which a prompt moves here, so the two cannot drift.
 *
 * Nothing here writes anything. The callers write to a draft field
 * (`collections.description_draft`) or hand the draft back to the form, and the
 * live field changes only when Keith saves it.
 *
 * Input is metadata, never a body: the per-text editorial introductions (or
 * note drafts) and summaries already distil each text, so one call costs a few
 * thousand input tokens rather than a whole work's worth.
 *
 * The pure parts (target selection, the user message, the clean-up) are tested
 * in introductions.test.mjs.
 */

import { NOTE_MODEL, findBannedPhrases, trimToCompleteSentence } from './note-prompt.mjs';

export const INTRO_MODEL = process.env.INTRO_MODEL || NOTE_MODEL;

/** How many per-text notes go into one prompt. Enough to see the whole work; capped to keep a call cheap. */
export const MAX_NOTES = 10;

// The collection prompt is the one the review queue has used since migration
// 020, moved here unchanged apart from the word "introduction".
export const COLLECTION_PROMPT = `You are writing the introduction for a collection on The Stromata, a curated library of out-of-print Christian theological texts. A collection gathers the chapters or books of a single work.

You will be given the collection's title, its author, and the editorial notes written for several of its individual chapters. Write the introduction to the collection as a whole.

- About 800 characters. Three or four sentences.
- Describe the WORK, not the chapters individually, and not the library. What is it, what occasioned it, what does it argue or do, what is it like to read?
- Open with something concrete and specific to this work. Do not open with the title, the author's name, or "This collection".
- Do not list the chapters. Do not say how many there are.
- No marketing register, no evaluation of importance, no instructions to the reader about how to read it.
- Do not end with "Expect…", "Read it…", or an "X rather than Y" contrast.
- No em dashes (\u2014). Use a comma, colon, brackets or a full stop; where a dash is truly unavoidable, an en dash (–).

Return only the introduction, with no preamble. End on a complete sentence.`;

export const READING_PROMPT = `You are drafting the editor's introduction to a Reading on The Stromata, a curated library of out-of-print Christian theological texts. A Reading is an editor's selection of texts by different authors, read in a set order, on one subject.

You will be given the Reading's title and subtitle, and for each text in order its author, title, the editor's one-line note on why it is included, and its editorial note. Write the introduction to the Reading as a whole.

- Two or three short paragraphs, about 900 to 1,400 characters in all. Separate paragraphs with a blank line.
- Say what holds these texts together and what the reader gains from reading them in this order: the question they share, where they agree, where they pull against each other.
- Name the authors where it helps, but do not walk through the texts one by one, and do not number them.
- Open with something concrete about the subject, not with the title or "This Reading".
- Plain, exact prose for a general reader. No marketing register, no claims about importance, no instructions on how to read.
- Do not end with "Expect…", "Read it…", or an "X rather than Y" contrast.
- No em dashes (\u2014). Use a comma, colon, brackets or a full stop; where a dash is truly unavoidable, an en dash (–).

Return only the introduction, with no preamble or heading. End on a complete sentence.`;

/** A field counts as filled only if it has non-whitespace content. */
export function isFilled(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * The note that best describes one text: Keith's own introduction where he has
 * written one, else the pipeline's draft, else the summary. `null` if none.
 */
export function noteFor(text) {
  for (const field of ['editorial_introduction', 'note_draft', 'summary']) {
    if (isFilled(text?.[field])) return text[field].trim();
  }
  return null;
}

/**
 * Collections the backfill should draft: no live introduction and no draft
 * waiting. `force` redrafts any collection without a live introduction, but
 * never one Keith has written: the backfill only ever fills gaps.
 */
export function selectIntroTargets(collections, { force = false } = {}) {
  return collections.filter(
    (c) => !isFilled(c.description) && (force || !isFilled(c.description_draft))
  );
}

/**
 * Spread `max` picks evenly across a list, so a 124-part work is described from
 * its beginning, middle and end rather than its first ten chapters.
 */
export function spread(items, max = MAX_NOTES) {
  if (items.length <= max) return items;
  const picked = [];
  for (let i = 0; i < max; i++) picked.push(items[Math.round((i * (items.length - 1)) / (max - 1))]);
  return picked;
}

/** The user message for a collection. Texts in collection order. */
export function collectionMessage({ title, author, texts }) {
  const notes = spread(texts.map(noteFor).filter(Boolean));
  return [
    `Collection: ${title}`,
    `Author: ${author || 'Unknown'}`,
    '',
    'Editorial notes from parts of this work, in order:',
    ...notes.map((n, i) => `  (${i + 1}) ${n}`),
  ].join('\n');
}

/** The user message for a Reading. `texts` in reading order, each with its author name and the editor's line. */
export function readingMessage({ title, subtitle, texts }) {
  const lines = [`Reading: ${title}`];
  if (isFilled(subtitle)) lines.push(`Subtitle: ${subtitle.trim()}`);
  lines.push('', 'Texts, in reading order:');
  texts.forEach((t, i) => {
    lines.push(`  ${i + 1}. ${t.authorName || 'Unknown'}, ${t.title}`);
    if (isFilled(t.readingNote)) lines.push(`     Why it is here: ${t.readingNote.trim()}`);
    const note = noteFor(t);
    if (note) lines.push(`     Editorial note: ${note}`);
  });
  return lines.join('\n');
}

/** How many texts in the input have something to write from. A draft from none would be invented. */
export function usableCount(texts) {
  return texts.filter((t) => noteFor(t)).length;
}

/**
 * Tidy a model reply: drop a stray heading or wrapping quotes, normalise blank
 * lines, and cut back to the last complete sentence if the reply was cut off.
 * Returns '' when nothing usable is left.
 */
export function cleanDraft(raw) {
  let text = String(raw ?? '').trim();
  text = text.replace(/^#{1,6}\s+.*\n+/, ''); // a heading line
  text = text.replace(/^(introduction|draft)\s*:\s*/i, '');
  if (/^["“].*["”]$/s.test(text)) text = text.slice(1, -1).trim();
  text = text.replace(/\n{3,}/g, '\n\n');
  return trimToCompleteSentence(text).trim();
}

/**
 * Draft one introduction. `kind` is 'collection' or 'reading'; `input` is what
 * collectionMessage / readingMessage take. Returns { text, usage, warnings }:
 * `warnings` lists any stock phrases the note guard recognises, so the form
 * can show them rather than silently retrying and spending twice.
 */
export async function draftIntroduction({ anthropic, kind, input, model = INTRO_MODEL }) {
  const system = kind === 'reading' ? READING_PROMPT : COLLECTION_PROMPT;
  const content = kind === 'reading' ? readingMessage(input) : collectionMessage(input);
  const message = await anthropic.messages.create({
    model,
    max_tokens: kind === 'reading' ? 1000 : 700,
    system,
    messages: [{ role: 'user', content }],
  });
  const raw = (message.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  const text = cleanDraft(raw);
  return {
    text,
    model,
    usage: {
      inputTokens: message.usage?.input_tokens ?? 0,
      outputTokens: message.usage?.output_tokens ?? 0,
    },
    warnings: text ? findBannedPhrases(text) : [],
  };
}
