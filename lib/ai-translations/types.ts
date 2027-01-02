export type AiTranslatedText = {
  /** Chapter id, e.g. "ii-21": the same id the collection page's list and its requests use. */
  id: string
  /** The original, one entry per top-level block of the English body (chapter title first). */
  original: string[]
  /** The scanned page this chapter starts on. */
  scanPage: string
}

export type AiTranslatedBook = {
  numeral: string
  subject: string
  preface: string
  /** One line each, in order: chapter 1 first. */
  chapters: string[]
}

export type AiTranslation = {
  /** The collection whose page lists the work's chapters; null for a work that is a single text. */
  collectionSlug: string | null
  work: string
  model: string
  /** The original's language: its name, and its code for the `lang` attribute. */
  language: string
  lang: string
  /** As it reads after "from". */
  edition: string
  scan: string
  /** Keyed by text slug. */
  texts: Record<string, AiTranslatedText>
  /** The chapter list on the collection page; empty for a single text. */
  books: AiTranslatedBook[]
}
