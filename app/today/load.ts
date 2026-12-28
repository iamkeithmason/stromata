import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import type { TodayEntry } from '@/lib/liturgical/bcp1662/today'
import { monthName, monthSlug, neighbours, weekOf } from '@/lib/liturgical/bcp1662/month'
import type { TodayDay, FeastAuthor } from './DayArticle'
import { quoteFor } from '@/lib/liturgical/bcp1662/quotes'
import picks2027 from '@/lib/liturgical/bcp1662/picks-2027.json'

// Every date each text is picked, so a returning text shows its next passage.
const SHOWINGS = new Map<string, string[]>()
for (const p of (picks2027 as { picks: { date: string; slug: string }[] }).picks) {
  const list = SHOWINGS.get(p.slug) ?? []
  list.push(p.date)
  SHOWINGS.set(p.slug, list)
}

/**
 * The library's rows for a run of calendar days: the picked texts (title,
 * summary, author portrait), which lesson chapters the library cites, and
 * which library authors keep a feast in the week ahead. Shared by /today and
 * the day pages. Small rows only; never a body.
 */

type Row = {
  slug: string
  summary: string | null
  word_count: number | null
  author: {
    name: string
    slug: string | null
    feast_day_note: string | null
    image_url: string | null
    image_focus_x: number | null
    image_focus_y: number | null
    image_zoom: number | null
    era: { slug: string } | null
  } | null
}

export async function loadDays(window: TodayEntry[]): Promise<{ days: TodayDay[]; cites: Record<string, number>; feasts: Record<string, FeastAuthor[]> }> {
  const slugs = window.map((d) => d.pick?.slug).filter((s): s is string => !!s)

  const rows = slugs.length
    ? (orThrow(
        await createPublicClient()
          .from('texts')
          .select('slug, summary, word_count, author:authors(name, slug, feast_day_note, image_url, image_focus_x, image_focus_y, image_zoom, era:eras(slug))')
          .eq('published', true)
          .in('slug', slugs),
        'the today page',
      ) as unknown as Row[])
    : []
  const bySlug = new Map(rows.map((r) => [r.slug, r]))

  // Which of the window's lesson chapters the library cites as a whole
  // chapter, and by how many texts. The /scripture page for a chapter lists
  // whole-chapter citations only, so a lesson links there only when that
  // page has something on it. A few hundred small rows; no body.
  const chapters = new Set(
    window.flatMap((d) => [...d.morning.lessons, ...d.evening.lessons].flatMap((l) => l.chapters)),
  )
  const books = [...new Set([...chapters].map((c) => c.split('.')[0]))]
  const refRows = books.length
    ? (orThrow(
        await createPublicClient()
          .from('text_scripture_references')
          .select('text_id, book, chapter, texts!inner(published)')
          .in('book', books)
          .is('verse_start', null)
          .eq('texts.published', true),
        'the today page',
      ) as unknown as { text_id: string; book: string; chapter: number }[])
    : []
  const citing = new Map<string, Set<string>>()
  for (const r of refRows) {
    const key = `${r.book}.${r.chapter}`
    if (!chapters.has(key)) continue
    if (!citing.has(key)) citing.set(key, new Set())
    citing.get(key)!.add(r.text_id)
  }
  const cites: Record<string, number> = Object.fromEntries([...citing].map(([k, v]) => [k, v.size]))

  // Library authors whose feast day falls in the window's week ahead, for the
  // "Coming up" list. Under fifty small rows in all; no body.
  const ddmms = [...new Set(window.flatMap((d) => d.upcoming.map((u) => u.ddmm)))]
  const feastRows = orThrow(
    await createPublicClient()
      .from('authors')
      .select('name, slug, feast_day, image_url, image_focus_x, image_focus_y, image_zoom, era:eras(slug)')
      .eq('draft', false)
      .in('feast_day', ddmms),
    'the today page',
  ) as unknown as {
    name: string; slug: string; feast_day: string; image_url: string | null
    image_focus_x: number | null; image_focus_y: number | null; image_zoom: number | null; era: { slug: string } | null
  }[]
  const feasts: Record<string, FeastAuthor[]> = {}
  for (const a of feastRows) {
    (feasts[a.feast_day] ??= []).push({
      name: a.name,
      slug: a.slug,
      portrait: { imageUrl: a.image_url, focusX: a.image_focus_x, focusY: a.image_focus_y, zoom: a.image_zoom, eraSlug: a.era?.slug ?? null },
    })
  }

  // A pick whose text has since been unpublished is dropped, never linked.
  const days: TodayDay[] = window.map((d) => {
    const row = d.pick ? bySlug.get(d.pick.slug) : undefined
    return {
      ...d,
      pick: d.pick && row
        ? {
            ...d.pick,
            summary: row.summary,
            quote: quoteFor(d.pick.slug, d.date, SHOWINGS.get(d.pick.slug) ?? [d.date]),
            wordCount: row.word_count,
            authorSlug: row.author?.slug ?? null,
            feastNote: d.pick.rule === 'feast' ? row.author?.feast_day_note ?? null : null,
            portrait: {
              imageUrl: row.author?.image_url ?? null,
              focusX: row.author?.image_focus_x ?? null,
              focusY: row.author?.image_focus_y ?? null,
              zoom: row.author?.image_zoom ?? null,
              eraSlug: row.author?.era?.slug ?? null,
            },
          }
        : null,
      week: weekOf(d.date),
      prevDay: neighbours(d.date).prev,
      nextDay: neighbours(d.date).next,
      month: { slug: monthSlug(Number(d.date.slice(5, 7)) - 1), name: monthName(Number(d.date.slice(5, 7)) - 1) },
    }
  })
  return { days, cites, feasts }
}
