'use client'
import { useEffect, useState } from 'react'
import { returnLanding } from '@/lib/analytics/return-landing'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'
import { getHistory } from '@/lib/reading-history'

function getISOWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
  return `${d.getUTCFullYear()}-W${weekNo}`
}

/**
 * Fires `reader-return` when a device visits in a different ISO week from its
 * previous visit — the Growth Model's North Star, measured as an event.
 *
 * Mounted in the root layout, so this effect runs at the earliest paint of the
 * session: the moment the deferred tracker is LEAST likely to exist. Calling
 * `window.umami?.track()` directly here silently dropped the event on the
 * floor — across the site's whole history `reader-return` never once reached
 * Umami. Everything therefore runs inside the tracker-ready callback.
 *
 * The week marker is written inside it too, not before. Advancing the marker
 * when the tracker never loaded spends the reader's return without reporting
 * it: they would be recorded as "seen this week" while the event that made
 * that worth knowing was never sent.
 *
 * `landing` says what the reader came back to (lib/analytics/return-landing.ts).
 * It is worked out while rendering, not in the effect: a text page records its
 * own visit in an effect that runs before this one, after which every text would
 * look already read. Rendering finishes before any effect starts.
 */
export function TrackReaderReturn() {
  const [landing] = useState(() =>
    typeof window === 'undefined' ? null : returnLanding(window.location.pathname, getHistory())
  )
  useEffect(
    () =>
      whenTrackerReady((tracker) => {
        const currentWeek = getISOWeekKey()
        const lastWeek = localStorage.getItem('stromata-last-week')
        if (lastWeek && lastWeek !== currentWeek) tracker.track('reader-return', { landing })
        localStorage.setItem('stromata-last-week', currentWeek)
      }),
    [landing]
  )
  return null
}
