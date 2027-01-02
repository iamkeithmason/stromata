/**
 * The Umami `from` vocabulary as code: every surface a navigational click can
 * originate on. CLAUDE.md ("Property vocabulary") is the written record and the
 * Notion Events Register is the full one; this list exists so scripts can check
 * a value instead of trusting it. from-surfaces.test.mjs fails if this list and
 * the CLAUDE.md row drift apart, so a new surface is added in both places.
 */
export const FROM_SURFACES = Object.freeze([
  // Homepage ('featured-lead' is the pre-2026-11-09 name of 'recency-lead', kept so
  // older Umami data still checks)
  'seasonal-panel', 'recency-lead', 'featured-lead', 'editorial-pick', 'homepage-grid',
  'featured-band', 'reading-history', 'short-reads', 'homepage-signup',
  // Reader
  'text-reader', 'text-page', 'related-figures', 'read-next',
  // Reader: phone header and its sheet (PR #187)
  'text-hero-contents', 'text-running-head', 'text-sheet-contents', 'text-sheet-next',
  'text-sheet-read-next', 'text-sheet-prev', 'text-sheet',
  // Reader: the end of a text, below the body (print-edition-click, from 21 Dec 2026)
  'text-end',
  // Serial tests: the box at the end of a part (email-signup), and the page after confirming
  'serial-part', 'serial-confirmed',
  // Browse and index
  'ten-minutes', 'texts-index', 'authors-index', 'locations-index', 'search-results', 'search-chip',
  // The header's Browse menu and the indexes it opens (STR-213)
  'site-menu', 'themes-index', 'traditions-index', 'eras-index',
  // Entity pages
  'author-page', 'collection-page', 'theme-page', 'era-page', 'tradition-page',
  'scripture-page', 'location-page',
  // Readings, an editor's selections across authors (migration 048)
  'reading-page', 'reading-band', 'readings-index',
  // The 1662 Prayer Book day: its page and the homepage strip that links to it
  'today-page', 'today-strip',
  // Its day and month pages (/today/2027-01-25, /today/january)
  'today-day', 'today-month', 'today-lessons',
])

const KNOWN = new Set(FROM_SURFACES)

/** True when `value` is a recorded `from` surface. */
export function isFromSurface(value) {
  return KNOWN.has(value)
}
