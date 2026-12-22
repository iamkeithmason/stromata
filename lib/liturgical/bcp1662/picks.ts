/**
 * Which library text goes with each day of the Prayer Book year.
 *
 * Pure: it takes the corpus as data, so the ladder is tested without a
 * database, and the year file it produces (scripts/bcp/build-year.ts) can be
 * read and edited by hand before it ships. The ladder, agreed in the scope:
 *
 *   1. feast      an author whose feast day is today (authors.feast_day, DD/MM)
 *   2. hand       a hand pick for the date
 *   3. lessons    a text that cites the chapters of today's lessons
 *   4. season     the season's pick (lib/liturgical/season-pick.ts)
 *
 * No text is offered twice within 30 days, except the season's pick, which is
 * the floor and may repeat. The lessons rung also lets an author rest for a
 * week, because the most-citing authors (Cyril's lectures, Tertullian) would
 * otherwise take a quarter of the year.
 */

import { addDays } from './calendar'
import { chaptersOf, readingsFor } from './lessons'
import { BOOKS } from './books'
import { resolveSeason, type Season } from '../year'

export type CorpusText = {
  slug: string
  title: string
  author: string
  /** 'DD/MM', as authors.feast_day stores it. */
  feastDay: string | null
  wordCount: number | null
  /** Scripture citations by chapter: { 'John.6': 3 }. */
  chapters: Record<string, number>
}

export type Pick = {
  date: string
  slug: string
  title: string
  author: string
  rule: 'feast' | 'hand' | 'lessons' | 'season'
  /** One line for the reviewer and the page: why this text today. */
  why: string
}

export const NO_REPEAT_DAYS = 30
/** A lesson match skips an author picked by the lessons rule this recently. */
export const AUTHOR_GAP_DAYS = 7
/** Lesson matches need at least this many citations of the day's chapters. */
export const MIN_LESSON_SCORE = 2

/**
 * Published texts no rung may offer, with the reason. A day's pick is the
 * page's invitation to read, so it must be readable in English.
 */
export const EXCLUDED_SLUGS: Record<string, string> = {
  // The library's Book III is the Latin of Migne's edition: the ANF left it
  // untranslated, so the body has no English (checked 22 Dec 2026).
  'the-stromata-book-iii': 'Body is untranslated Latin.',
}

const iso = (d: Date) => d.toISOString().slice(0, 10)
const ddmm = (d: Date) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`

/** Prefer a sitting's read: 1,500–8,000 words first, then shorter, then longer. */
function readability(t: CorpusText): number {
  const w = t.wordCount ?? 0
  if (w >= 1500 && w <= 8000) return 0
  if (w < 1500) return 1
  return 2 + w / 1_000_000
}

export function lessonScore(t: CorpusText, chapters: string[]): number {
  return chapters.reduce((n, c) => n + Math.min(t.chapters[c] ?? 0, 3), 0)
}

export function buildYear(opts: {
  start: Date
  days: number
  corpus: CorpusText[]
  handPicks?: Record<string, string>              // 'YYYY-MM-DD' → slug
  seasonPicks: Record<Season, string | null>       // season → slug
}): Pick[] {
  const corpus = opts.corpus.filter((t) => !(t.slug in EXCLUDED_SLUGS))
  const bySlug = new Map(corpus.map((t) => [t.slug, t]))
  const lastUsed = new Map<string, number>()
  const authorLast = new Map<string, number>()
  const out: Pick[] = []
  const fresh = (t: CorpusText, i: number) => {
    const last = lastUsed.get(t.slug)
    return last === undefined || i - last >= NO_REPEAT_DAYS
  }

  for (let i = 0; i < opts.days; i++) {
    const date = addDays(opts.start, i)
    const readings = readingsFor(date)
    const take = (t: CorpusText, rule: Pick['rule'], why: string) => {
      lastUsed.set(t.slug, i)
      if (rule === 'lessons') authorLast.set(t.author, i)
      out.push({ date: iso(date), slug: t.slug, title: t.title, author: t.author, rule, why })
    }

    // 1. An author's feast day.
    const feast = corpus
      .filter((t) => t.feastDay === ddmm(date) && fresh(t, i))
      .sort((a, b) => readability(a) - readability(b) || a.slug.localeCompare(b.slug))[0]
    if (feast) { take(feast, 'feast', `Today the church remembers ${feast.author}.`); continue }

    // 2. A hand pick.
    const hand = opts.handPicks?.[iso(date)]
    const handText = hand ? bySlug.get(hand) : undefined
    if (handText) { take(handText, 'hand', "The editor's pick for the day."); continue }

    // 3. A text that cites today's lessons.
    const chapters = chaptersOf(readings)
    const scored = corpus
      .filter((t) => fresh(t, i) && !(i - (authorLast.get(t.author) ?? -Infinity) < AUTHOR_GAP_DAYS))
      .map((t) => ({ t, score: lessonScore(t, chapters) }))
      .filter((x) => x.score >= MIN_LESSON_SCORE)
      .sort((a, b) => b.score - a.score || readability(a.t) - readability(b.t) || a.t.slug.localeCompare(b.t.slug))
    if (scored[0]) {
      const t = scored[0].t
      const cited = chapters.filter((c) => t.chapters[c]).slice(0, 3).map((c) => { const [b, n] = c.split('.'); return `${BOOKS[b] ?? b} ${n}` })
      take(t, 'lessons', `Cites today's lessons (${cited.join(', ')}).`)
      continue
    }

    // 4. The season's pick.
    const season = resolveSeason(date).season
    const seasonText = opts.seasonPicks[season] ? bySlug.get(opts.seasonPicks[season]!) : undefined
    if (seasonText) { take(seasonText, 'season', 'The reading for the season.'); continue }
  }
  return out
}

