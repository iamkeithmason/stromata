/**
 * The reader-facing form of a text's translation note.
 *
 * About 270 published texts carry an internal pipeline clause at the end of
 * `translation_notes`, written when they were imported, e.g.
 *   "… Author d. 430. — copyright pre-verified (author pre-1900; PD English translation identified)."
 * It records how the copyright check was passed; it means nothing to a reader
 * and reads like a log line on the page (jury review, 7 Dec 2026). The stored
 * row keeps it, as the record of the check; every public surface (the text page,
 * the markdown download, the PDF) shows the note without it.
 */
const PIPELINE_CLAUSE = /\s*[—–-]+\s*copyright pre-verified\b[^]*$/i

export function publicTranslationNote(note: string | null | undefined): string | null {
  if (!note) return null
  const cleaned = note.replace(PIPELINE_CLAUSE, '').trim()
  return cleaned || null
}
