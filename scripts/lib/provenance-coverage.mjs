/**
 * provenance-coverage.mjs — the judgement half of scripts/provenance-coverage.mjs.
 *
 * Pure, unit-tested. Three questions:
 *   1. coverage(rows)        how many published texts carry each provenance field?
 *   2. classifyGap(row)      for a text with no source_url, what would fill it?
 *   3. checkProposal(…)      may this proposed source_url be written?
 *   4. checkCorrection(…)    may an address shared by several texts be replaced?
 *
 * The rule behind the third: a source is RECOVERED, never inferred. A proposal
 * needs evidence of the site AND the page to hold the text itself. Evidence is
 * one of three things: the text's own record naming the site, a committed
 * pipeline record naming it (both quoted word for word), or the text following
 * wording that is the site's own and not the printed edition's. Naming an
 * edition is not naming a source: an NPNF translation found on New Advent may
 * have been taken from somewhere else.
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

/** For each field but source_url, which the gaps cover in detail: the texts that lack it. */
export function missingByField(rows) {
  return FIELDS.filter((f) => f !== 'source_url')
    .map((field) => ({ field, slugs: rows.filter((r) => blank(r[field])).map((r) => r.slug) }))
    .filter((m) => m.slugs.length);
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
  // Footnotes go first: translators' notes restored from another copy are not the text.
  let t = String(text ?? '').replace(/^\[\^[^\]]+\]:.*(?:\n[ \t]+\S.*)*/gm, ' ').replace(/\[\^[^\]]+\]/g, ' ').replace(/\]\([^)]*\)/g, '] ');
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

/** Fewer runs than this in the site's own wording could be chance. */
export const MIN_SITE_RUNS = 200;
/** At most this many of the print's own runs per run of the site's (a header restored from the print leaves a few). */
const MAX_PRINT_SHARE = 0.02;

/**
 * Does the text follow the site's revision of an edition, or the edition as printed?
 * New Advent revises the ANF and NPNF translations ("thou" to "you", references
 * moved into the line), so its wording marks a text as taken from there.
 * Counts the text's six-word runs found on only one of the two.
 */
export function siteWording(body, page, printed) {
  const runs = (t) => { const w = words(t, false); return w.slice(0, Math.max(0, w.length - SHINGLE + 1)).map((_, i) => w.slice(i, i + SHINGLE).join(' ')); };
  const onPage = new Set(runs(page));
  const inPrint = new Set(runs(printed));
  const all = runs(body);
  const site = all.filter((r) => onPage.has(r) && !inPrint.has(r)).length;
  const print = all.filter((r) => inPrint.has(r) && !onPage.has(r)).length;
  return { site, print, ok: inPrint.size > 0 && site >= MIN_SITE_RUNS && print <= site * MAX_PRINT_SHARE };
}

/** Pipeline records are committed files the pipeline or its operator wrote at the time. */
const PIPELINE_RECORD = /^(?:CHANGELOG\.md|scripts\/ingestion\/(?:run-log|output)\/(?!.*\.\.)[\w./-]+\.md)$/;

/** Checks the evidence. Returns why it fails, or null. */
function evidenceFault(evidence, url, row, page, { record, printed }) {
  const ev = evidence ?? {};
  if (ev.printed_url) {
    const w = siteWording(row.body, page, printed ?? '');
    return w.ok ? null : `the wording does not single out this site (${w.site} runs are only on it, ${w.print} only in print)`;
  }
  if (ev.record !== undefined) {
    if (!PIPELINE_RECORD.test(ev.record)) return 'the record must be a committed pipeline file or the CHANGELOG';
    const flat = (t) => String(t ?? '').replace(/\s+/g, ' ');
    if (!flat(ev.quote).trim() || !flat(record).includes(flat(ev.quote))) return `the quoted evidence is not in ${ev.record}`;
  } else if (!EVIDENCE_FIELDS.includes(ev.field)) return `evidence must come from ${EVIDENCE_FIELDS.join(' or ')}`;
  const sites = namedHosts(ev.quote);
  if (!sites.length) return 'the quoted evidence names no site';
  if (!sites.some((s) => onSite(url.hostname, s))) return `the record names ${sites.join(', ')}, not ${url.hostname}`;
  const item = archiveItem(url.href);
  const quotedItem = archiveItem(ev.quote);
  if (quotedItem && item !== quotedItem) return `the record names the Archive.org item ${quotedItem}, not ${item}`;
  if (ev.record !== undefined) return null;
  if (!String(row[ev.field] ?? '').includes(ev.quote)) return `the quoted evidence is not in this text's ${ev.field}`;
  if (!withoutComparisons(row[ev.field]).includes(ev.quote)) return 'the quoted evidence says what the text was compared with, not where it came from';
  return null;
}

/**
 * May this proposal be written? Returns { ok, why, match }.
 *
 * @param {object} entry { slug, source_url, evidence, check_url?, ocr?: boolean }
 *   evidence: { field, quote } from the text's row, { record, quote } from a committed
 *     pipeline file, or { printed_url } for the edition as printed, unrevised
 *   check_url: the plain text of the same Archive.org item, where source_url is a viewer page
 * @param {object|undefined} row   the text as the database holds it, body included
 * @param {string} page            the readable text of the page
 * @param {{record?: string, printed?: string}} [sources]  the contents of evidence.record / evidence.printed_url
 */
export function checkProposal(entry, row, page, sources = {}) {
  const no = (why, match = null) => ({ ok: false, why, match });
  if (!row) return no('no published text has this slug');
  if (!blank(row.source_url)) return no(`already has a source_url (${row.source_url})`);
  let url;
  try { url = new URL(entry.source_url); } catch { return no('source_url is not a URL'); }
  if (url.protocol !== 'https:') return no('source_url is not https');
  const item = archiveItem(entry.source_url);
  if (entry.check_url && (!item || archiveItem(entry.check_url) !== item)) {
    return no('check_url must be the same Archive.org item as source_url');
  }
  const fault = evidenceFault(entry.evidence, url, row, page, sources);
  if (fault) return no(fault);
  const match = textMatch(row.body, page, { ocr: entry.ocr });
  const min = entry.ocr ? MIN_MATCH_OCR : MIN_MATCH;
  if (match < min) return no(`only ${(match * 100).toFixed(1)}% of the text is on that page (needs ${min * 100}%)`, match);
  return { ok: true, why: 'the evidence holds and the page holds the text', match };
}

/** An address is only wrong for a text if its page holds less than this share of it. */
export const MAX_OLD_MATCH = 0.5;

/**
 * May `to` replace the source_url `from` on this text? For works split across
 * pages where every part was given the work's index or its first page. The site
 * is already recorded, so the only claim is which of its pages holds the text:
 * same site, the new page holds it and the old one does not.
 */
export function checkCorrection({ from, to }, row, oldPage, newPage) {
  const no = (why, match = null) => ({ ok: false, why, match });
  if (!row) return no('no published text has this slug');
  if (row.source_url !== from) return no(`source_url is now ${row.source_url || 'empty'}, not the address this replaces`);
  let a; let b;
  try { a = new URL(from); b = new URL(to); } catch { return no('not a URL'); }
  if (b.protocol !== 'https:') return no('the new address is not https');
  if (bareHost(a.hostname) !== bareHost(b.hostname)) return no('the new address is on another site');
  const match = textMatch(row.body, newPage);
  if (match < MIN_MATCH) return no(`only ${(match * 100).toFixed(1)}% of the text is on the new page (needs ${MIN_MATCH * 100}%)`, match);
  const old = textMatch(row.body, oldPage);
  if (old >= MAX_OLD_MATCH) return no(`the present page already holds ${(old * 100).toFixed(1)}% of the text`, match);
  return { ok: true, why: 'the new page holds the text and the old one does not', match };
}
