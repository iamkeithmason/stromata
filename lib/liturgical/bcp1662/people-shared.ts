/**
 * The person card's types and display helpers, without the cards themselves,
 * so components that also run in the browser (/today) don't pull people.json
 * into the client bundle. The day's card arrives as data in TodayEntry.
 */

export type Place = { name: string; lat: number; lng: number; role: string; country: string | null }
export type Person = {
  key: string
  date: string
  letter: 'red' | 'black'
  kind: 'person' | 'people' | 'event'
  name: string
  lived: string | null
  summary: string
  places: Place[]
  portrait: { image_url: string; page_url: string; artist: string; work_date: string | null; licence: string } | null
  library_author: string | null
}

/** The portrait as served: a display-sized copy in public/people/, made once from Wikimedia Commons. */
export const portraitSrc = (p: Person) => `/people/${p.key.replace(/_/g, '-')}.webp`

/** The library's location pages, by slug, with their display names (the `locations` table). */
export const COUNTRY_NAMES: Record<string, string> = {
  'czech-republic': 'Czech Republic', egypt: 'Egypt', england: 'England', france: 'France', germany: 'Germany',
  iran: 'Iran', iraq: 'Iraq', ireland: 'Ireland', israel: 'Israel', italy: 'Italy', 'north-africa': 'North Africa',
  scotland: 'Scotland', spain: 'Spain', switzerland: 'Switzerland', syria: 'Syria', turkey: 'Turkey',
}

export const ROLE_WORDS: Record<string, string> = {
  born: 'born', lived: 'lived', bishop: 'bishop', died: 'died', buried: 'buried', shrine: 'shrine', event: 'where it happened',
}
