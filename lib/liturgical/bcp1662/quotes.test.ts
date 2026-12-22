import { test } from 'node:test'
import assert from 'node:assert/strict'
import { displayQuote, quoteFor, type Quote } from './quotes'
import quotesFile from './quotes.json'
import picks2027 from './picks-2027.json'

const q = (rank: number, o: Partial<Quote> = {}): Quote => ({ text: `line ${rank}`, rank, ...o })

test('an ellipsis marks each end that was cut, and nothing else', () => {
  assert.equal(displayQuote(q(1)), 'line 1')
  assert.equal(displayQuote(q(1, { startsMid: true })), '…line 1')
  assert.equal(displayQuote(q(1, { endsMid: true })), 'line 1…')
})

test('each return of a text shows the next passage, wrapping round', () => {
  const quotes = { a: [q(2), q(1), q(3)] }
  const showings = ['2027-03-03', '2027-03-01', '2027-03-02', '2027-03-04']
  assert.equal(quoteFor('a', '2027-03-01', showings, quotes)?.rank, 1)
  assert.equal(quoteFor('a', '2027-03-02', showings, quotes)?.rank, 2)
  assert.equal(quoteFor('a', '2027-03-03', showings, quotes)?.rank, 3)
  assert.equal(quoteFor('a', '2027-03-04', showings, quotes)?.rank, 1)
})

test('a text with no approved passage gets none', () => {
  assert.equal(quoteFor('b', '2027-03-01', ['2027-03-01'], { a: [q(1)] }), null)
})

test('the approved file is well formed', () => {
  const all = (quotesFile as { quotes: Record<string, Quote[]> }).quotes
  for (const [slug, list] of Object.entries(all)) {
    assert.ok(list.length > 0, slug)
    for (const x of list) {
      assert.ok(x.text.trim().length > 0, slug)
      assert.equal(x.text, x.text.trim(), `${slug}: no stray spaces at the ends`)
      assert.ok(!/\\[\n!\[\]*_]/.test(x.text), `${slug}: markdown escapes removed`)      // Short enough for a phone panel (about seven lines at 390px).
      assert.ok(x.text.length <= 240, `${slug} rank ${x.rank}: ${x.text.length} characters`)
      // A cut passage says so: a line that stops without closing punctuation
      // shows an ellipsis, and one that starts in lower case opens with one.
      if (!/[.!?”’"')]$/.test(x.text)) assert.ok(x.endsMid, `${slug} rank ${x.rank}: needs endsMid`)
      if (/^[a-z]/.test(x.text)) assert.ok(x.startsMid, `${slug} rank ${x.rank}: needs startsMid`)
    }
    // Ranks run 1..n with no gaps, because the rank is what analytics records.
    assert.deepEqual(list.map((x) => x.rank), list.map((_, i) => i + 1), `${slug}: ranks 1..n`)
  }
  // Nearly every text the year picks has a line. Paedagogus III replaced the Latin Stromata III on 22 Dec and has no approved quotes yet.
  const picked = new Set((picks2027 as { picks: { slug: string }[] }).picks.map((p) => p.slug))
  const missing = [...picked].filter((s) => !all[s])
  assert.deepEqual(missing, ['the-paedagogus-book-iii'])
})
