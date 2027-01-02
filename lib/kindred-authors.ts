/**
 * kindred-authors — which six authors an author page offers at its foot.
 *
 * Until Jan 2027 the row took the first six names in the alphabet from the same
 * tradition, so half the library's authors were never offered by anyone.
 *
 * Each candidate is scored on three things: what the two authors write about
 * (theme overlap, where a rare shared theme counts for more than Salvation),
 * how close their eras are (a distant one counts against, so Pliny is not offered
 * an eighteenth-century Scot), and whether they share a tradition. Other traditions
 * are allowed, because some have one or two authors. Ties break on the name.
 */
import type { LibraryText } from '@/lib/read-next-library'

export type KindredAuthor = { id: string; name: string; traditionId: string | null; eraSlug: string | null }

export const KINDRED_LIMIT = 6

/** Themes are worth up to 1; these are set against that. */
const SAME_ERA = 0.6
/** Eras apart at which the period stops helping; beyond it, it counts against. */
const ERA_REACH = 3
const SAME_TRADITION = 0.25

type Profile = Map<string, number>

/**
 * Each author's themes, as the share of their texts that carry it, weighted down
 * the more authors there are who write on it. Shares, not counts, so Augustine's
 * 208 texts do not outweigh everyone. Authors with no published text are absent.
 */
export function themeProfiles(library: LibraryText[]): Map<string, Profile> {
  const counts = new Map<string, { texts: number; themes: Profile }>()
  for (const t of library) {
    if (!t.authorId) continue
    const a = counts.get(t.authorId) ?? { texts: 0, themes: new Map() }
    a.texts++
    for (const s of t.themeSlugs) a.themes.set(s, (a.themes.get(s) ?? 0) + 1)
    counts.set(t.authorId, a)
  }
  const writers = new Map<string, number>()
  for (const { themes } of counts.values()) for (const s of themes.keys()) writers.set(s, (writers.get(s) ?? 0) + 1)
  return new Map([...counts].map(([id, { texts, themes }]) => [
    id,
    new Map([...themes].map(([s, n]) => [s, (n / texts) * Math.log(1 + counts.size / writers.get(s)!)])),
  ]))
}

/** Cosine similarity: 0 with no theme in common, 1 for the same mix. */
function overlap(a: Profile, b: Profile): number {
  let dot = 0
  for (const [s, w] of a) dot += w * (b.get(s) ?? 0)
  if (dot === 0) return 0
  const length = (p: Profile) => Math.sqrt([...p.values()].reduce((sum, w) => sum + w * w, 0))
  return dot / (length(a) * length(b))
}

/** `eraOrder` is every era's slug, earliest first. */
export function pickKindredAuthors<T extends KindredAuthor>(
  self: KindredAuthor, authors: T[], library: LibraryText[], eraOrder: string[], limit = KINDRED_LIMIT,
): T[] {
  const profiles = themeProfiles(library)
  const mine: Profile = profiles.get(self.id) ?? new Map()
  const selfEra = eraOrder.indexOf(self.eraSlug ?? '')
  const score = (a: T) => {
    const era = eraOrder.indexOf(a.eraSlug ?? '')
    const near = selfEra < 0 || era < 0 ? 0 : Math.max(-1, 1 - Math.abs(selfEra - era) / ERA_REACH)
    return overlap(mine, profiles.get(a.id)!)
      + SAME_ERA * near
      + (self.traditionId && a.traditionId === self.traditionId ? SAME_TRADITION : 0)
  }
  return authors
    .filter(a => a.id !== self.id && profiles.has(a.id))
    .map(a => ({ a, s: score(a) }))
    .sort((x, y) => y.s - x.s || (x.a.name < y.a.name ? -1 : x.a.name > y.a.name ? 1 : 0))
    .slice(0, limit)
    .map(x => x.a)
}
