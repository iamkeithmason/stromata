import { SiteHeader } from '@/app/components/SiteHeader'
import { LAUNCH, todayWindow } from '@/lib/liturgical/bcp1662/today'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'
import { TodayView } from './TodayView'
import { loadDays } from './load'

// Hourly, like the home page. The day turns over at midnight in London, so the
// page carries yesterday to two days ahead and the browser shows the right one
// (TodayView); an hour's cache can never be a whole day out of date.
export const revalidate = 3600

export function generateMetadata() {
  const live = londonDate().toISOString().slice(0, 10) >= LAUNCH
  return {
    title: 'Today in the Prayer Book – The Stromata',
    description:
      "The day in the 1662 Book of Common Prayer: its name, its psalms and lessons, and a text from the library to read with them.",
    alternates: { canonical: '/today' },
    // Unlisted until launch day (18 January 2027).
    ...(live ? {} : { robots: { index: false, follow: false } }),
  }
}

export default async function TodayPage() {
  const window = todayWindow()
  const { days, cites, feasts } = await loadDays(window)

  return (
    <div className="page-vellum min-h-screen" style={{ paddingTop: '4rem' }}>
      <SiteHeader breadcrumb={null} />
      <main id="main-content" className="content-shell py-10 md:py-14">
        <TodayView days={days} serverDate={window[1].date} cites={cites} feasts={feasts} />
      </main>
    </div>
  )
}
