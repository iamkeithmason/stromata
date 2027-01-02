/**
 * What the Browse menu offers, in order. One list for the desktop panel and the
 * phone menu, so the two cannot drift (STR-213).
 */
export type BrowseDestination = { key: string; href: string; label: string; note: string }

export const BROWSE: BrowseDestination[] = [
  { key: 'themes', href: '/themes', label: 'Themes', note: 'Prayer, martyrdom, the Trinity' },
  { key: 'traditions', href: '/traditions', label: 'Traditions', note: 'Patristic to Methodist' },
  { key: 'eras', href: '/eras', label: 'Eras', note: 'The apostles to 1900' },
  { key: 'locations', href: '/locations', label: 'Locations', note: 'Where the authors lived' },
  { key: 'scripture', href: '/scripture', label: 'Scripture', note: 'Who cites which verse' },
]
