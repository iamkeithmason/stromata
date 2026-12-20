/**
 * copyright.mjs — HARD CONSTRAINT 3, the import-time re-check (CLAUDE.md).
 *
 * A prospect clears on one of three grounds:
 *   1. the author died before 1900;
 *   2. a translation explicitly marked clear whose translator died before 1928;
 *   3. a recorded ruling by Keith that the edition was published before 1929
 *      (US public domain by publication date). Both `publication_year` (< 1929)
 *      and `copyright_ruling` (who ruled, when, on what evidence) must be present:
 *      the year alone is a claim; the ruling is the decision. Added 20 Nov 2026
 *      for J. H. Jowett (d. 1923), The Passion for Souls, Revell 1905.
 *   4. an open licence, by Keith's ruling: a modern translation its translator offers under a
 *      Creative Commons licence Stromata can display (`license`, one of OPEN_LICENSES) with a
 *      recorded `copyright_ruling` naming the source. The licence alone never clears: Keith rules
 *      on each source. Added 16 Dec 2026 for Andrew S. Jacobs's translations (CC BY-NC 4.0).
 *      The import's licence check (pipeline-import.mjs) still refuses one without attribution.
 *
 * Pure; unit-tested in copyright.test.mjs.
 */

/** Licence slugs Stromata can display (lib/licenses.ts; a test keeps the two in step). */
export const OPEN_LICENSES = ['cc-by-4.0', 'cc-by-sa-4.0', 'cc-by-nc-4.0'];

export function copyrightBasis(p) {
  if (p.death_year && p.death_year < 1900) return 'author-death';
  if (p.translation_copyright_clear && p.translator_death_year && p.translator_death_year < 1928) return 'translator-death';
  const year = Number(p.publication_year);
  const ruling = String(p.copyright_ruling || '').trim();
  if (Number.isInteger(year) && year > 0 && year < 1929 && ruling) return 'publication-ruling';
  if (OPEN_LICENSES.includes(p.license) && ruling) return 'open-license';
  return null;
}

export function copyrightClear(p) {
  return copyrightBasis(p) !== null;
}
