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

const SITE = /https?:\/\/|\b(?:archive\.org|newadvent\.org|ccel\.org|gutenberg\.org|wikisource\.org|anglicanhistory\.org)\b|\bNew Advent\b|\bWikisource\b|\bProject (?:Gutenberg|Wittenberg)\b/i;
const ARCHIVE = /earlier version of The Stromata|personal archive folder/i;

/**
 * Which kind of gap a text with no source_url is. Only source_attribution and
 * provenance_notes can name the source: translation_notes mention sites as
 * things the text was compared WITH, which is not where it came from.
 */
export function classifyGap(row) {
  if (!blank(row.source_url)) return null;
  const record = `${row.source_attribution ?? ''}\n${row.provenance_notes ?? ''}`;
  if (SITE.test(record)) return 'site-named';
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
 * @param {object} entry { slug, source_url, evidence: { field, quote }, ocr?: boolean }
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
  if (blank(quote) || !SITE.test(quote)) return no('the quoted evidence names no site');
  if (!String(row[field] ?? '').includes(quote)) return no(`the quoted evidence is not in this text's ${field}`);
  const match = textMatch(row.body, page, { ocr: entry.ocr });
  const min = entry.ocr ? MIN_MATCH_OCR : MIN_MATCH;
  if (match < min) return no(`only ${(match * 100).toFixed(1)}% of the text is on that page (needs ${min * 100}%)`, match);
  return { ok: true, why: 'the record names the site and the page holds the text', match };
}
