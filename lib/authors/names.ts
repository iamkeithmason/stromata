/**
 * An author's other names (authors.alternate_names, migration 057): reading them
 * from a form, and matching a search against every name an author goes by. Pure
 * and unit-tested (names.test.ts); app/search/page.tsx does the I/O.
 */
import { contentWords } from '@/lib/search/query'

/** Letters that Unicode does not split into a base letter and an accent. */
const LIGATURES: Record<string, string> = { æ: 'ae', œ: 'oe', ø: 'o', ð: 'd', þ: 'th', ß: 'ss', ł: 'l' }

/** Lower case, without accents or ligatures: "Ælfric" and "Aelfric" are equal. */
export function foldName(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[æœøðþßł]/g, (c) => LIGATURES[c])
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/** Titles readers type that the library leaves off: "St Augustine". */
const TITLES = new Set(['st', 'saint'])

const names = (list: unknown): string[] =>
  Array.isArray(list) ? list.filter((n): n is string => typeof n === 'string' && n.trim() !== '') : []

/**
 * The stored list from what an editor typed, separated by commas. Blank entries
 * go, and so does any that repeats the author's own name or an earlier entry.
 */
export function parseAlternateNames(input: unknown, authorName = ''): string[] {
  const parts = typeof input === 'string' ? input.split(',') : names(input)
  const seen = new Set([foldName(authorName)])
  const out: string[] = []
  for (const part of parts) {
    const name = part.replace(/\s+/g, ' ').trim()
    const key = foldName(name)
    if (!key || seen.has(key)) continue
    seen.add(key)
    out.push(name)
  }
  return out
}

type Named = { name: string; alternate_names?: string[] | null }

/**
 * The authors a search finds, those matched by their own name first and those
 * matched by another name after, each in the order given. A match by another
 * name carries it as `matchedName`, so the page can say why the author is there.
 *
 * The author's own name matches as it always has: the query appears in it, or
 * every content word does. Another name is stricter, matching only from the start
 * of a word, because there are more of them and a stray fragment would bring in
 * authors whose printed name shows no reason for it.
 */
export function matchAuthors<T extends Named>(
  authors: T[],
  query: string,
  limit = 10
): (T & { matchedName?: string })[] {
  const phrase = foldName(query)
  if (!phrase) return []
  const all = contentWords(phrase)
  const untitled = all.filter((w) => !TITLES.has(w))
  const words = untitled.length > 0 ? untitled : all

  const byName: T[] = []
  const byOther: (T & { matchedName?: string })[] = []
  for (const author of authors) {
    const own = foldName(author.name)
    if (own.includes(phrase) || (words.length > 0 && words.every((w) => own.includes(w)))) {
      byName.push(author)
      continue
    }
    const matchedName = names(author.alternate_names).find((n) => {
      const parts = foldName(n).split(/[^\p{L}\p{N}]+/u)
      return words.length > 0 && words.every((w) => parts.some((p) => p.startsWith(w)))
    })
    if (matchedName) byOther.push({ ...author, matchedName })
  }
  return [...byName, ...byOther].slice(0, limit)
}

/**
 * Wikipedia's redirect titles as suggestions for an editor to pick from, never
 * to store unread: redirects include topics and misspellings. Drops titles with
 * digits or brackets, and those search already finds under the author's name.
 */
export function suggestAlternateNames(authorName: string, redirects: unknown, limit = 12): string[] {
  return parseAlternateNames(names(redirects).filter((t) => !/[\d(),:/]/.test(t)), authorName)
    .filter((t) => matchAuthors([{ name: authorName }], t).length === 0)
    .slice(0, limit)
}
