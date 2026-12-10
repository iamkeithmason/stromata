import rvData from './data/rv.json'

import type { RvData } from './usfm'

/**
 * Whole chapters and passages in the Revised Version (NT 1881, OT 1885,
 * Apocrypha 1895), public domain, bundled from eBible.org by
 * scripts/build-rv-data.ts. Keith chose the RV for full passages on 10 Dec 2026:
 * the KJV is under Crown letters patent in the UK. The scripture chapter reader
 * and the church calendar's lessons reader both read it from here, so there is
 * one copy. (The in-reader tooltips still quote single KJV verses, from
 * ./verses.)
 *
 * IMPORTANT, server-only: the file is ~5.5 MB. Import this module only from
 * server code and pass the few verses a page needs to client components.
 */
const data = rvData as RvData

export interface Verse {
  /** Verse number. */
  n: number
  /** Verse text; poetry lines are separated by "\n". */
  text: string
  /** This verse opens a paragraph or stanza. */
  para: boolean
  /** This verse is set as verse lines rather than prose. */
  poetry: boolean
}

export interface Chapter {
  book: string
  chapter: number
  /** A psalm's unnumbered title, if it has one. */
  title: string | null
  verses: Verse[]
}

let index: Map<string, number[]> | null = null
let paraSet: Set<string> | null = null
let poetrySet: Set<string> | null = null

/** book → sorted chapter numbers present in the bundle. */
function chaptersByBook(): Map<string, number[]> {
  if (index) return index
  const m = new Map<string, Set<number>>()
  for (const key of Object.keys(data.verses)) {
    const [book, ch] = key.split('.')
    if (!m.has(book)) m.set(book, new Set())
    m.get(book)!.add(Number(ch))
  }
  index = new Map([...m].map(([b, s]) => [b, [...s].sort((a, z) => a - z)]))
  return index
}

/** The chapter numbers the bundle holds for a book, or [] if none. */
export function bookChapters(book: string): number[] {
  return chaptersByBook().get(book) ?? []
}

/** A whole chapter, or null if the bundle has no text for it. */
export function getChapter(book: string, chapter: number): Chapter | null {
  paraSet ??= new Set(data.paras)
  poetrySet ??= new Set(data.poetry)
  const verses: Verse[] = []
  for (let n = 1; ; n++) {
    const key = `${book}.${chapter}.${n}`
    const text = data.verses[key]
    if (text == null) {
      // A few chapters skip a number (verses the RV relegates to the margin,
      // e.g. Matt. 17:21); look a little further before deciding we're done.
      if ([1, 2, 3].some(d => data.verses[`${book}.${chapter}.${n + d}`] != null)) continue
      break
    }
    verses.push({ n, text, para: paraSet.has(key) || n === 1, poetry: poetrySet.has(key) })
  }
  if (verses.length === 0) return null
  return { book, chapter, title: data.titles[`${book}.${chapter}`] ?? null, verses }
}

/**
 * A passage that may cross chapters, as one Chapter per chapter it touches,
 * each trimmed to the requested span. `toVerse` null means "to the end of the
 * chapter" (the lectionary's "Sir 38:1-end"); `fromVerse` null means from the
 * start. Chapters missing from the bundle are skipped.
 *
 *   getPassage('Gen', 1, 20, 2, 3)        Genesis 1:20 to 2:3
 *   getPassage('Heb', 3, 1, 3, 6)         Hebrews 3:1-6
 *   getPassage('Sir', 38, 1, 38, null)    Ecclesiasticus 38:1-end
 */
export function getPassage(
  book: string,
  fromChapter: number,
  fromVerse: number | null,
  toChapter: number,
  toVerse: number | null,
): Chapter[] {
  const out: Chapter[] = []
  for (let ch = fromChapter; ch <= toChapter; ch++) {
    const c = getChapter(book, ch)
    if (!c) continue
    const lo = ch === fromChapter && fromVerse != null ? fromVerse : 1
    const hi = ch === toChapter && toVerse != null ? toVerse : Infinity
    const verses = c.verses.filter(v => v.n >= lo && v.n <= hi)
    if (verses.length) out.push({ ...c, title: lo === 1 ? c.title : null, verses })
  }
  return out
}
