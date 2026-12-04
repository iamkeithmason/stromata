import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { SiteHeader } from '@/app/components/SiteHeader'
import { LAUNCH, todayWindow } from '@/lib/liturgical/bcp1662/today'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'
import { TodayView, type TodayDay } from './TodayView'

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
  author: { name: string; slug: string | null } | null
}

export default async function TodayPage() {
  const window = todayWindow()
  const slugs = window.map((d) => d.pick?.slug).filter((s): s is string => !!s)

  const rows = slugs.length
    ? (orThrow(
        await createPublicClient()
          .from('texts')
          .select('slug, summary, word_count, author:authors(name, slug)')
          .eq('published', true)
          .in('slug', slugs),
        'the today page',
      ) as unknown as Row[])
    : []
  const bySlug = new Map(rows.map((r) => [r.slug, r]))

  // A pick whose text has since been unpublished is dropped, never linked.
  const days: TodayDay[] = window.map((d) => {
    const row = d.pick ? bySlug.get(d.pick.slug) : undefined
    return {
      ...d,
      pick: d.pick && row
        ? { ...d.pick, summary: row.summary, wordCount: row.word_count, authorSlug: row.author?.slug ?? null }
        : null,
    }
  })

  return (
    <div className="page-vellum min-h-screen" style={{ paddingTop: '4rem' }}>
      <SiteHeader breadcrumb={null} />
      <main id="main-content" className="content-shell py-10 md:py-14">
        <TodayView days={days} serverDate={window[1].date} />
      </main>
    </div>
  )
}
