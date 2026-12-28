import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverage, sharedUrls, classifyGap, textMatch, checkProposal, namedHosts } from './provenance-coverage.mjs';

const BODY = 'Ignatius, who is also called Theophorus, to the Church which is at Ephesus, in Asia, deservedly most happy, being blessed in the greatness and fullness of God the Father.';
const row = (over = {}) => ({
  slug: 'ephesians', body: BODY, source_url: null, provenance_notes: null,
  source_attribution: 'Ante-Nicene Fathers, Vol. 1 (1885), revised for New Advent by Kevin Knight', ...over,
});
const entry = (over = {}) => ({
  slug: 'ephesians', source_url: 'https://www.newadvent.org/fathers/0104.htm',
  evidence: { field: 'source_attribution', quote: 'revised for New Advent by Kevin Knight' }, ...over,
});
const page = `Home > Fathers of the Church. ${BODY} Copyright.`;

test('coverage counts a blank string as missing', () => {
  const c = coverage([row(), row({ source_url: '  ' }), row(), row({ source_url: 'https://x.org' })]);
  assert.deepEqual(c.find((f) => f.field === 'source_url'), { field: 'source_url', have: 1, missing: 3, percent: 25 });
  assert.equal(coverage([])[0].percent, 0);
});

test('sharedUrls lists only addresses on more than one text', () => {
  const rows = [{ slug: 'b', source_url: 'u1' }, { slug: 'a', source_url: 'u1 ' }, { slug: 'c', source_url: 'u2' }, { slug: 'd', source_url: null }];
  assert.deepEqual(sharedUrls(rows), [{ url: 'u1', count: 2, slugs: ['a', 'b'] }]);
});

test('gaps are classed from what the record says', () => {
  assert.equal(classifyGap(row()), 'site-named');
  assert.equal(classifyGap(row({ source_url: 'https://x.org' })), null);
  const nicene = 'Translated by Peter Holmes. From Ante-Nicene Fathers, Vol. 3.';
  assert.equal(classifyGap(row({ source_attribution: nicene })), 'edition-only');
  assert.equal(classifyGap(row({ source_attribution: nicene, provenance_notes: 'Previously prepared for an earlier version of The Stromata.' })), 'personal-archive');
  assert.equal(classifyGap(row({ source_attribution: '' })), 'unrecorded');
});

test('a site mentioned in the translation notes is not taken as the source', () => {
  const r = row({ source_attribution: 'Works of Martin Luther, Vol. II.', translation_notes: 'Phrase match against Project Wittenberg.' });
  assert.equal(classifyGap(r), 'edition-only');
});

test('a proposal passes when the record names the site and the page holds the text', () => {
  const v = checkProposal(entry(), row(), page);
  assert.equal(v.ok, true);
  assert.equal(v.match, 1);
});

test('the wrong page is refused, even by the same author on the same site', () => {
  const v = checkProposal(entry(), row(), 'Ignatius, who is also called Theophorus, to the Church of God the Father, which is at Smyrna, in Asia, wishes abundance of happiness.');
  assert.equal(v.ok, false);
  assert.match(v.why, /of the text is on that page/);
});

test('an existing source_url is never replaced', () => {
  assert.match(checkProposal(entry(), row({ source_url: 'https://ccel.org/x' }), page).why, /already has/);
});

test('evidence must be quoted from this text, name a site, and come from an allowed field', () => {
  const ev = (evidence) => checkProposal(entry({ evidence }), row({ translation_notes: 'See New Advent' }), page);
  assert.match(ev({ field: 'source_attribution', quote: 'Text sourced from New Advent' }).why, /not in this text/);
  assert.match(ev({ field: 'source_attribution', quote: 'Ante-Nicene Fathers, Vol. 1' }).why, /names no site/);
  assert.match(ev({ field: 'translation_notes', quote: 'See New Advent' }).why, /must come from/);
  assert.match(ev(undefined).why, /must come from/);
});

test('a missing text, a bad URL and an empty page are refused', () => {
  assert.equal(checkProposal(entry(), undefined, page).ok, false);
  assert.equal(checkProposal(entry({ source_url: 'newadvent.org/0104' }), row(), page).ok, false);
  assert.equal(checkProposal(entry({ source_url: 'http://www.newadvent.org/' }), row(), page).ok, false);
  assert.equal(checkProposal(entry(), row(), '').ok, false);
});

test('OCR matching folds the long s and mends line-end hyphens, and only when asked', () => {
  const body = 'The prejudices of many pious and well-disposed people against the late overture of the synod';
  const scan = 'THE  prejudices  of  many  pious  and  well-dif- \npofed  people  againft  the  late  overture  of  the  fynod';
  assert.equal(textMatch(body, scan, { ocr: true }), 1);
  assert.ok(textMatch(body, scan) < 0.6);
});

test('sites are recognised by name as well as by address', () => {
  const cases = {
    'Text sourced from the Internet Archive OCR.': 'archive.org', 'From CCEL.': 'ccel.org',
    'Christian Classics Ethereal Library': 'ccel.org', 'projectwittenberg.org/pub': 'projectwittenberg.org',
    'Project Wittenberg': 'projectwittenberg.org', 'andrewjacobs.org/translations': 'andrewjacobs.org',
    'Text sourced from New Advent': 'newadvent.org', 'the Wikisource transcription': 'wikisource.org',
    'https://www.example.org/a': 'example.org',
  };
  for (const [text, host] of Object.entries(cases)) assert.deepEqual(namedHosts(text), [host], text);
  assert.deepEqual(namedHosts('Ante-Nicene Fathers, Vol. 3 (1885)'), []);
});

test('the address must be on the site the record names', () => {
  const at = (source_url) => checkProposal(entry({ source_url }), row(), page);
  assert.match(at('https://ccel.org/ccel/schaff/anf01').why, /names newadvent\.org, not ccel\.org/);
  assert.equal(at('https://notnewadvent.org/fathers/0104.htm').ok, false);
});

test('an Archive.org proposal keeps to the item the record names, check_url included', () => {
  const quote = 'Source scan: archive.org/stream/theologicaldisse00ersk';
  const r = row({ source_attribution: `By John Erskine. ${quote}.` });
  const at = (id, checkId) => checkProposal(entry({
    source_url: `https://archive.org/details/${id}`, evidence: { field: 'source_attribution', quote },
    check_url: `https://archive.org/download/${checkId}/${checkId}_djvu.txt`,
  }), r, page);
  assert.equal(at('theologicaldisse00ersk', 'theologicaldisse00ersk').ok, true);
  assert.match(at('another00book', 'another00book').why, /names the Archive\.org item/);
  assert.match(at('theologicaldisse00ersk', 'another00book').why, /same Archive\.org item/);
  assert.match(checkProposal(entry({ check_url: 'https://ccel.org/x.txt' }), row(), page).why, /same Archive\.org item/);
});

test('a site the text was only compared with is not its source', () => {
  const note = 'Header restored to the NPNF rendering, checked against the CCEL text of the volume (npnf110.txt, Homily L).';
  const r = row({ source_attribution: 'Nicene and Post-Nicene Fathers, Vol. 10.', provenance_notes: note });
  assert.equal(classifyGap(r), 'edition-only');
  const v = checkProposal(entry({ source_url: 'https://ccel.org/x', evidence: { field: 'provenance_notes', quote: 'the CCEL text of the volume' } }), r, page);
  assert.match(v.why, /compared with/);
  assert.equal(classifyGap(row({ source_attribution: 'x', provenance_notes: 'Checked against the CCEL text. Text sourced from New Advent.' })), 'site-named');
});
