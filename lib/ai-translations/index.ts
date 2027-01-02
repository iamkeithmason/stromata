/**
 * Unreviewed AI translations, and the label every surface owes them.
 *
 * Keith's ruling (2 Jan 2027): a short AI translation may be published without a specialist's
 * review where no free human translation exists, if the page says so plainly at the top and shows
 * the original. The label is keyed on the slugs here, so it cannot be dropped by an edit to a text's
 * notes. Each work is one entry in WORKS.
 */
import { AGAINST_THE_PAULICIANS } from './against-the-paulicians'
import { LIBRI_CAROLINI } from './libri-carolini'
import type { AiTranslatedText, AiTranslation } from './types'

const WORKS: AiTranslation[] = [LIBRI_CAROLINI, AGAINST_THE_PAULICIANS]

export type { AiTranslatedText, AiTranslation } from './types'

export function aiTranslationForCollection(slug: string): AiTranslation | null {
  return WORKS.find(w => w.collectionSlug === slug) ?? null
}

export function aiTranslationForText(slug: string): { work: AiTranslation; text: AiTranslatedText } | null {
  for (const work of WORKS) {
    if (Object.hasOwn(work.texts, slug)) return { work, text: work.texts[slug] }
  }
  return null
}

/** The label in one plain sentence or two: the page, the downloads and the PDF all use it. */
export function aiTranslationLabel(work: AiTranslation): string {
  return `${work.model}, an AI model, translated this from ${work.edition}. No ${work.language} scholar has checked it, so please check the ${work.language} before you quote it.`
}

export type ChapterRow = { id: string; label: string; spoken: string; subject: string; textSlug: string | null }

/** Every part of the work in order, marked with its text's slug where that text is published. */
export function chapterRows(work: AiTranslation, publishedSlugs: Iterable<string>) {
  const published = new Set(publishedSlugs)
  const slugById = new Map(
    Object.entries(work.texts).filter(([slug]) => published.has(slug)).map(([slug, t]) => [t.id, slug]),
  )
  return work.books.map(book => {
    const key = book.numeral.toLowerCase()
    const row = (id: string, label: string, spoken: string, subject: string): ChapterRow =>
      ({ id, label, spoken, subject, textSlug: slugById.get(id) ?? null })
    return {
      numeral: book.numeral,
      subject: book.subject,
      chapterCount: book.chapters.length,
      rows: [
        row(`${key}-preface`, 'Pref.', `the preface to Book ${book.numeral}`, book.preface),
        ...book.chapters.map((subject, i) => row(`${key}-${i + 1}`, String(i + 1), `Book ${book.numeral}, chapter ${i + 1}`, subject)),
      ],
    }
  })
}
