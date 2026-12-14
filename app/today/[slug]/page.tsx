import { notFound } from 'next/navigation'
import Link from 'next/link'
import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { SiteHeader } from '@/app/components/SiteHeader'
import { LAUNCH, todayEntry } from '@/lib/liturgical/bcp1662/today'
import { addDays, londonDate } from '@/lib/liturgical/bcp1662/calendar'
import { isDayInRange, monthDays, monthIndex, monthName, monthYear } from '@/lib/liturgical/bcp1662/month'
import { DayArticle } from '../DayArticle'
import { loadDays } from '../load'
import { MonthView, type MonthAuthor } from '../MonthView'

/**
 * /today/2027-01-25 (one day of the calendar) and /today/january (the
 * Kalendar for a month). One route, because both hang off /today and a date
 * and a month name never collide. Anything else is a 404, and day pages stop
 * at the ends of the range in lib/liturgical/bcp1662/month.ts, so the set of
 * pages a crawler can reach is finite.
 *
 * A day page never changes with the clock, so it caches for the week like
 * the other public pages. A month page picks its year from today's date
 * (monthYear), so for up to a week after a month turns it can show last
 * year's choice; the data is the same calendar either way.
 */
export const revalidate = 604800

export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ slug: string }> }

const live = () => londonDate().toISOString().slice(0, 10) >= LAUNCH
const unlisted = () => (live() ? {} : { robots: { index: false, follow: false } })

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  if (isDayInRange(slug)) {
    const e = todayEntry(new Date(`${slug}T00:00:00Z`))
    return {
      title: `${e.heading}, ${e.dateLabel} – The Stromata`,
      description: `${e.dateLabel} in the 1662 Book of Common Prayer: the day, its psalms and lessons, and a text from the library to read with them.`,
      alternates: { canonical: `/today/${slug}` },
      ...unlisted(),
    }
  }
  const m = monthIndex(slug)
  if (m !== null) {
    const year = monthYear(m, londonDate())
    return {
      title: `${monthName(m)} ${year} in the Prayer Book – The Stromata`,
      description: `The 1662 Kalendar for ${monthName(m)} ${year}: its holy days, Sundays and the names it remembers, with a text from the library for each day.`,
      alternates: { canonical: `/today/${slug}` },
      ...unlisted(),
    }
  }
  return {}
}

export default async function TodaySlugPage({ params }: Props) {
  const { slug } = await params
  if (isDayInRange(slug)) return <DayPage date={slug} />
  const m = monthIndex(slug)
  if (m !== null) return <MonthPage m0={m} />
  notFound()
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-vellum min-h-screen" style={{ paddingTop: '4rem' }}>
      <SiteHeader breadcrumb={<Link prefetch={false} href="/today">Today</Link>} />
      <main id="main-content" className="content-shell py-10 md:py-14">{children}</main>
    </div>
  )
}

async function DayPage({ date }: { date: string }) {
  const d = new Date(`${date}T00:00:00Z`)
  const { days, cites, feasts } = await loadDays([todayEntry(d), todayEntry(addDays(d, 1))])
  return (
    <Shell>
      <DayArticle day={days[0]} tomorrow={days[1]} cites={cites} feasts={feasts} from="today-day" />
    </Shell>
  )
}

async function MonthPage({ m0 }: { m0: number }) {
  const year = monthYear(m0, londonDate())
  const days = monthDays(year, m0)

  // Which picks are still published (an unpublished one is named nowhere),
  // and which library authors keep a feast this month. Small rows; no body.
  const slugs = days.map((d) => d.pick?.slug).filter((s): s is string => !!s)
  const published = slugs.length
    ? new Set((orThrow(
        await createPublicClient().from('texts').select('slug').eq('published', true).in('slug', slugs),
        'the month page',
      ) as { slug: string }[]).map((r) => r.slug))
    : new Set<string>()
  const authorRows = orThrow(
    await createPublicClient()
      .from('authors')
      .select('name, slug, feast_day')
      .eq('draft', false)
      .in('feast_day', days.map((d) => d.ddmm)),
    'the month page',
  ) as { name: string; slug: string; feast_day: string }[]
  const authors: Record<string, MonthAuthor[]> = {}
  for (const a of authorRows) (authors[a.feast_day] ??= []).push({ name: a.name, slug: a.slug })

  return (
    <Shell>
      <MonthView
        year={year}
        m0={m0}
        days={days.map((d) => ({ ...d, pick: d.pick && published.has(d.pick.slug) ? d.pick : null }))}
        authors={authors}
      />
    </Shell>
  )
}
