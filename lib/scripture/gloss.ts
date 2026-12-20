/**
 * The citation gloss beside a scripture chapter: for each verse, which library
 * texts cite it. Pure, so the chapter reader and its tests share one rule.
 *
 * A citation of a range (Matt. 3:13-17) is listed once, at the verse it starts
 * on, in the margin's short form, and under every verse it covers in the open
 * form a reader sees for the verse they came to. A whole-chapter citation
 * (verse_start null) goes at the head of the margin.
 */

export interface GlossRow {
  verse_start: number | null
  verse_end: number | null
  raw: string
  text: GlossText
}

export interface GlossText {
  slug: string
  title: string
  author: string | null
  genre: string | null
}

export interface GlossEntry {
  text: GlossText
  /** Verse label when the citation is a range, e.g. "13–17"; null for one verse. */
  span: string | null
}

export interface ChapterGloss {
  /** Texts citing the whole chapter. */
  chapter: GlossText[]
  /** verse → citations that start at it (the short margin form). */
  starts: Map<number, GlossEntry[]>
  /** verse → every citation covering it (the open form). */
  covers: Map<number, GlossEntry[]>
  /** Distinct texts citing anything in the chapter. */
  textCount: number
}

const bySortKey = (a: GlossEntry, b: GlossEntry) =>
  (a.text.author ?? '').localeCompare(b.text.author ?? '') || a.text.title.localeCompare(b.text.title)

function push(m: Map<number, GlossEntry[]>, v: number, e: GlossEntry) {
  const list = m.get(v) ?? []
  if (!list.some(x => x.text.slug === e.text.slug)) list.push(e)
  m.set(v, list)
}

export function buildGloss(rows: GlossRow[]): ChapterGloss {
  const chapter: GlossText[] = []
  const starts = new Map<number, GlossEntry[]>()
  const covers = new Map<number, GlossEntry[]>()
  const slugs = new Set<string>()

  for (const r of rows) {
    slugs.add(r.text.slug)
    if (r.verse_start == null) {
      if (!chapter.some(t => t.slug === r.text.slug)) chapter.push(r.text)
      continue
    }
    const end = r.verse_end != null && r.verse_end > r.verse_start ? r.verse_end : r.verse_start
    const entry: GlossEntry = { text: r.text, span: end > r.verse_start ? `${r.verse_start}–${end}` : null }
    push(starts, r.verse_start, entry)
    for (let v = r.verse_start; v <= end; v++) push(covers, v, entry)
  }

  for (const m of [starts, covers]) for (const list of m.values()) list.sort(bySortKey)
  chapter.sort((a, b) => (a.author ?? '').localeCompare(b.author ?? '') || a.title.localeCompare(b.title))
  return { chapter, starts, covers, textCount: slugs.size }
}

/** "Cyril of Jerusalem, Catechetical Lecture III" */
export function glossLabel(t: GlossText): string {
  return t.author ? `${t.author}, ${t.title}` : t.title
}

/** How many names the short gloss shows before "and N more". */
const SHORT_NAMES = 2

/** "Cyril of Jerusalem, Tertullian and 2 more": each author once. */
export function shortGloss(entries: GlossEntry[]): string {
  const all = [...new Set(entries.map(e => e.text.author ?? e.text.title))]
  const names = all.slice(0, SHORT_NAMES)
  const more = all.length - names.length
  return more > 0 ? `${names.join(', ')} and ${more} more` : names.join(', ')
}
