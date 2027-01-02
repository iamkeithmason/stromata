/**
 * What the admin Overview tells Keith to do next.
 *
 * One rule: the work closest to being live comes first, because finishing it is
 * worth more than starting something new. Editorial extras on texts that are
 * already published come last. Pure, so the order is pinned by tests.
 *
 * A count of null means it could not be read. It is never treated as zero:
 * `unread` carries it to the page, which says so.
 */

export type WaitingCounts = {
  /** Approved in the review queue, not yet published. */
  approvedDrafts: number | null
  /** Unpublished texts with no decision yet (held ones excluded). */
  pendingDrafts: number | null
  /** Fetched prospects waiting for Keith to look over the output. */
  fetchedToReview: number | null
  /** Sourcer bundles not yet bridged into the pipeline. */
  sourcerBundles: number | null
  /** Collections with a drafted introduction and no live one. */
  introductions: number | null
  sections: number | null
  paragraphs: number | null
  beginWith: number | null
  authorBios: number | null
}

export type WaitingAction = { key: keyof WaitingCounts; title: string; href: string }

const s = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const ORDER: { key: keyof WaitingCounts; name: string; href: string; title: (n: number) => string }[] = [
  { key: 'approvedDrafts', name: 'approved drafts', href: '/admin/review', title: n => `Publish ${s(n, 'approved draft')}` },
  { key: 'pendingDrafts', name: 'drafts', href: '/admin/review', title: n => `Review ${s(n, 'draft')}` },
  { key: 'fetchedToReview', name: 'fetched texts', href: '/admin/pipeline#lane-review', title: n => `Check ${s(n, 'fetched text')} before import` },
  { key: 'sourcerBundles', name: 'Sourcer bundles', href: '/admin/sourcer', title: n => `Look over ${s(n, 'Sourcer bundle')}` },
  { key: 'introductions', name: 'collection introductions', href: '/admin/collections?show=introductions', title: n => `Edit ${s(n, 'collection introduction')}` },
  { key: 'sections', name: 'sections', href: '/admin/review/sections', title: n => `Approve sections for ${s(n, 'text')}` },
  { key: 'paragraphs', name: 'paragraph breaks', href: '/admin/review/paragraphs', title: n => `Approve paragraph breaks for ${s(n, 'text')}` },
  { key: 'beginWith', name: '“Begin with” picks', href: '/admin/review/begin-with', title: n => `Approve ${s(n, '“Begin with” pick')}` },
  { key: 'authorBios', name: 'author bios', href: '/admin/review/authors', title: n => `Approve ${s(n, 'author bio')}` },
]

export function waitingActions(counts: WaitingCounts): { next: WaitingAction | null; then: WaitingAction[]; unread: string[] } {
  const actions: WaitingAction[] = []
  const unread: string[] = []
  for (const { key, name, href, title } of ORDER) {
    const n = counts[key]
    if (n === null) unread.push(name)
    else if (n > 0) actions.push({ key, href, title: title(n) })
  }
  const [next = null, ...then] = actions
  return { next, then, unread }
}
