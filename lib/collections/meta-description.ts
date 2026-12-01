/**
 * A search-result description from an editor's introduction.
 *
 * Search engines show roughly the first 155 characters. Rather than a hard cut,
 * keep whole sentences that fit; if the first sentence alone is too long, cut
 * at a word boundary and add an ellipsis. Markdown emphasis is stripped, since
 * the snippet is plain text. Returns null for an empty introduction, so the
 * caller falls back to its generic line.
 */
export function metaDescriptionFrom(intro: string | null | undefined, max = 155): string | null {
  const text = (intro ?? '')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return null
  if (text.length <= max) return text

  const sentences = text.match(/[^.!?]+[.!?]+["'”’)]*\s*/g) ?? []
  let out = ''
  for (const s of sentences) {
    if ((out + s).trim().length > max) break
    out += s
  }
  if (out.trim()) return out.trim()

  const cut = text.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > 60 ? cut.slice(0, space) : cut).replace(/[,;:\s]+$/, '')}…`
}
