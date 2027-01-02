/**
 * The admin's navigation: three surfaces, one per tempo of work, between the
 * Overview and Analytics.
 *
 *   Acquire  finding and fetching new texts   (weekly, mostly agents)
 *   Review   deciding what goes live          (in batches, often on a phone)
 *   Steward  looking after what is published  (as needed)
 *
 * Pure data and path matching, so "every admin page belongs somewhere" is a
 * test (nav.test.ts) rather than a hope. Adding an admin index page means
 * adding it here.
 */

export type NavItem = { label: string; href: string }
export type NavSection = {
  id: 'overview' | 'acquire' | 'review' | 'steward' | 'analytics'
  label: string
  /** Where the section's own tab goes: its most used page. */
  href: string
  items: NavItem[]
}

export const ADMIN_NAV: NavSection[] = [
  { id: 'overview', label: 'Overview', href: '/admin', items: [] },
  {
    id: 'acquire',
    label: 'Acquire',
    href: '/admin/pipeline',
    items: [
      { label: 'Pipeline', href: '/admin/pipeline' },
      { label: 'Sourcer', href: '/admin/sourcer' },
    ],
  },
  {
    id: 'review',
    label: 'Review',
    href: '/admin/review',
    items: [
      { label: 'Queue', href: '/admin/review' },
      { label: 'Drafts', href: '/admin/drafts' },
      { label: 'Sections', href: '/admin/review/sections' },
      { label: 'Paragraphs', href: '/admin/review/paragraphs' },
      { label: 'Begin with', href: '/admin/review/begin-with' },
      { label: 'Author bios', href: '/admin/review/authors' },
    ],
  },
  {
    id: 'steward',
    label: 'Steward',
    href: '/admin/texts',
    items: [
      { label: 'Library', href: '/admin/texts' },
      { label: 'Collections', href: '/admin/collections' },
      { label: 'Authors', href: '/admin/authors' },
      { label: 'Readings', href: '/admin/readings' },
      { label: 'Print editions', href: '/admin/print-editions' },
      { label: 'Themes', href: '/admin/themes' },
      { label: 'Eras', href: '/admin/eras' },
      { label: 'Traditions', href: '/admin/traditions' },
      { label: 'Locations', href: '/admin/locations' },
    ],
  },
  { id: 'analytics', label: 'Analytics', href: '/admin/analytics', items: [] },
]

const within = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

export type ActiveNav = {
  section: NavSection
  item: NavItem | null
  /** The path is a listed page itself, not something opened from it. */
  isIndex: boolean
}

/** Where a path sits in the navigation. Null for the login page and anything unlisted. */
export function activeNav(pathname: string): ActiveNav | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (path === '/admin') return { section: ADMIN_NAV[0], item: null, isIndex: true }

  // Longest match wins: /admin/review/sections/x is Sections, not Queue.
  let best: { section: NavSection; item: NavItem | null; href: string } | null = null
  for (const section of ADMIN_NAV) {
    if (section.id === 'overview') continue // '/admin' prefixes everything
    const candidates = section.items.length ? section.items : [null]
    for (const item of candidates) {
      const href = item?.href ?? section.href
      if (within(path, href) && (!best || href.length > best.href.length)) best = { section, item, href }
    }
  }
  return best && { section: best.section, item: best.item, isIndex: path === best.href }
}
