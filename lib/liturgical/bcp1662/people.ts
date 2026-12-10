/**
 * Who the 1662 Kalendar remembers: a short card for each red-letter holy day
 * and black-letter name, for a reader arriving cold (Keith, 10 Dec 2026).
 * Drafted, then approved by the editor (Keith, 10 Dec 2026); the words live in
 * people.json, keyed by the red-letter key or the black-letter 'MM-DD'.
 *
 * A card shows on the day the calendar keeps the name: a red-letter day on
 * the date the 1928 rules keep it (so a moved feast takes its card with it),
 * a black-letter name only when it is kept, not when a Sunday or a holy
 * season sets it aside.
 */

import data from './people.json'
import { mmdd, resolveBcpDay } from './calendar'

import type { Person } from './people-shared'
export type { Person, Place } from './people-shared'

const PEOPLE = new Map<string, Person>((data.people as Person[]).map((p) => [p.key, p]))

export function personByKey(key: string): Person | null {
  return PEOPLE.get(key) ?? null
}

/** The card for a date, or null when the calendar keeps no name that day. */
export function rememberedOn(date: Date): Person | null {
  const day = resolveBcpDay(date)
  if (day.holyDay) return PEOPLE.get(day.holyDay.key) ?? null
  if (day.commemoration) return PEOPLE.get(mmdd(date)) ?? null
  return null
}
