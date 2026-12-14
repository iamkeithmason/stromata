import { notFound } from 'next/navigation'
import Link from 'next/link'
import { SiteHeader } from '@/app/components/SiteHeader'
import { todayEntry } from '@/lib/liturgical/bcp1662/today'
import { isDayInRange } from '@/lib/liturgical/bcp1662/month'
import { lessonSteps } from '@/lib/liturgical/bcp1662/passages'
import { LessonsReader } from '../../LessonsReader'

/**
 * /today/2027-01-25/lessons: the day's psalms and lessons in the Revised
 * Version, in the order Morning and Evening Prayer read them, to be worked
 * through one after another (direction B2, Keith, 10 Dec 2026). The words
 * are rendered here, on the server, into a page cached for the week; only
 * the marks a reader makes as they go live in the browser.
 *
 * Kept out of search: the text is Scripture the /scripture pages already
 * carry, and the day page is the one to be found.
 */
export const revalidate = 604800

export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  if (!isDayInRange(slug)) return {}
  const e = todayEntry(new Date(`${slug}T00:00:00Z`))
  return {
    title: `The lessons for ${e.dateLabel} – The Stromata`,
    description: `The psalms and lessons appointed in the 1662 Book of Common Prayer for ${e.dateLabel}, in the Revised Version.`,
    alternates: { canonical: `/today/${slug}/lessons` },
    robots: { index: false, follow: true },
  }
}

export default async function LessonsPage({ params }: Props) {
  const { slug } = await params
  if (!isDayInRange(slug)) notFound()
  const d = new Date(`${slug}T00:00:00Z`)
  const e = todayEntry(d)
  return (
    <div className="page-vellum min-h-screen" style={{ paddingTop: '4rem' }}>
      <SiteHeader breadcrumb={<Link prefetch={false} href="/today">Today</Link>} />
      <main id="main-content" className="content-shell py-10 md:py-14">
        <LessonsReader date={slug} dateLabel={e.dateLabel} heading={e.heading} steps={lessonSteps(d)} />
      </main>
    </div>
  )
}
