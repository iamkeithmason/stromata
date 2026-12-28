/**
 * provenance-coverage.mjs — the judgement half of scripts/provenance-coverage.mjs.
 *
 * Pure, unit-tested. Three questions:
 *   1. coverage(rows)        how many published texts carry each provenance field?
 *   2. classifyGap(row)      for a text with no source_url, what would fill it?
 *   3. checkProposal(…)      may this proposed source_url be written?
 *
 * The rule behind the third: a source is RECOVERED, never inferred. A proposal
 * needs the text's own record to name the site (quoted word for word) AND the
 * page to hold the text itself. Naming an edition is not naming a source: an
 * NPNF translation found on New Advent may have been taken from somewhere else.
 */
import { normaliseForMatch } from './url-check.mjs';

/** The fields reported, in order. */
export const FIELDS = ['source_attribution', 'source_url', 'provenance_notes', 'translation_notes', 'ocr_quality'];

const blank = (v) => v === null || v === undefined || String(v).trim() === '';

/** One row per field: how many texts have it, and how many do not. */
export function coverage(rows) {
  return FIELDS.map((field) => {
    const have = rows.filter((r) => !blank(r[field])).length;
    return { field, have, missing: rows.length - have, percent: rows.length ? (have / rows.length) * 100 : 0 };
  });
}

/**
 * source_urls carried by more than one text. Often right (one Gutenberg book,
 * many chapters), sometimes the first page of a work stamped on every part, so
 * they count as coverage but are listed for an editor to judge.
 */
export function sharedUrls(rows) {
  const by = new Map();
  for (const r of rows) {
    if (blank(r.source_url)) continue;
    const url = r.source_url.trim();
    by.set(url, [...(by.get(url) ?? []), r.slug]);
  }
  return [...by.entries()]
    .filter(([, slugs]) => slugs.length > 1)
    .map(([url, slugs]) => ({ url, count: slugs.length, slugs: slugs.sort() }))
    .sort((a, b) => b.count - a.count || a.url.localeCompare(b.url));
}

/** What each gap means, in the order they are tested. First match wins. */
export const GAPS = {
  'site-named': 'The record names the site it came from: recover by finding the page and matching the text',
  'personal-archive': "From Keith's own archive, so there is no web source to recover",
  'edition-only': 'The printed edition is named, but not where the text was taken from: research',
  unrecorded: 'Neither the source nor the edition is recorded: research',
};

/** Every way a record names a site, and the host its pages live on. */
const SITES = [
  [/\barchive\.org\b|\bInternet Archive\b/i, 'archive.org'],
  [/\bnewadvent\.org\b|\bNew Advent\b/i, 'newadvent.org'],
  [/\bccel\.org\b|\bCCEL\b|\bChristian Classics Ethereal Library\b/i, 'ccel.org'],
  [/\bgutenberg\.org\b|\bProject Gutenberg\b/i, 'gutenberg.org'],
  [/\bwikisource\.org\b|\bWikisource\b/i, 'wikisource.org'],
  [/\bprojectwittenberg\.org\b|\bProject Wittenberg\b/i, 'projectwittenberg.org'],
  [/\banglicanhistory\.org\b|\bProject Canterbury\b/i, 'anglicanhistory.org'],
  [/\bandrewjacobs\.org\b/i, 'andrewjacobs.org'],
];

/** "Checked against the CCEL text" says what a text was compared with, not where it came from. */
const COMPARISON = /\b(?:checked|compared|matched|verified)\s+(?:against|with|to)\b.*?(?=[.;](?:\s|$)|$)/gims;
const withoutComparisons = (text) => String(text ?? '').replace(COMPARISON, '');

const bareHost = (h) => h.toLowerCase().replace(/^www\./, '');

/** The hosts a piece of text names, by site name or by full URL. */
export function namedHosts(text) {
  const t = String(text ?? '');
  const hosts = SITES.filter(([re]) => re.test(t)).map(([, host]) => host);
  for (const [, h] of t.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) hosts.push(bareHost(h));
  return [...new Set(hosts)];
}

/** Does `host` belong to `site`? en.wikisource.org is wikisource.org; notccel.org is not ccel.org. */
const onSite = (host, site) => bareHost(host) === site || bareHost(host).endsWith(`.${site}`);

/** The item an Archive.org address or mention points at, or null. */
export function archiveItem(text) {
  return String(text ?? '').match(/\barchive\.org\/(?:details|download|stream)\/([A-Za-z0-9._-]*[A-Za-z0-9])/i)?.[1] ?? null;
}

const ARCHIVE = /earlier version of The Stromata|personal archive folder/i;

/**
 * Which kind of gap a text with no source_url is. Only source_attribution and
 * provenance_notes can name the source: translation_notes mention sites as
 * things the text was compared WITH, which is not where it came from.
 */
export function classifyGap(row) {
  if (!blank(row.source_url)) return null;
  const record = `${withoutComparisons(row.source_attribution)}\n${withoutComparisons(row.provenance_notes)}`;
  if (namedHosts(record).length) return 'site-named';
  if (ARCHIVE.test(record)) return 'personal-archive';
  return blank(row.source_attribution) ? 'unrecorded' : 'edition-only';
}

const SHINGLE = 6;
/** Below this share of the text found on the page, it is not the same text. */
export const MIN_MATCH = 0.9;
/** A scan's OCR loses words, so it can only be held to a lower mark. */
export const MIN_MATCH_OCR = 0.6;

/** Words for matching. `ocr` also mends line-end hyphens and folds the long s, which scans read as f. */
function words(text, ocr) {
  let t = String(text ?? '').replace(/\[\^[^\]]+\]:?/g, ' ').replace(/\]\([^)]*\)/g, '] ');
  if (ocr) t = t.replace(/-\s*\n\s*/g, '');
  const n = normaliseForMatch(t);
  const folded = ocr ? n.replace(/s/g, 'f') : n;
  return folded ? folded.split(' ') : [];
}

/** Share (0 to 1) of the text's six-word runs that appear on the page. */
export function textMatch(body, page, { ocr = false } = {}) {
  const b = words(body, ocr);
  const p = words(page, ocr);
  if (b.length < SHINGLE || p.length < SHINGLE) return 0;
  const runs = (w) => w.slice(0, w.length - SHINGLE + 1).map((_, i) => w.slice(i, i + SHINGLE).join(' '));
  const onPage = new Set(runs(p));
  const all = runs(b);
  return all.filter((r) => onPage.has(r)).length / all.length;
}

const EVIDENCE_FIELDS = ['source_attribution', 'provenance_notes'];

/**
 * May this proposal be written? Returns { ok, why, match }.
 *
 * @param {object} entry { slug, source_url, evidence: { field, quote }, check_url?, ocr?: boolean }
 *   check_url: the plain text of the same Archive.org item, where source_url is a viewer page
 * @param {object|undefined} row   the text as the database holds it, body included
 * @param {string} page            the readable text of the page
 */
export function checkProposal(entry, row, page) {
  const no = (why, match = null) => ({ ok: false, why, match });
  if (!row) return no('no published text has this slug');
  if (!blank(row.source_url)) return no(`already has a source_url (${row.source_url})`);
  let url;
  try { url = new URL(entry.source_url); } catch { return no('source_url is not a URL'); }
  if (url.protocol !== 'https:') return no('source_url is not https');
  const { field, quote } = entry.evidence ?? {};
  if (!EVIDENCE_FIELDS.includes(field)) return no(`evidence must come from ${EVIDENCE_FIELDS.join(' or ')}`);
  const sites = namedHosts(quote);
  if (!sites.length) return no('the quoted evidence names no site');
  if (!sites.some((s) => onSite(url.hostname, s))) return no(`the record names ${sites.join(', ')}, not ${url.hostname}`);
  const item = archiveItem(entry.source_url);
  const quotedItem = archiveItem(quote);
  if (quotedItem && item !== quotedItem) return no(`the record names the Archive.org item ${quotedItem}, not ${item}`);
  if (entry.check_url && (!item || archiveItem(entry.check_url) !== item)) {
    return no('check_url must be the same Archive.org item as source_url');
  }
  if (!String(row[field] ?? '').includes(quote)) return no(`the quoted evidence is not in this text's ${field}`);
  if (!withoutComparisons(row[field]).includes(quote)) return no('the quoted evidence says what the text was compared with, not where it came from');
  const match = textMatch(row.body, page, { ocr: entry.ocr });
  const min = entry.ocr ? MIN_MATCH_OCR : MIN_MATCH;
  if (match < min) return no(`only ${(match * 100).toFixed(1)}% of the text is on that page (needs ${min * 100}%)`, match);
  return { ok: true, why: 'the record names the site and the page holds the text', match };
}
