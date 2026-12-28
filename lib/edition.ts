// Presentation helpers for a text's edition notes in the reader rail.

/** Provenance notes longer than this fold behind a disclosure. */
export const PROVENANCE_INLINE_MAX = 280

/** True when an attribution is nothing but a URL, which reads badly as prose. */
export function isBareUrl(value: string): boolean {
  return /^https?:\/\/\S+$/.test(value.trim())
}

/** A short, readable label for a URL: its host without "www.". */
export function hostLabel(url: string): string {
  try {
    return new URL(url.trim()).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** A run of attribution text: plain prose, or a URL to render as a link. */
export type AttributionPart = { text: string; url?: string }

/**
 * Split a prose attribution into text and links, so a credit that cites its source by
 * address (Jewel's *Paper on Usury*, whose permission asks for a link to the original
 * article) is clickable. Punctuation closing the sentence stays outside the link.
 */
export function attributionParts(value: string): AttributionPart[] {
  const parts: AttributionPart[] = []
  let at = 0
  for (const match of value.matchAll(/https?:\/\/\S*[^\s.,;:!?)\]"'”’]/g)) {
    if (match.index > at) parts.push({ text: value.slice(at, match.index) })
    parts.push({ text: hostLabel(match[0]), url: match[0] })
    at = match.index + match[0].length
  }
  if (at < value.length) parts.push({ text: value.slice(at) })
  return parts
}
