import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { SiteHeader } from '@/app/components/SiteHeader'
import { LAUNCH, todayWindow } from '@/lib/liturgical/bcp1662/today'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'
import { TodayView, type TodayDay, type FeastAuthor } from './TodayView'

// Hourly, like the home page. The day turns over at midnight in London, so the
// page carries yesterday to two days ahead and the browser shows the right one
// (TodayView); an hour's cache can never be a whole day out of date.
export const revalidate = 3600

export function generateMetadata() {
  const live = londonDate().toISOString().slice(0, 10) >= LAUNCH
  return {
    title: 'Today in the Prayer Book — The Stromata',
    description:
      "The day in the 1662 Book of Common Prayer: its name, its psalms and lessons, and a text from the library to read with them.",
    alternates: { canonical: '/today' },
    // Unlisted until launch day (18 January 2027).
    ...(live ? {} : { robots: { index: false, follow: false } }),
  }
}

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

export default async function TodayPage() {
  const window = todayWindow()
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
    }
  })

  return (
    <div className="page-vellum min-h-screen" style={{ paddingTop: '4rem' }}>
      <SiteHeader breadcrumb={null} />
      <main id="main-content" className="content-shell py-10 md:py-14">
        <TodayView days={days} serverDate={window[1].date} cites={cites} feasts={feasts} />
      </main>
    </div>
  )
}
