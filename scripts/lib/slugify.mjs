/**
 * A name or title as a web address. Accented letters keep their base letter:
 * dropping them gave "vincent-of-lrins" and "juan-de-valds" their addresses.
 * Heading anchors have their own rule (lib/headings.ts); don't merge the two.
 */
const LETTERS = { æ: 'ae', œ: 'oe', ø: 'o', ß: 'ss', ð: 'd', þ: 'th', ł: 'l', đ: 'd' }

/** @param {string} text @returns {string} */
export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[æœøßðþłđ]/g, (c) => LETTERS[c])
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}
