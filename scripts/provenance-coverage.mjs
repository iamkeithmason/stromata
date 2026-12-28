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
 *   --slug=<slug>   limit the backfill to one proposal
 *
 * Proposals live in outputs/provenance-audit/source-urls.json, written by hand.
 * One is stored only if the text's own record names the site (quoted word for
 * word), the page holds the text, and source_url is still empty. Nothing else on
 * the row is touched, and an existing source_url is never replaced.
 * The rules are scripts/lib/provenance-coverage.mjs, unit-tested.
 *
 * Reads with NEXT_PUBLIC_SUPABASE_ANON_KEY (published rows only). --write also
 * needs SUPABASE_SERVICE_ROLE_KEY, and edits published rows, so run it only with
 * Keith's approval.
 *
 * Meter: Supabase Egress. The report reads metadata columns only, under 1 MB. The
 * backfill reads the bodies of the texts it proposes for and no others (14 texts,
 * about 0.4 MB). No log reads.
 */
import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import { FIELDS, GAPS, coverage, sharedUrls, classifyGap, checkProposal } from './lib/provenance-coverage.mjs';
import { revalidateSite } from './lib/revalidate.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env.local'), quiet: true });
const DIR = path.join(root, 'outputs', 'provenance-audit');

const args = process.argv.slice(2);
const has = (k) => args.includes(`--${k}`);
const onlySlug = args.find((a) => a.startsWith('--slug='))?.slice('--slug='.length);
const known = (a) => ['--out', '--backfill', '--write'].includes(a) || a.startsWith('--slug=');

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
  if (res.status === 429) { // asked to slow down: wait once, then give up
    await new Promise((r) => setTimeout(r, 15000));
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

async function backfill(db) {
  const { entries } = JSON.parse(fs.readFileSync(path.join(DIR, 'source-urls.json'), 'utf8'));
  const chosen = entries.filter((e) => onlySlug === undefined || e.slug === onlySlug);
  if (!chosen.length) throw new Error(onlySlug !== undefined ? `No proposal for ${onlySlug}.` : 'No proposals.');
  const { data, error } = await db.from('texts')
    .select('id, slug, body, source_url, source_attribution, provenance_notes')
    .eq('published', true).in('slug', chosen.map((e) => e.slug));
  if (error) throw new Error(`texts query failed: ${error.message}`);
  const bySlug = new Map(data.map((r) => [r.slug, r]));

  const passed = [];
  let refused = 0;
  for (const entry of chosen) {
    const row = bySlug.get(entry.slug);
    let verdict;
    // One page at a time: these are other people's servers.
    try {
      const page = await fetchPage(entry.source_url); // fetched even with a check_url: it is what gets stored
      verdict = checkProposal(entry, row, entry.check_url ? await fetchPage(entry.check_url) : page);
    }
    catch (e) { verdict = { ok: false, why: `could not read the page: ${e.message}`, match: null }; }
    const pct = verdict.match === null ? '     -' : `${(verdict.match * 100).toFixed(1)}%`.padStart(6);
    console.log(`${verdict.ok ? 'pass  ' : 'REFUSE'} ${pct}  ${entry.slug}\n               ${entry.source_url}${verdict.ok ? '' : `\n               ${verdict.why}`}`);
    if (verdict.ok) passed.push({ id: row.id, slug: entry.slug, source_url: entry.source_url });
    else refused++;
  }
  console.log(`\n${passed.length} pass, ${refused} refused.`);
  if (refused) process.exitCode = 1;
  if (!has('write')) { console.log('Dry run: nothing written. Add --write to store the ones that pass.'); return; }

  const admin = client('SUPABASE_SERVICE_ROLE_KEY');
  const written = [];
  for (const p of passed) {
    // The empty check is repeated in the write itself, so an edit made since the read wins.
    const { data: done, error: err } = await admin.from('texts').update({ source_url: p.source_url })
      .eq('id', p.id).eq('published', true).or('source_url.is.null,source_url.eq.').select('slug');
    if (err) { console.error(`✗ ${p.slug}: ${err.message}`); process.exitCode = 1; }
    else if (!done.length) { console.error(`✗ ${p.slug}: not written, the row changed since it was read`); process.exitCode = 1; }
    else written.push(p.slug);
  }
  console.log(`Wrote ${written.length} source_url(s).`);
  await revalidateSite({ texts: written });
}

async function main() {
  const odd = args.filter((a) => !known(a));
  if (odd.length) throw new Error(`Unknown option: ${odd.join(' ')}`);
  if (onlySlug === '') throw new Error('--slug= needs a slug.');
  if (has('write') && !has('backfill')) throw new Error('--write only applies to --backfill.');
  const db = client('NEXT_PUBLIC_SUPABASE_ANON_KEY');
  if (has('backfill')) return backfill(db);
  const { text, file } = report(await loadMetadata(db));
  console.log(text);
  if (has('out')) { fs.writeFileSync(file, text); console.log(`Wrote ${path.relative(root, file)}`); }
}

main().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
