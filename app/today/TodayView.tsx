'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'
import { DayArticle, type TodayDay, type FeastAuthor } from './DayArticle'

export type { TodayDay, FeastAuthor }

/** Where /today remembers the last London date this browser saw it. */
const LAST_SEEN = 'stromata-today-last'

const isoLondon = () => londonDate(new Date()).toISOString().slice(0, 10)
const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

export function TodayView({ days, serverDate, cites, feasts }: { days: TodayDay[]; serverDate: string; cites: Record<string, number>; feasts: Record<string, FeastAuthor[]> }) {
  const router = useRouter()
  const [date, setDate] = useState(serverDate)
  // The cached page carries yesterday to two days ahead. A copy older than
  // that cannot show today, so it asks for a fresh render instead of
  // showing a wrong day.
  const [stale, setStale] = useState(false)

  useEffect(() => {
    const today = isoLondon()
    if (days.some((d) => d.date === today)) setDate(today)
    else { setStale(true); router.refresh() }

    // today-page-view on every visit; today-return once per day, when this
    // browser has seen /today on an earlier day. The gap is in days. The date
    // is stored only once the events have gone, so a visit the tracker never
    // saw (blocked, or the reader left first) does not swallow the next return.
    let last: string | null = null
    try { last = localStorage.getItem(LAST_SEEN) } catch { /* storage blocked */ }
    const gap = last && last < today ? daysBetween(last, today) : null
    return whenTrackerReady((t) => {
      t.track('today-page-view')
      if (gap !== null) t.track('today-return', { gap })
      try { localStorage.setItem(LAST_SEEN, today) } catch { /* storage blocked */ }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (stale) {
    return <p className="font-serif text-center py-20" style={{ color: 'var(--ink-mute)' }}>Turning the page to today…</p>
  }

  const i = Math.max(0, days.findIndex((d) => d.date === date))
  return <DayArticle day={days[i]} tomorrow={days[i + 1]} cites={cites} feasts={feasts} from="today-page" />
}
