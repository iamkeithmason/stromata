#!/usr/bin/env node
/**
 * provenance-coverage.mjs — how complete is the provenance of the published
 * texts, and a guarded backfill of the source_urls that can be recovered.
 *
 * Usage:
 *   node scripts/provenance-coverage.mjs              # print field-by-field coverage and the gaps
 *   node scripts/provenance-coverage.mjs --out        # also write outputs/provenance-audit/<today>.md
 *   node scripts/provenance-coverage.mjs --backfill   # check each proposal in source-urls.json (dry run)
 *   node scripts/provenance-coverage.mjs --backfill --write   # store those that pass
 *   node scripts/provenance-coverage.mjs --correct    # check each replacement in source-url-corrections.json (dry run)
 *   node scripts/provenance-coverage.mjs --correct --write    # store those that pass
 *   --slug=<slug>   limit the backfill or the correction to one text
 *
 * Proposals live in outputs/provenance-audit/source-urls.json, written by hand.
 * One is stored only if there is evidence of the site (the text's own record or a
 * committed pipeline file, quoted word for word, or the site's own rewording), the
 * page holds the text, and source_url is still empty. Nothing else on the row is
 * touched, and --backfill never replaces a source_url.
 * --correct replaces one only where several parts of a work share an address: the
 * new page must be on the same site and hold the text, and the old page must not.
 * The rules are scripts/lib/provenance-coverage.mjs, unit-tested.
 *
 * Reads with NEXT_PUBLIC_SUPABASE_ANON_KEY (published rows only). --write also
 * needs SUPABASE_SERVICE_ROLE_KEY, and edits published rows, so run it only with
 * Keith's approval.
 *
 * Meter: Supabase Egress. The report reads metadata columns only, under 1 MB. The
 * backfill reads the bodies of the texts it proposes for and no others (35 texts,
 * about 2.5 MB); the correction reads 326 bodies, about 15 MB (0.3% of a cycle), so
 * scope a recheck with --slug=. No log reads.
 */
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import { FIELDS, GAPS, coverage, missingByField, sharedUrls, classifyGap, checkProposal, checkCorrection } from './lib/provenance-coverage.mjs';
import { revalidateSite } from './lib/revalidate.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
const DIR = path.join(root, 'outputs', 'provenance-audit');

const args = process.argv.slice(2);
const has = (k) => args.includes(`--${k}`);
const onlySlug = args.find((a) => a.startsWith('--slug='))?.slice('--slug='.length);
const known = (a) => ['--out', '--backfill', '--correct', '--write'].includes(a) || a.startsWith('--slug=');

function client(keyName) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env[keyName];
  if (!url || !key) throw new Error(`Set NEXT_PUBLIC_SUPABASE_URL and ${keyName} (.env.local).`);
  return createClient(url, key, { auth: { persistSession: false } });
}

async function loadMetadata(db) {
  const rows = [];
  const size = 500;
  for (let from = 0; ; from += size) {
    const { data, error } = await db.from('texts').select(['slug', ...FIELDS].join(', '))
      .eq('published', true).order('slug').range(from, from + size - 1);
    if (error) throw new Error(`texts query failed: ${error.message}`);
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

function report(rows) {
  const today = new Date().toISOString().slice(0, 10);
  const gaps = Object.fromEntries(Object.keys(GAPS).map((k) => [k, []]));
  for (const r of rows) { const g = classifyGap(r); if (g) gaps[g].push(r.slug); }
  const shared = sharedUrls(rows);
  const out = [
    `# Published provenance coverage, ${today}`, '',
    `Written by \`node scripts/provenance-coverage.mjs --out\`. ${rows.length} published texts.`, '',
    '## Field by field', '',
    '| Field | Have it | Missing |', '|---|---|---|',
    ...coverage(rows).map((c) => `| \`${c.field}\` | ${c.have} (${c.percent.toFixed(1)}%) | ${c.missing} |`), '',
    '## Texts with no `source_url`, by what could fill it', '',
    ...Object.entries(gaps).flatMap(([k, slugs]) => [
      `### ${k}: ${slugs.length}`, '', `${GAPS[k]}.`, '', ...slugs.map((s) => `- \`${s}\``), '']),
    '## Texts missing another field', '',
    'Left empty until someone can say what belongs there. Nothing is filled in by guesswork.', '',
    ...missingByField(rows).flatMap((m) => [`### \`${m.field}\`: ${m.slugs.length}`, '', m.slugs.map((x) => `\`${x}\``).join(', '), '']),
    '## One `source_url` on several texts', '',
    'Right where a whole work sits at one address. Worth a look where the source has a page for each part.', '',
    '| Texts | `source_url` |', '|---|---|',
    ...shared.map((s) => `| ${s.count} | ${s.url} |`), '',
  ];
  return { text: out.join('\n'), file: path.join(DIR, `${today}.md`) };
}

/** The readable text of a page, or of a plain-text file. */
async function fetchPage(url) {
  const get = () => fetch(url, {
    headers: { 'user-agent': 'provenance-coverage/1.0' }, signal: AbortSignal.timeout(30000),
  });
  let res = await get();
  for (let tries = 1; res.status === 429 && tries < 4; tries++) { // asked to slow down
    await new Promise((r) => setTimeout(r, tries * 5000));
    res = await get();
  }
  if (!res.ok) throw new Error(`answered ${res.status}`);
  const raw = await res.text();
  if (!/html/i.test(res.headers.get('content-type') ?? '')) return raw;
  const $ = cheerio.load(raw);
  $('script, style, .pagenum').remove();
  $('p, br, div, h1, h2, h3, h4, li').after(' ');
  return $('body').text();
}

const pages = new Map();
/** fetchPage, once per address. */
const page = (url) => pages.get(url) ?? pages.set(url, fetchPage(url)).get(url);

/** Runs `fn` over the items, a few at a time: these are other people's servers. */
async function gently(items, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}

async function loadBodies(db, slugs) {
  const rows = [];
  for (let i = 0; i < slugs.length; i += 40) {
    const { data, error } = await db.from('texts')
      .select('id, slug, body, source_url, source_attribution, provenance_notes')
      .eq('published', true).in('slug', slugs.slice(i, i + 40));
    if (error) throw new Error(`texts query failed: ${error.message}`);
    rows.push(...data);
  }
  return new Map(rows.map((r) => [r.slug, r]));
}

/** What evidence rests on: a committed file, or the edition as printed. */
async function evidenceSources({ record, printed_url: printedUrl } = {}) {
  if (printedUrl) return { printed: await page(printedUrl) };
  if (record && !record.includes('..')) return { record: fs.readFileSync(path.join(root, record), 'utf8') };
  return {};
}

const proposalCheck = async (entry, row) => {
  const held = await page(entry.source_url); // fetched even with a check_url: it is what gets stored
  return checkProposal(entry, row, entry.check_url ? await page(entry.check_url) : held, await evidenceSources(entry.evidence));
};
const correctionCheck = async (entry, row) =>
  checkCorrection({ from: entry.from, to: entry.source_url }, row, await page(entry.from), await page(entry.source_url));

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));
const proposals = () => readJson('source-urls.json').entries;
const corrections = () => readJson('source-url-corrections.json').works
  .flatMap((w) => Object.entries(w.texts).map(([slug, url]) => ({ slug, from: w.from, source_url: url })));

async function apply(db, entries, check) {
  const chosen = entries.filter((e) => onlySlug === undefined || e.slug === onlySlug);
  if (!chosen.length) throw new Error(onlySlug !== undefined ? `No proposal for ${onlySlug}.` : 'No proposals.');
  const bySlug = await loadBodies(db, chosen.map((e) => e.slug));
  const checked = await gently(chosen, async (entry) => {
    const row = bySlug.get(entry.slug);
    try { return { entry, row, verdict: await check(entry, row) }; }
    catch (e) { return { entry, row, verdict: { ok: false, why: `could not check it: ${e.message}`, match: null } }; }
  });
  for (const { entry, verdict } of checked) {
    const pct = verdict.match === null ? '     -' : `${(verdict.match * 100).toFixed(1)}%`.padStart(6);
    console.log(`${verdict.ok ? 'pass  ' : 'REFUSE'} ${pct}  ${entry.slug}\n               ${entry.source_url}${verdict.ok ? '' : `\n               ${verdict.why}`}`);
  }
  const passed = checked.filter((c) => c.verdict.ok);
  const refused = checked.length - passed.length;
  console.log(`\n${passed.length} pass, ${refused} refused.`);
  if (refused) process.exitCode = 1;
  if (!has('write')) { console.log('Dry run: nothing written. Add --write to store the ones that pass.'); return; }

  const admin = client('SUPABASE_SERVICE_ROLE_KEY');
  const written = [];
  for (const { entry, row } of passed) {
    // What the check saw is repeated in the write itself, so an edit made since the read wins.
    const update = admin.from('texts').update({ source_url: entry.source_url }).eq('id', row.id).eq('published', true);
    const { data: done, error: err } = await (entry.from
      ? update.eq('source_url', entry.from) : update.or('source_url.is.null,source_url.eq.')).select('slug');
    if (err) { console.error(`✗ ${entry.slug}: ${err.message}`); process.exitCode = 1; }
    else if (!done.length) { console.error(`✗ ${entry.slug}: not written, the row changed since it was read`); process.exitCode = 1; }
    else written.push(entry.slug);
  }
  console.log(`Wrote ${written.length} source_url(s).`);
  await revalidateSite({ texts: written });
}

async function main() {
  const odd = args.filter((a) => !known(a));
  if (odd.length) throw new Error(`Unknown option: ${odd.join(' ')}`);
  if (onlySlug === '') throw new Error('--slug= needs a slug.');
  if (has('backfill') && has('correct')) throw new Error('Run --backfill and --correct separately.');
  if (has('write') && !has('backfill') && !has('correct')) throw new Error('--write only applies to --backfill or --correct.');
  const db = client('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (has('backfill')) return apply(db, proposals(), proposalCheck);
  if (has('correct')) return apply(db, corrections(), correctionCheck);
  const { text, file } = report(await loadMetadata(db));
  console.log(text);
  if (has('out')) { fs.writeFileSync(file, text); console.log(`Wrote ${path.relative(root, file)}`); }
}

main().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
