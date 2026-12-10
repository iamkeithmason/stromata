/**
 * The "Back to <text>" link on a scripture chapter page. The tooltip in a text
 * records where the reader came from in sessionStorage, with the page it sends
 * them to, so the cached chapter page shows the link only on that arrival.
 */
export const BACK_KEY = 'stromata-scripture-back'

export type BackLink = { href: string; title: string; to: string }

/** The stored link, if it was made for this chapter page; else null. */
export function backLinkFor(raw: string | null, pathname: string): BackLink | null {
  if (!raw) return null
  try {
    const b = JSON.parse(raw) as Partial<BackLink>
    if (typeof b.href !== 'string' || !b.href.startsWith('/texts/') || typeof b.title !== 'string' || typeof b.to !== 'string') return null
    return safeDecode(b.to) === safeDecode(pathname) ? (b as BackLink) : null
  } catch {
    return null
  }
}

function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}
