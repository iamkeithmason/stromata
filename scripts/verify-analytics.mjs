#!/usr/bin/env node
/**
 * verify-analytics.mjs — observe the wire, don't trust the JSX.
 *
 * "An analytics change is not done when the attribute is in the JSX. It is done
 * when you have observed the outgoing request carrying the expected payload."
 * (CLAUDE.md). That rule was previously a manual browser-console ritual, which
 * is why the seasonal panel shipped a four-week engagement test with a missing
 * property and nobody noticed. This turns it into a command.
 *
 * It drives a real browser over a real deployment, intercepts every request to
 * Umami's collection endpoint, records the payload, and then ABORTS it — so a
 * verification run never lands a single synthetic event in the real dataset.
 * The tracker script itself is let through: blocking it would leave
 * `window.umami` undefined and every check would "pass" by firing nothing.
 *
 * Usage
 *   node scripts/verify-analytics.mjs --url=https://<preview>.vercel.app
 *   node scripts/verify-analytics.mjs --prod            # production, opt-in
 *   node scripts/verify-analytics.mjs --url=… --only=text-session-depth,theme-click
 *   node scripts/verify-analytics.mjs --url=… --headed --verbose
 *
 * Exit code is 0 only when nothing failed, so it can gate a deploy.
 *
 * Needs a Chromium: `npx playwright install chromium` once. In a sandbox with a
 * preinstalled browser, point at it with --browser-path= or CHROMIUM_PATH.
 *
 * A Vercel preview with Deployment Protection turned on answers 302 to
 * vercel.com/sso-api for every request, so the sweep sees a login page instead
 * of the site. Pass the project's automation bypass secret with
 * --bypass-token=… (or VERCEL_AUTOMATION_BYPASS_SECRET in the environment) and
 * every request carries the x-vercel-protection-bypass header. Find it under
 * Vercel → Project → Settings → Deployment Protection → Protection Bypass for
 * Automation.
 *
 * Behind a TLS-inspecting proxy (CI sandboxes, some corporate networks) Chromium
 * will not trust the re-signed certificate and every page load fails with
 * ERR_CERT_AUTHORITY_INVALID. `--via-node` then routes each request through
 * Playwright's own Node-side stack, which reads the usual Node CA configuration
 * (NODE_EXTRA_CA_CERTS). Certificates are still verified — just by Node rather
 * than by Chromium. The page, its scripts and the tracker are the real ones.
 */

import { chromium } from 'playwright';
import {
  isUmamiCollect,
  parseBeacon,
  checkProps,
  pickEvent,
  formatTable,
  summarise,
  SLUG,
  READ_NEXT_PICK,
  isVercelCheckpoint,
  describeMissing,
} from './lib/wire-check.mjs';

// ───────────────────────────── arguments ─────────────────────────────

const PROD = 'https://www.thestromata.com';

const flags = {};
for (const a of process.argv.slice(2)) {
  const m = /^--([^=]+)(?:=(.*))?$/.exec(a);
  if (m) flags[m[1]] = m[2] === undefined ? true : m[2];
}

function die(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(2);
}

let BASE = (flags.url || '').replace(/\/$/, '');
if (!BASE && flags.prod) BASE = PROD;
if (!BASE) {
  die(
    'Give a target: --url=https://<preview>.vercel.app\n' +
      '  Production needs the explicit --prod flag (or --url plus --prod to confirm).'
  );
}
if (BASE.startsWith(PROD) && !flags.prod) {
  die('That is production. Pass --prod as well if you mean it (beacons are aborted either way).');
}

const ONLY = flags.only ? new Set(String(flags.only).split(',').map((s) => s.trim())) : null;
const VERBOSE = Boolean(flags.verbose);
const TIMEOUT = Number(flags.timeout) || 8000;
const BROWSER_PATH = flags['browser-path'] || process.env.CHROMIUM_PATH || undefined;
const VIA_NODE = Boolean(flags['via-node']);
const BYPASS_TOKEN = flags['bypass-token'] || process.env.VERCEL_AUTOMATION_BYPASS_SECRET || '';
/** Sent on every request when a bypass secret is supplied; empty otherwise. */
const BYPASS_HEADERS = BYPASS_TOKEN
  ? { 'x-vercel-protection-bypass': BYPASS_TOKEN, 'x-vercel-set-bypass-cookie': 'true' }
  : {};

const log = (...a) => VERBOSE && console.log('   ', ...a);

// ───────────────────────────── harness ─────────────────────────────

/** Every named event seen since the last reset. */
const captured = [];
let blockedCount = 0;

async function installInterceptor(context) {
  // Registered first, so the specific routes below take priority (Playwright
  // gives precedence to the most recently added matching route).
  if (VIA_NODE) {
    await context.route('**/*', async (route) => {
      try {
        // The timeout is explicit and generous ON PURPOSE. route.fetch()
        // otherwise inherits the context default — which is the per-CHECK
        // timeout, a few seconds — and proxying a document through Node is far
        // slower than the browser fetching it directly. /texts (222 entries,
        // ~300KB) takes 7-13s this way, so it was intermittently exceeding the
        // check timeout; the handler then aborted, and the page load surfaced
        // as net::ERR_FAILED. That looks exactly like a site or instrumentation
        // failure and is neither.
        await route.fulfill({ response: await route.fetch({ maxRedirects: 5, timeout: 60000 }) });
      } catch {
        // The context is torn down at the end of the run while requests are
        // still in flight; nothing useful to do but drop them.
        await route.abort().catch(() => {});
      }
    });
  }

  // Record and abort every Umami collection request. Abort, not fulfil: a 200
  // would be a lie the tracker might act on, and abort is the strongest
  // guarantee that nothing reaches the real dataset. The tracker swallows the
  // failed send, so the page under test behaves as a reader's would.
  await context.route(
    (url) => isUmamiCollect(typeof url === 'string' ? url : url.toString()),
    async (route) => {
      blockedCount += 1;
      const event = parseBeacon(route.request().postData());
      if (event) {
        captured.push(event);
        log(`beacon  ${event.name}  ${JSON.stringify(event.data)}`);
      }
      await route.abort();
    }
  );

  // Downloads are <a href> to route handlers that return a file. We want the
  // click event, not the file, so abort the transfer.
  await context.route('**/download/**', (route) => route.abort());
  // The email signup posts to Kit. Abort it, so a verification run never
  // subscribes a test address to the real list.
  await context.route(/^https:\/\/([a-z0-9-]+\.)*(kit|convertkit)\.com\//, (route) => route.abort());
  // "Print / Save as PDF" calls window.print(). The click is what we check, not
  // the dialog, so no page under test ever opens one.
  await context.addInitScript(() => {
    window.print = () => {};
  });
}

function reset() {
  captured.length = 0;
}

/**
 * Poll the recorder for a named event. Returns the event or null.
 *
 * With `expected`, keep polling until an event of the name passes it, and only
 * at the deadline settle for the first of the name (see pickEvent): a
 * navigating click can record the landing page's own event of the same name
 * first.
 */
async function waitForEvent(name, { timeout = TIMEOUT, expected, onPath } = {}) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const { event, ok } = pickEvent(captured, name, expected, { onPath });
    if (event && (ok || !expected)) return event;
    if (Date.now() > deadline) return event;
    await new Promise((r) => setTimeout(r, 100));
  }
}

/**
 * Navigate, retrying once on a transport failure.
 *
 * A page that fails to arrive is not evidence about the attribute we came to
 * check, and a check that goes red for reasons of its own teaches readers to
 * ignore red. The /texts index — 222 entries, ~300KB — intermittently returned
 * ERR_FAILED while curl fetched it fine and three successive loads in isolation
 * all succeeded, so one retry is the difference between a real signal and a
 * flaky one. A second failure is reported as a failure.
 */
async function gotoOnce(page, url) {
  try {
    return await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  } catch (first) {
    log(`load failed, retrying once: ${url} — ${String(first.message).split('\n')[0]}`);
    await page.waitForTimeout(1500);
    return await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  }
}

/** HTTP status of each page's main document, for describing an absence. */
const docStatus = new WeakMap();

/** Open a URL in a FRESH TAB — a fresh tab is a fresh sessionStorage. */
async function open(context, path) {
  const page = await context.newPage();
  const res = await gotoOnce(page, BASE + path);
  docStatus.set(page, res ? res.status() : null);
  // Before the tracker check, whose message would otherwise blame Deployment
  // Protection for what is really Vercel's bot checkpoint.
  if (isVercelCheckpoint(await page.title().catch(() => ''))) {
    throw new Error(
      `${path} served Vercel's bot checkpoint, not the site. Not to be bypassed ` +
        '(CLAUDE.md): run from a home connection, or against a local build with --url.'
    );
  }
  await ensureTracker(page);
  return page;
}

/**
 * A control that every text page renders, absent from this one. That is a
 * regression or a page that never arrived, never "not applicable here", so it
 * FAILS with what the browser was looking at. A skip here is how the reader
 * settings row sat unexamined (2 Nov 2026).
 */
async function failMissing(page, event, label, what) {
  const detail = describeMissing(what, {
    path: new URL(page.url()).pathname,
    status: docStatus.get(page) ?? null,
    title: await page.title().catch(() => ''),
  });
  row(event, label, 'fail', detail);
}

/**
 * The absence trap: "no event appeared" is ambiguous between broken code and a
 * tracker that never loaded. Refuse to report anything until the tracker is up.
 */
async function ensureTracker(page) {
  await page
    .waitForFunction(() => typeof window.umami !== 'undefined', null, { timeout: 15000 })
    .catch(() => {
      throw new Error(
        'window.umami never appeared — the tracker script did not load on this target. ' +
          'Every check would pass by firing nothing, so the run is stopped instead.' +
          (BYPASS_TOKEN
            ? ''
            : '\nIf this is a Vercel preview with Deployment Protection on, it is serving a ' +
              'login page: pass --bypass-token=<automation bypass secret>.')
      );
    });
}

/**
 * `null` in an expectation means "must be present, value not pinned here".
 * checkProps spells that `true`; this keeps the call sites readable.
 */
function normaliseExpect(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === null ? true : v]));
}

const rows = [];
const row = (event, name, status, detail) => rows.push({ event, case: name, status, detail });

/**
 * Do `action`, then assert the named event arrived carrying `expect`.
 *
 * `actions` may hold more than one way of triggering the same event; they are
 * tried in order until one passes. Driving a click without losing the beacon to
 * a navigation is genuinely awkward — neutralising the link works for most
 * elements and not for a few (a stretched next/link overlay, say) — and a check
 * that fails intermittently because of the harness teaches readers to ignore
 * red. Only the last outcome is recorded.
 */
async function expectEvent({ event, case: label, expect, action, actions, onPath }) {
  const wanted = normaliseExpect(expect);
  const attempts = actions ?? [action];
  let outcome;

  for (const [i, attempt] of attempts.entries()) {
    reset();
    try {
      await attempt();
    } catch (err) {
      outcome = ['fail', `action failed: ${String(err.message || err).slice(0, 90)}`];
      continue;
    }
    const hit = await waitForEvent(event, { expected: wanted, onPath });
    const { ok, problems } = checkProps(hit, wanted);
    if (ok) {
      outcome = ['pass', JSON.stringify(hit.data) + (i > 0 ? ' (on retry)' : '')];
      break;
    }
    const others = [...new Set(captured.filter((e) => e.name !== event).map((e) => e.name))];
    const extra = !hit && others.length ? ` (saw: ${others.join(', ')})` : '';
    outcome = ['fail', problems.join('; ') + extra];
  }
  row(event, label, ...outcome);
}

/** Assert that NO event of this name arrives — used for the once-per-session rule. */
async function expectNoEvent({ event, case: label, action, timeout = 2500 }) {
  reset();
  await action();
  const hit = await waitForEvent(event, { timeout });
  if (hit) row(event, label, 'fail', `fired again with ${JSON.stringify(hit.data)}`);
  else row(event, label, 'pass', 'silent, as it should be');
}

// ───────────────────────────── discovery ─────────────────────────────

/**
 * The site has no index page for themes, eras, traditions or collections, so
 * the sitemap is the discovery source — it is generated from the database and
 * therefore lists exactly the pages that currently have content.
 */
async function loadSitemap() {
  const res = await fetch(`${BASE}/sitemap.xml`, { headers: BYPASS_HEADERS });
  if (!res.ok) die(`GET ${BASE}/sitemap.xml -> HTTP ${res.status}. Is the target deployed?`);
  const xml = await res.text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].replace(/^https?:\/\/[^/]+/, ''))
    .filter(Boolean);
  const bucket = (prefix) => paths.filter((p) => p.startsWith(prefix) && p !== prefix);
  return {
    texts: bucket('/texts/'),
    authors: bucket('/authors/'),
    collections: bucket('/collections/'),
    themes: bucket('/themes/'),
    eras: bucket('/eras/'),
    traditions: bucket('/traditions/'),
    locations: bucket('/locations/'),
  };
}

/**
 * Visit candidate pages until one carries `selector`, and return that page.
 * Bounded, because a surface that exists on no page at all is a finding, not a
 * reason to crawl 219 texts.
 */
async function findPageWith(context, candidates, selector, { limit = 8 } = {}) {
  // A page that fails to LOAD is not evidence that the surface is missing, and
  // reporting it as "not found" would quietly turn an infrastructure failure
  // into a green-ish dash. Track load errors separately and let the caller say
  // so out loud.
  let loadError = null;
  let loaded = 0;
  for (const path of candidates.slice(0, limit)) {
    const page = await context.newPage();
    try {
      await gotoOnce(page, BASE + path);
      loaded += 1;
      if (await page.locator(selector).first().count()) {
        await ensureTracker(page);
        log(`surface ${selector} found on ${path}`);
        return { page, path };
      }
    } catch (err) {
      loadError ??= `${path}: ${String(err.message).split('\n')[0]}`;
      log(`load failed ${path}: ${err.message}`);
    }
    await page.close();
  }
  if (loaded === 0 && loadError) throw new Error(`no candidate page loaded — ${loadError}`);
  return null;
}

const linkSelector = (event, from) =>
  `[data-umami-event="${event}"][data-umami-event-from="${from}"]`;

/**
 * Click the first matching element.
 *
 * By default the link's `href` is first pinned to a same-page hash, because
 * leaving the page is a race the beacon loses: the tracker issues the request
 * and the unload cancels it before we ever see it. That produced a false
 * failure on `collection-nav` direction=next while the identical `prev` link on
 * the same page passed — with navigation neutralised, both fire correctly.
 *
 * The tracker's own behaviour is untouched: it still matches the element, still
 * reads a non-empty `href`, still sends. Only its closing `location.href = …`
 * becomes a hash change instead of a page load. Checks that genuinely need to
 * arrive somewhere (reaching a second text, for depth 2) pass `nav: true`.
 */
async function clickFirst(page, selector, { nav = false } = {}) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded();
  if (!nav) {
    // Let hydration finish first. Swapped in before React hydrates, the clone
    // can be thrown away and the real <Link> put back, and the click then
    // navigates and loses its beacon: on production the first attempt often
    // failed this way and only the navigating retry passed.
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    await page
      .$eval(selector, (node) => {
        if (node.tagName !== 'A' || !node.getAttribute('href')) return;
        // Replacing the anchor with a clone detaches it from React's fiber
        // tree, so Next's <Link> no longer client-side-routes on the click —
        // it was doing that from its own props and ignoring the DOM attribute.
        // The clone keeps every data-umami-* attribute, so the tracker sees
        // exactly the element under test; only where it points changes.
        const clone = node.cloneNode(true);
        clone.setAttribute('href', '#wire-check');
        node.replaceWith(clone);
      })
      .catch(() => {});
  }
  await el.click({ noWaitAfter: true, timeout: 5000 });
}

// ───────────────────────────── the checks ─────────────────────────────

/**
 * One `from` value per surface, per the vocabulary in CLAUDE.md. Each entry is
 * (event, from) -> the pages that should carry that link.
 */
function navSurfaces(site) {
  return [
    // text-open — every `from` PR #93 added, plus the surfaces already live.
    ['text-open', 'texts-index', ['/texts']],
    ['text-open', 'ten-minutes', ['/ten-minutes']],
    ['ten-minutes-open', 'short-reads', ['/']],
    ['text-open', 'short-reads', ['/']],
    ['text-open', 'search-results', ['/search?q=augustine']],
    ['text-open', 'theme-page', site.themes],
    ['text-open', 'era-page', site.eras],
    ['text-open', 'tradition-page', site.traditions],
    ['text-open', 'collection-page', site.collections],
    ['text-open', 'location-page', site.locations],
    ['text-open', 'scripture-page', site.scripture],
    // End-of-text "Continue exploring" (PR #150). Release prediction 2 counts these.
    ['text-open', 'read-next', site.texts],
    // The homepage leads: the newest text, and the editor's pick (needs a featured text or a feast day today).
    ['text-open', 'recency-lead', ['/']],
    ['text-open', 'editorial-pick', ['/']],
    // The Browse indexes (STR-213)
    ['tradition-click', 'traditions-index', ['/traditions']],
    ['era-click', 'eras-index', ['/eras']],
    // author-open
    ['author-open', 'authors-index', ['/authors']],
    ['author-open', 'search-results', ['/search?q=augustine']],
    ['author-open', 'collection-page', site.collections],
    ['author-open', 'text-reader', site.texts],
    ['author-open', 'recency-lead', ['/']],
    // collection-open — the two surfaces the brief names.
    ['collection-open', 'theme-page', site.themes],
    ['collection-open', 'scripture-page', site.scripture],
  ];
}

/** Properties each event must carry, beyond the mandatory `from`. */
const NAV_EXPECT = {
  'text-open': { from: null, text: SLUG },
  'author-open': { from: null, author: true },
  'collection-open': { from: null, collection: SLUG },
  'ten-minutes-open': { from: null },
  'tradition-click': { from: null, tradition: SLUG },
  'era-click': { from: null, era: SLUG },
};

async function checkNavEvents(context, site) {
  for (const [event, from, candidates] of navSurfaces(site)) {
    if (ONLY && !ONLY.has(event)) continue;
    const label = `from=${from}`;
    if (!candidates || candidates.length === 0) {
      row(event, label, 'skip', 'no candidate page in the sitemap');
      continue;
    }
    const selector = linkSelector(event, from);
    let found;
    try {
      found = await findPageWith(context, candidates, selector);
    } catch (err) {
      // One unreachable surface must not stop the other fourteen.
      row(event, label, 'fail', String(err.message).slice(0, 110));
      continue;
    }
    if (!found) {
      row(event, label, 'skip', `no element matching ${selector} on ${candidates.length} candidate page(s)`);
      continue;
    }
    // read-next clicks also say which rule (or the editor) chose the pick.
    const expect = { ...NAV_EXPECT[event], from, ...(from === 'read-next' ? { pick: READ_NEXT_PICK } : {}) };
    await expectEvent({
      event,
      case: label,
      expect,
      // Only the page the link sits on can send the click's beacon.
      onPath: found.path,
      actions: [
        () => clickFirst(found.page, selector),
        // Second try: let the click navigate for real. Slower and racier, but
        // it reaches elements the neutralised click cannot drive.
        async () => {
          await gotoOnce(found.page, BASE + found.path);
          await ensureTracker(found.page);
          await clickFirst(found.page, selector, { nav: true });
        },
      ],
    });
    await found.page.close();
  }
}

/**
 * A text page must not send `text-open` by itself. Until 2 Nov 2026 every text
 * page did, on load and without a `from`, which counted page views as clicks
 * and broke the one-event-per-action rule. `text-view` arriving first proves
 * the page-load events had their chance to fire, so silence here means
 * absent, not merely late.
 */
async function checkNoTextOpenOnLoad(context, site) {
  const [a] = site.texts;
  if (!a) {
    row('text-open', 'none on page load', 'skip', 'no published text');
    return;
  }
  reset();
  const page = await open(context, a);
  const view = await waitForEvent('text-view');
  const stray = captured.find((e) => e.name === 'text-open');
  if (!view) row('text-open', 'none on page load', 'fail', 'text-view never arrived, so page load cannot be judged');
  else if (stray) row('text-open', 'none on page load', 'fail', `fired on load with ${JSON.stringify(stray.data)}`);
  else row('text-open', 'none on page load', 'pass', 'silent on load; text-view arrived');
  await page.close();
}

async function checkSessionDepth(context, site) {
  const [a, b, c] = site.texts;
  if (!a || !b || !c) {
    row('text-session-depth', 'depth 1 & 2', 'skip', 'need three published texts');
    return;
  }

  // A fresh tab is a fresh session. Organic landing — no click, no referrer.
  reset();
  const page = await open(context, a);
  let hit = await waitForEvent('text-session-depth');
  let res = checkProps(hit, { depth: 1, text: a.replace('/texts/', '') });
  row('text-session-depth', 'depth 1 · organic landing', res.ok ? 'pass' : 'fail',
    res.ok ? JSON.stringify(hit.data) : res.problems.join('; '));

  // Reload must not re-count the same text.
  await expectNoEvent({
    event: 'text-session-depth',
    case: 'reload does not re-count',
    action: () => page.reload({ waitUntil: 'domcontentloaded' }),
  });

  // Second distinct text, reached the way a reader reaches it — a click.
  const indexPage = page;
  await expectEvent({
    event: 'text-session-depth',
    case: 'depth 2 · text-open click',
    expect: { depth: 2, text: SLUG },
    action: async () => {
      await gotoOnce(indexPage, BASE + '/texts');
      await ensureTracker(indexPage);
      await clickFirst(indexPage, '[data-umami-event="text-open"]', { nav: true });
      await indexPage.waitForURL(/\/texts\/.+/, { timeout: 15000 }).catch(() => {});
      await ensureTracker(indexPage);
    },
  });

  // Back to a text already counted — browser history must not inflate depth.
  // History at this point is [text A, /texts, text B], so two steps back lands
  // on text A and two steps forward returns to text B; neither may fire.
  await expectNoEvent({
    event: 'text-session-depth',
    case: 'back/forward does not re-count',
    action: async () => {
      await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.goForward({ waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.goForward({ waitUntil: 'domcontentloaded' }).catch(() => {});
    },
  });

  // Depth 3 is deliberately not instrumented.
  await expectNoEvent({
    event: 'text-session-depth',
    case: 'depth 3 never fires',
    action: async () => {
      await gotoOnce(page, BASE + c);
      await ensureTracker(page);
    },
  });

  await page.close();
}

/**
 * The header's Browse menu, and the themes index it opens. The menu closes on the
 * click, so its link is clicked for real: the beacon must survive the unmount.
 */
async function checkBrowse(context) {
  const page = await open(context, '/about');
  await ensureTracker(page);
  await expectEvent({
    event: 'browse-open',
    case: 'site-menu',
    expect: { from: 'site-menu', index: 'themes' },
    action: async () => {
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
      await page.locator('header button[aria-controls="browse-panel"]').click();
      await clickFirst(page, '#browse-panel [data-umami-event="browse-open"]', { nav: true });
    },
  });
  await gotoOnce(page, BASE + '/themes');
  await ensureTracker(page);
  await expectEvent({
    event: 'theme-click',
    case: 'themes index',
    expect: { source: 'themes-index', theme: true },
    action: () => clickFirst(page, '[data-umami-event-source="themes-index"]'),
  });
  await page.close();
}

async function checkThemeClick(context, site) {
  const selector = '[data-umami-event="theme-click"][data-umami-event-source="text-page"]';
  const found = await findPageWith(context, site.texts, selector);
  if (!found) {
    row('theme-click', 'text-page hero chip', 'skip', 'no themed text found in the first candidates');
    return;
  }
  // Legacy exception, kept deliberately: this event uses `source`, not `from`,
  // and sends the theme's display NAME, not its slug (CLAUDE.md).
  await expectEvent({
    event: 'theme-click',
    case: 'text-page hero chip',
    expect: { source: 'text-page', theme: true },
    action: () => clickFirst(found.page, selector),
  });
  await found.page.close();
}

/**
 * The author page (Phase A, 26 Nov 2026). Every link that opens a text,
 * collection or author carries a `section`, so the digest can tell which part
 * of the page did the work; opening a collection's parts sends
 * `collection-expand`; the era strip sends `era-click`. Augustine is first
 * because he has every surface (short reads, collections, kindred authors);
 * any author from the sitemap will do if his page has moved.
 */
async function checkAuthorPage(context, site) {
  const candidates = ['/authors/augustine-of-hippo', ...site.authors];
  const any = '[data-umami-event-from="author-page"][data-umami-event-section]';
  const found = await findPageWith(context, candidates, any);
  if (!found) {
    row('text-open', 'author-page sections', 'fail', 'no author page carries a section-tagged link');
    return;
  }
  const { page, path } = found;
  const sel = (event, section) => `${linkSelector(event, 'author-page')}[data-umami-event-section="${section}"]`;
  const has = async (selector) => (await page.locator(selector).count()) > 0;

  for (const section of ['short-reads', 'work']) {
    const selector = sel('text-open', section);
    if (!(await has(selector))) {
      row('text-open', `from=author-page section=${section}`, 'skip', `none on ${path}`);
      continue;
    }
    await expectEvent({
      event: 'text-open',
      case: `from=author-page section=${section}`,
      expect: { from: 'author-page', section, text: SLUG, author: true },
      onPath: path,
      action: () => clickFirst(page, selector),
    });
  }

  const colSel = sel('collection-open', 'work');
  if (await has(colSel)) {
    await expectEvent({
      event: 'collection-open',
      case: 'from=author-page section=work',
      expect: { from: 'author-page', section: 'work', collection: SLUG },
      onPath: path,
      action: () => clickFirst(page, colSel),
    });
    // Opening the parts list fires collection-expand and reveals the part links.
    const summary = page.locator('details.work-parts > summary').first();
    await expectEvent({
      event: 'collection-expand',
      case: 'from=author-page',
      expect: { from: 'author-page', collection: SLUG },
      onPath: path,
      action: async () => {
        await summary.scrollIntoViewIfNeeded();
        await summary.click();
      },
    });
    const partSel = `details.work-parts[open] ${sel('text-open', 'part')}`;
    await expectEvent({
      event: 'text-open',
      case: 'from=author-page section=part',
      expect: { from: 'author-page', section: 'part', text: SLUG, author: true },
      onPath: path,
      action: () => clickFirst(page, partSel),
    });
  } else {
    row('collection-open', 'from=author-page section=work', 'skip', `no collection on ${path}`);
  }

  const eraSel = '[data-umami-event="era-click"][data-umami-event-from="author-page"]';
  await expectEvent({
    event: 'era-click',
    case: 'from=author-page',
    expect: { from: 'author-page', era: SLUG },
    onPath: path,
    action: () => clickFirst(page, eraSel),
  });

  const kinSel = '[data-umami-event="author-open"][data-umami-event-from="related-figures"][data-umami-event-section="kindred"]';
  if (await has(kinSel)) {
    await expectEvent({
      event: 'author-open',
      case: 'from=related-figures section=kindred',
      expect: { from: 'related-figures', section: 'kindred', author: true },
      onPath: path,
      action: () => clickFirst(page, kinSel),
    });
  } else {
    row('author-open', 'from=related-figures section=kindred', 'skip', `no kindred authors on ${path}`);
  }
  await page.close();
}

async function checkCollectionNav(context, site) {
  const selector = '[data-umami-event="collection-nav"]';
  const found = await findPageWith(context, site.texts, selector, { limit: 12 });
  if (!found) {
    row('collection-nav', 'prev/next', 'skip', 'no text inside a collection found');
    return;
  }
  for (const direction of ['next', 'prev', 'end']) {
    const sel = `${selector}[data-umami-event-direction="${direction}"]`;
    if (!(await found.page.locator(sel).first().count())) {
      log(`no ${direction} link on ${found.path}`);
      continue;
    }
    await expectEvent({
      event: 'collection-nav',
      case: `direction=${direction}`,
      // `collection` here is the collection TITLE, not a slug — pre-existing and
      // left alone for data continuity, so presence is what we assert.
      expect: { from: 'text-reader', direction, collection: true, ...(direction === 'end' ? {} : { text: SLUG }) },
      action: () => clickFirst(found.page, sel),
    });
  }
  // The full list, offered beside the next part (absent on a collection's last part).
  const list = '[data-umami-event="collection-open"][data-umami-event-from="text-end"]';
  if (await found.page.locator(list).first().count()) {
    await expectEvent({
      event: 'collection-open',
      case: 'from=text-end',
      expect: { from: 'text-end', collection: SLUG },
      action: () => clickFirst(found.page, list),
    });
  }
  await found.page.close();
}

/**
 * "Also in print" (migration 050): the Amazon UK and US links at the end of a
 * text and on a collection page. Only texts in a print edition carry it, so the
 * known edition's pages lead the candidates and an absent block skips.
 */
async function checkPrintEditionClick(context, site) {
  const selector = '[data-umami-event="print-edition-click"]';
  const surfaces = [
    ['text-end', ['/texts/on-the-priesthood-book-i', ...site.texts]],
    ['collection-page', ['/collections/on-the-priesthood', ...site.collections]],
  ];
  for (const [from, candidates] of surfaces) {
    const found = await findPageWith(context, [...new Set(candidates)], selector, { limit: 3 });
    if (!found) {
      row('print-edition-click', `from=${from}`, 'skip', 'no page with a print edition found');
      continue;
    }
    for (const store of ['uk', 'us']) {
      const sel = `${selector}[data-umami-event-store="${store}"]`;
      await expectEvent({
        event: 'print-edition-click',
        case: `from=${from} store=${store}`,
        expect: { from, store, edition: true },
        action: () => clickFirst(found.page, sel),
      });
    }
    await found.page.close();
  }
}

/**
 * translation-request (from 2 Jan 2027): the Request buttons on a part-translated
 * work's collection page. A second tap on the same chapter must send nothing.
 */
async function checkTranslationRequest(context) {
  const page = await open(context, '/collections/libri-carolini');
  const buttons = page.locator('.chapter-book button');
  if (!(await buttons.count())) {
    row('translation-request', 'from=collection-page', 'skip', 'the collection is not published here');
    await page.close();
    return;
  }
  await page.locator('.chapter-book > summary').first().click();
  await expectEvent({
    event: 'translation-request',
    case: 'from=collection-page',
    expect: { from: 'collection-page', collection: 'libri-carolini', chapter: 'i-preface' },
    action: () => buttons.first().click(),
  });
  reset();
  await buttons.first().click({ force: true }); // aria-disabled once requested
  await page.waitForTimeout(600);
  const again = captured.filter((e) => e.name === 'translation-request').length;
  row('translation-request', 'second tap sends nothing', again === 0 ? 'pass' : 'fail', `sent ${again}`);
  await page.close();
}

/**
 * reader-return: what a device back from an earlier week landed on, and that
 * the event still fires once. Four seeded devices, one per value.
 */
async function checkReaderReturn(context, site) {
  const [here, ...others] = site.texts.map((p) => p.split('/').pop());
  const cases = [
    ['read-before', `/texts/${here}`, [others[0], here]],
    ['new-text', `/texts/${here}`, [others[0]]],
    ['not-recent', `/texts/${here}`, others.slice(0, 4)],
    ['other-page', '/themes', [here]],
  ];
  for (const [landing, path, slugs] of cases) {
    // Seed a device last seen in an earlier week, then load the page afresh.
    const page = await open(context, '/themes');
    await page.waitForTimeout(500);
    await page.evaluate((s) => {
      localStorage.setItem('stromata-last-week', '2020-W1');
      const entries = s.map((slug) => ({ slug, title: slug, visitedAt: 1 }));
      localStorage.setItem('stromata:reading-history', JSON.stringify(entries));
    }, slugs);
    reset();
    await gotoOnce(page, BASE + path);
    const event = await waitForEvent('reader-return', { expected: { landing } });
    await page.waitForTimeout(500);
    const sent = captured.filter((e) => e.name === 'reader-return').length;
    const got = event?.data?.landing;
    const ok = got === landing && sent === 1;
    row('reader-return', landing, ok ? 'pass' : 'fail', ok ? `landing=${got}, sent once` : `landing=${got}, sent ${sent} times`);
    await page.evaluate(() => localStorage.removeItem('stromata:reading-history'));
    await page.close();
  }
}

async function checkEmailSignup(context, site) {
  const page = await open(context, site.texts[0]);
  const input = page.locator('#email-signup-address');
  if (!(await input.count())) {
    await failMissing(page, 'email-signup', 'end of text', 'email signup form');
  } else {
    // A placeholder address; the Kit request it triggers is aborted above.
    await input.fill('verify-analytics@example.invalid');
    await expectEvent({
      event: 'email-signup',
      case: 'end-of-text form',
      expect: { from: 'text-page' },
      action: () => page.locator('button[data-umami-event="email-signup"]').click(),
    });
  }
  await page.close();

  // The same form on the homepage, below Recently added (7 Dec 2026).
  const home = await open(context, '/');
  const homeInput = home.locator('#email-signup-address');
  if (!(await homeInput.count())) {
    await failMissing(home, 'email-signup', 'homepage', 'email signup form');
    await home.close();
    return;
  }
  await homeInput.fill('verify-analytics@example.invalid');
  await expectEvent({
    event: 'email-signup',
    case: 'homepage form',
    expect: { from: 'homepage-signup' },
    action: () => home.locator('button[data-umami-event="email-signup"]').click(),
  });
  await home.close();
}

// A serial's part, whose slug is fixed in lib/email/serial.ts. Skipped until it is published.
const SERIAL_PART = '/texts/eben-ezer-part-one-okeley';

async function checkSerial(context) {
  const page = await open(context, SERIAL_PART);
  const box = page.locator('#serial-signup-address');
  if (!(await box.count())) {
    row('serial-end', 'end of part one', 'skip', 'the part is not published, or its Kit form is not set');
    await page.close();
    return;
  }
  await expectEvent({
    event: 'serial-end',
    case: 'end of part one',
    expect: { text: 'eben-ezer-part-one-okeley' },
    action: () => box.scrollIntoViewIfNeeded(),
  });
  await box.fill('verify-analytics@example.invalid');
  await expectEvent({
    event: 'email-signup',
    case: 'end of part one',
    expect: { from: 'serial-part', text: 'eben-ezer-part-one-okeley' },
    action: () => page.locator('button[data-umami-event-from="serial-part"]').click(),
  });
  await page.close();
}

async function checkCitationCopy(context, site) {
  const page = await open(context, site.texts[0]);
  const button = page.getByRole('button', { name: /cite this text/i }).first();
  if (!(await button.count())) {
    await failMissing(page, 'citation-copy', 'text footer', '"Cite this text" button');
    await page.close();
    return;
  }
  await expectEvent({
    event: 'citation-copy',
    case: 'text footer button',
    expect: { from: 'text-reader', text: site.texts[0].replace('/texts/', '') },
    action: () => button.click(),
  });
  await page.close();
}

async function checkReaderSettings(context, site) {
  const page = await open(context, site.texts[0]);
  const opener = page.getByRole('button', { name: 'Reading settings' }).first();
  if (!(await opener.count())) {
    await failMissing(page, 'reader-setting-change', 'panel', 'reader settings control');
    await page.close();
    return;
  }
  await opener.click();
  const panel = page.getByRole('dialog', { name: 'Reading settings' });

  // One case per setting, because the brief and the register both claim all
  // three fire — and a panel where only the first one is wired would otherwise
  // read as green.
  const cases = [
    ['theme', 'Theme'],
    ['font-size', 'Text size'],
    ['measure', 'Width'],
  ];
  for (const [i, [setting, groupLabel]] of cases.entries()) {
    // The panel is three <p class="kicker"> labels each followed by a row of
    // buttons, so the Nth child <div> is the Nth group. Take the LAST button of
    // the group: the first is usually the current value, and clicking the
    // active value still fires but tells us less.
    const group = panel.locator(':scope > div').nth(i);
    const target = group.locator('button').last();
    if (!(await target.count())) {
      await failMissing(page, 'reader-setting-change', `setting=${setting}`, `${groupLabel} buttons`);
      continue;
    }
    await expectEvent({
      event: 'reader-setting-change',
      case: `setting=${setting}`,
      expect: { from: 'text-reader', setting, value: true },
      action: () => target.click(),
    });
  }
  await page.close();
}

async function checkDownloads(context, site) {
  // A text inside a collection offers both rows at once.
  const found =
    (await findPageWith(context, site.texts, '[data-umami-event="collection-download"]', { limit: 12 })) ??
    (await findPageWith(context, site.texts, '[data-umami-event="text-download"]', { limit: 6 }));
  if (!found) {
    row('text-download', 'markdown/pdf', 'skip', 'no download links found on any candidate text');
    return;
  }
  for (const event of ['text-download', 'collection-download']) {
    if (ONLY && !ONLY.has(event)) continue; // both live on the same page
    const idProp = event === 'text-download' ? 'text' : 'collection';
    // Both are stored files since 20 Nov 2026 (format=print, the browser's
    // print dialog, was a text's PDF from 18 to 20 Nov).
    const formats = ['markdown', 'pdf'];
    for (const format of formats) {
      const sel = `[data-umami-event="${event}"][data-umami-event-format="${format}"]`;
      if (!(await found.page.locator(sel).first().count())) {
        row(event, `format=${format}`, 'skip', 'not offered on this page');
        continue;
      }
      await expectEvent({
        event,
        case: `format=${format}`,
        expect: { from: null, format, [idProp]: SLUG },
        action: () => clickFirst(found.page, sel),
      });
    }
  }
  // Collection downloads also live on the collection page itself.
  if (!ONLY || ONLY.has('collection-download')) {
    const onCollection = await findPageWith(
      context,
      site.collections,
      '[data-umami-event="collection-download"]'
    );
    if (onCollection) {
      await expectEvent({
        event: 'collection-download',
        case: 'from=collection-page',
        expect: { from: 'collection-page', format: 'markdown', collection: SLUG },
        action: () =>
          clickFirst(
            onCollection.page,
            '[data-umami-event="collection-download"][data-umami-event-format="markdown"]'
          ),
      });
      await onCollection.page.close();
    }
  }
  await found.page.close();
}

// ───────────────────────────── main ─────────────────────────────

/**
 * The phone reading header and its sheet (app/components/ReaderNav.tsx). Run at
 * 390px, because the running head only exists below the `xl` breakpoint, and on
 * a text with contents, because that is where every control appears. The sheet's
 * links are hidden until it opens, so they cannot ride on navSurfaces().
 */
async function checkReaderNav(context, site) {
  const trigger = '[data-umami-event="text-sheet-open"][data-umami-event-from="text-hero-contents"]';
  const found = await findPageWith(context, site.texts, trigger, { limit: 20 });
  if (!found) {
    row('text-sheet-open', 'from=text-hero-contents', 'fail', 'no text page carries the frontispiece trigger');
    return;
  }
  const page = found.page;
  const slug = found.path.replace('/texts/', '');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});

  await expectEvent({
    event: 'text-sheet-open',
    case: 'from=text-hero-contents',
    expect: { from: 'text-hero-contents', text: slug },
    action: () => page.locator(trigger).first().click(),
  });

  const jump = '[role="dialog"] [data-umami-event="text-jump"]';
  if (await page.locator(jump).count()) {
    await expectEvent({
      event: 'text-jump',
      case: 'from=text-sheet-contents',
      expect: { from: 'text-sheet-contents', text: slug, state: true },
      action: () => page.locator(jump).last().click(),
    });
  } else {
    await failMissing(page, 'text-jump', 'from=text-sheet-contents', 'contents entry in the sheet');
  }

  // After the jump the page has scrolled down past the frontispiece, so the site
  // header is away and the slim pill is showing.
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(800);
  const pill = '[data-umami-event="text-sheet-open"][data-umami-event-state="pill"]';
  if (await page.locator(pill).count()) {
    await expectEvent({
      event: 'text-sheet-open',
      case: 'from=text-running-head (pill)',
      expect: { from: 'text-running-head', text: slug, state: 'pill' },
      action: () => page.locator(pill).first().click(),
    });
  } else {
    await failMissing(page, 'text-sheet-open', 'from=text-running-head (pill)', 'slim pill');
  }

  for (const from of ['text-sheet-next', 'text-sheet-read-next']) {
    const sel = `[role="dialog"] [data-umami-event="text-open"][data-umami-event-from="${from}"]`;
    if (!(await page.locator(sel).count())) {
      row('text-open', `from=${from}`, 'skip', `no ${from} link on ${found.path}`);
      continue;
    }
    if (!(await page.locator('[role="dialog"][aria-hidden="false"]').count())) {
      await page.locator(pill).first().click().catch(() => {});
      await page.waitForTimeout(600);
    }
    await expectEvent({
      event: 'text-open',
      case: `from=${from}`,
      expect: { from, text: SLUG },
      action: () => clickFirst(page, sel),
    });
  }
  await page.close();
}

async function main() {
  console.log(`\nAnalytics wire sweep → ${BASE}`);
  console.log('Umami beacons are intercepted and aborted; nothing reaches the dataset.\n');

  const browser = await chromium.launch({
    headless: !flags.headed,
    ...(BROWSER_PATH ? { executablePath: BROWSER_PATH } : {}),
  });
  const context = await browser.newContext({
    acceptDownloads: false,
    viewport: { width: 1280, height: 1600 },
  });
  context.setDefaultTimeout(TIMEOUT);
  if (BYPASS_TOKEN) await context.setExtraHTTPHeaders(BYPASS_HEADERS);
  await installInterceptor(context);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });

  const site = await loadSitemap();
  // Scripture pages are not in the sitemap; take them off the /scripture index.
  site.scripture = await (async () => {
    const page = await context.newPage();
    try {
      await gotoOnce(page, BASE + '/scripture');
      return await page.$$eval('a[href^="/scripture/"]', (as) =>
        [...new Set(as.map((a) => a.getAttribute('href')))].slice(0, 10)
      );
    } catch {
      return [];
    } finally {
      await page.close();
    }
  })();

  console.log(
    `Corpus: ${site.texts.length} texts · ${site.collections.length} collections · ` +
      `${site.themes.length} themes · ${site.scripture.length} scripture refs\n`
  );

  // Each suite declares the events it covers, so --only can skip whole suites
  // instead of every check having to re-test the filter.
  const suites = [
    ['session depth', ['text-session-depth'], checkSessionDepth],
    ['theme chips', ['theme-click'], checkThemeClick],
    ['browse menu', ['browse-open', 'theme-click'], checkBrowse],
    ['collection nav', ['collection-nav', 'collection-open'], checkCollectionNav],
    ['author page', ['text-open', 'collection-open', 'collection-expand', 'era-click', 'author-open'], checkAuthorPage],
    ['citation', ['citation-copy'], checkCitationCopy],
    ['email signup', ['email-signup'], checkEmailSignup],
    ['serial', ['serial-end'], checkSerial],
    ['print editions', ['print-edition-click'], checkPrintEditionClick],
    ['translation requests', ['translation-request'], checkTranslationRequest],
    ['reader settings', ['reader-setting-change'], checkReaderSettings],
    ['downloads', ['text-download', 'collection-download'], checkDownloads],
    ['text page load', ['text-open'], checkNoTextOpenOnLoad],
    ['reader return', ['reader-return'], checkReaderReturn],
    ['reader nav', ['text-sheet-open', 'text-jump', 'text-open'], checkReaderNav],
    ['navigation links', ['text-open', 'author-open', 'collection-open', 'tradition-click', 'era-click'], checkNavEvents],
  ];

  for (const [name, events, fn] of suites) {
    if (ONLY && !events.some((e) => ONLY.has(e))) continue;
    process.stdout.write(`· ${name}\n`);
    try {
      await fn(context, site);
    } catch (err) {
      row(name, '(suite)', 'fail', String(err.message || err).slice(0, 120));
    }
  }

  await context.close();
  await browser.close();

  console.log(`\n${formatTable(rows)}\n`);
  const t = summarise(rows);
  console.log(
    `${t.pass} passed · ${t.fail} failed · ${t.skip} skipped · ` +
      `${blockedCount} beacon(s) intercepted and aborted\n`
  );
  if (t.fail) {
    console.log('Failures are real until proven otherwise — an absent beacon means the');
    console.log('attribute is not reaching the wire, whatever the JSX says.\n');
  }
  process.exit(t.fail ? 1 : 0);
}

main().catch((err) => {
  console.error(`\n✖ ${err.stack || err}\n`);
  process.exit(2);
});
