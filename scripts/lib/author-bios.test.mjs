/**
 * Unit tests for the author bio rules.
 *   npx tsx --test scripts/lib/author-bios.test.mjs
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AUTHOR_BIO_PROMPT,
  approvalProblems,
  bioLane,
  bioNeedsWork,
  bioToEdit,
  bioWarnings,
  draftProblems,
  editorialSource,
  longestSharedRun,
  promptFor,
  selectBioTargets,
} from './author-bios.mjs'

const wiki = { bio: 'Jerome was a priest and translator.', bio_source: 'Wikipedia, cached 2026-09-01' }
const editorial = { bio: 'An editor wrote this.', bio_source: 'Editorial, 2027-01-02' }

test('a bio needs work when it is missing, unsourced or from Wikipedia', () => {
  assert.equal(bioNeedsWork(wiki), true)
  assert.equal(bioNeedsWork({ bio: null, bio_source: 'Wikipedia, cached 2026-09-21' }), true)
  assert.equal(bioNeedsWork({ bio: ' ', bio_source: 'Editorial, 2027-01-02' }), true)
  assert.equal(bioNeedsWork({ bio: 'x', bio_source: null }), true)
  assert.equal(bioNeedsWork(editorial), false)
  // Real values: both name Wikipedia without being Wikipedia's text.
  assert.equal(bioNeedsWork({ bio: 'x', bio_source: 'Editorial, 2026-09-21 (replaces Wikipedia cache of 2026-09-01)' }), false)
  assert.equal(bioNeedsWork({ bio: 'x', bio_source: 'Standard scholarship; no Wikipedia article for the anonymous author.' }), false)
})

test('the live bio decides the lane before the stored state does', () => {
  assert.equal(bioLane(wiki, null), 'pending')
  assert.equal(bioLane(wiki, { state: 'held', draft: 'd' }), 'held')
  // The approval was recorded but the live write failed, or Wikipedia was fetched again.
  assert.equal(bioLane(wiki, { state: 'approved', draft: 'd' }), 'pending')
  assert.equal(bioLane(editorial, null), null)
  assert.equal(bioLane(editorial, { state: 'approved', draft: 'd' }), 'approved')
  // Edited again after approval, then put back.
  assert.equal(bioLane(editorial, { state: 'pending', draft: 'd' }), 'pending')
  assert.equal(bioLane(editorial, { state: 'pending', draft: ' An editor  wrote this. ' }), 'approved')
})

test('an approved author opens on the live bio, a waiting one on the draft', () => {
  assert.equal(bioToEdit(editorial, { state: 'approved', draft: 'older' }), editorial.bio)
  assert.equal(bioToEdit(wiki, { state: 'pending', draft: 'new' }), 'new')
  assert.equal(bioToEdit(wiki, null), '')
})

test('approval refuses an empty or oversized bio; an unchanged Wikipedia one only warns', () => {
  assert.equal(approvalProblems('  ').length, 1)
  assert.match(approvalProblems('x'.repeat(4001))[0], /4001/)
  assert.deepEqual(approvalProblems(wiki.bio), [])
  assert.ok(bioWarnings(` ${wiki.bio}\n`, wiki).some(w => /on file as Wikipedia/.test(w)))
  assert.ok(!bioWarnings(wiki.bio, { ...wiki, bio_source: null }).some(w => /Wikipedia/.test(w)))
})

const words = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ') + '.'

test('warnings cover length, em dashes and a first sentence cut by an abbreviation', () => {
  assert.deepEqual(bioWarnings(words(170)), [])
  assert.match(bioWarnings(words(60))[0], /Short: 60/)
  assert.match(bioWarnings(words(300))[0], /Long: 300/)
  assert.ok(bioWarnings(`Hus — a priest ${words(170)}`).some(w => /em dash/.test(w)))
  assert.ok(bioWarnings(`Tatian (c. 120) ${words(170)}`).some(w => /abbreviation/.test(w)))
})

test('a draft that copies Wikipedia is rejected, naming the copied words', () => {
  const cached = { bio: 'He was one of the most prolific Christian authors of his day, and wrote in Latin.', bio_source: 'Wikipedia, cached 2026-09-01' }
  const copied = `${words(160)} He was, One of the most prolific Christian authors of HIS day.`
  assert.equal(longestSharedRun(copied, cached.bio).length, 12)
  assert.ok(draftProblems(copied, cached).some(p => /Copies Wikipedia: "he was one of the most prolific/.test(p)))
  assert.deepEqual(draftProblems(words(170), cached), [])
  assert.ok(draftProblems(words(170).replace('w50', 'rather than'), cached).some(p => /Stock phrase/.test(p)))
})

test('the source line carries the London date', () => {
  assert.equal(editorialSource(new Date('2027-06-30T23:30:00Z')), 'Editorial, 2027-07-01')
})

test('targets are undrafted pending authors, most texts first; force never takes an approved one unnamed', () => {
  const a = (slug, texts, live, review = null) => ({ slug, name: slug, texts, ...live, review })
  const all = [
    a('small', 1, wiki),
    a('big', 9, wiki),
    a('drafted', 5, wiki, { state: 'pending', draft: 'd' }),
    a('held', 4, wiki, { state: 'held', draft: 'd' }),
    a('done', 8, editorial, { state: 'approved', draft: 'd' }),
    a('hus', 7, editorial),
    a('unpublished', 0, wiki),
  ]
  const slugs = (o) => selectBioTargets(all, o).map(x => x.slug)
  assert.deepEqual(slugs(), ['big', 'small'])
  assert.deepEqual(slugs({ force: true }), ['big', 'drafted', 'held', 'small'])
  assert.deepEqual(slugs({ slug: 'done' }), [])
  assert.deepEqual(slugs({ slug: 'done', force: true }), ['done'])
})

test('the prompt names the facts on file, caps the works and passes back problems', () => {
  const author = { name: 'Jerome', birth_year: null, death_year: 420, tradition: 'Patristic', era: 'Nicene', ...wiki }
  const works = Array.from({ length: 30 }, (_, i) => ({ title: `Work ${i}`, about: null }))
  const msg = promptFor(author, works, ['Too long.'])
  assert.match(msg, /unknown to 420/)
  assert.match(msg, /and 5 more/)
  assert.match(msg, /- Too long\./)
  assert.match(promptFor({ ...author, bio: null }, []), /Current bio: none/)
  assert.ok(!AUTHOR_BIO_PROMPT.includes('\u2014'))
})
