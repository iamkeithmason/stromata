/**
 * serial-end: a reader reached the end of a serial's part, so its signup box came on screen.
 * A threshold event like `text-read` (which fires at 75%): no `from`, at most once per session
 * per text. Together with the form's confirmed count it says whether few signups means few
 * readers or little interest.
 */

const KEY = 'stromata:serial-end'

/** Session ledger of texts already counted. A blocked or broken store reads as empty. */
export function serialEndSeen(storage: Pick<Storage, 'getItem'>, slug: string): boolean {
  try {
    return (storage.getItem(KEY) ?? '').split(' ').includes(slug)
  } catch {
    return false
  }
}

export function markSerialEnd(storage: Pick<Storage, 'getItem' | 'setItem'>, slug: string): void {
  if (serialEndSeen(storage, slug)) return
  try {
    storage.setItem(KEY, [storage.getItem(KEY), slug].filter(Boolean).join(' '))
  } catch {}
}

/**
 * Whether the box being on screen means somebody got there. A crawler that renders the page in
 * one very tall window "sees" the end without scrolling, so a page still at the top never counts.
 */
export function reachedEnd(isIntersecting: boolean, scrollY: number): boolean {
  return isIntersecting && scrollY > 0
}
