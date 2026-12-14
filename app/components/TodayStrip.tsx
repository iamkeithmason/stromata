'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'

export type StripDay = { date: string; heading: string }

/**
 * One line under the seasonal panel: the day's name in the 1662 Prayer Book,
 * linking to /today. The home page is cached for an hour, so it carries a few
 * days and the browser picks the London date; nothing shows before launch.
 */
export function TodayStrip({ days, serverDate, launch }: { days: StripDay[]; serverDate: string; launch: string }) {
  // Rendered on the server for the server's day, so nothing below it moves
  // when it hydrates; the browser then corrects the day if midnight in London
  // has passed since the page was cached.
  const [today, setToday] = useState(serverDate)
  useEffect(() => setToday(londonDate(new Date()).toISOString().slice(0, 10)), [])
  const day = today >= launch ? days.find((d) => d.date === today) : undefined
  if (!day) return null
  return (
    <section className="content-shell pt-6">
      <Link prefetch={false}
        href="/today"
        className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center transition-opacity hover:opacity-70"
        style={{ fontFamily: 'var(--serif)', fontSize: 'var(--text-base)', color: 'var(--ink-soft)', textDecoration: 'none', minHeight: 44 }}
        data-umami-event="today-open"
        data-umami-event-from="today-strip"
      >
        <span className="kicker shrink-0">Today in the Prayer Book</span>
        <span aria-hidden style={{ color: 'var(--gold)', fontSize: 'var(--text-sm)' }}>{/* em-dash-ok: a gold rule ornament, not punctuation */}—</span>
        <span style={{ fontStyle: 'italic' }}>{day.heading}</span>
        <span aria-hidden style={{ color: 'var(--gold-ink)' }}>→</span>
      </Link>
    </section>
  )
}
