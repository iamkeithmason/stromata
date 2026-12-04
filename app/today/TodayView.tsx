'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'
import type { TodayEntry, TodayLesson } from '@/lib/liturgical/bcp1662/today'
import type { Pick } from '@/lib/liturgical/bcp1662/picks'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'
import { displayBookName } from '@/lib/scripture/books'
import { YearRibbon } from './YearRibbon'
import { PickPanel } from './PickPanel'
import { LancetArch, LANCET_TIGHT_RATIO } from '@/app/components/LancetArch'

export type TodayDay = Omit<TodayEntry, 'pick'> & {
  pick: (Pick & {
    summary: string | null
    wordCount: number | null
    authorSlug: string | null
    /** On an author's feast day, where the day is kept (authors.feast_day_note). */
    feastNote: string | null
    portrait: Portrait
  }) | null
}

type Portrait = { imageUrl: string | null; focusX: number | null; focusY: number | null; zoom: number | null; eraSlug: string | null }
export type FeastAuthor = { name: string; slug: string; portrait: Portrait }

/** Where /today remembers the last London date this browser saw it. */
const LAST_SEEN = 'stromata-today-last'

const isoLondon = () => londonDate(new Date()).toISOString().slice(0, 10)
const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

type Feasts = Record<string, FeastAuthor[]>

export function TodayView({ days, serverDate, cites, feasts }: { days: TodayDay[]; serverDate: string; cites: Record<string, number>; feasts: Feasts }) {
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
  const day = days[i]
  const tomorrow = days[i + 1]

  return (
    <article style={{ maxWidth: 'var(--reading-measure)' }} className="mx-auto">
      <p className="kicker mb-3">The Book of Common Prayer, 1662</p>
      <p className="font-serif mb-2" style={{ color: 'var(--ink-soft)', fontSize: 'var(--text-base)' }}>{day.dateLabel}</p>
      <h1 className="font-serif text-3xl md:text-4xl leading-tight mb-2" style={{ color: 'var(--ink)' }}>
        {day.heading}
      </h1>
      {day.subheading && (
        <p className="font-serif italic" style={{ color: 'var(--ink-soft)' }}>{day.subheading}</p>
      )}
      {day.notes.map((n) => (
        <p key={n} className="font-serif text-sm mt-1" style={{ color: 'var(--ink-mute)' }}>{n}</p>
      ))}

      {day.pick && (
        <PickPanel
          pick={day.pick}
          season={day.ribbon.segments.find((g) => g.from <= day.ribbon.at && day.ribbon.at <= g.to)!.season}
        />
      )}

      <YearRibbon ribbon={day.ribbon} />

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <Office title="Morning Prayer" psalms={day.morning.psalms} proper={day.properPsalms} lessons={day.morning.lessons} cites={cites} />
        <Office title="Evening Prayer" psalms={day.evening.psalms} proper={day.properPsalms} lessons={day.evening.lessons} cites={cites} />
      </div>

      <ComingUp day={day} tomorrow={tomorrow} feasts={feasts} />

      <p className="font-serif text-sm mt-10 leading-relaxed" style={{ color: 'var(--ink-mute)' }}>
        Lessons from the 1871 Table of Lessons, checked against an 1880 Prayer Book; the psalms follow the
        thirty-day course. Where two holy days meet, the rules of the 1928 book decide. The day changes at
        midnight in London.
      </p>
    </article>
  )
}

function Office({ title, psalms, proper, lessons, cites }: { title: string; psalms: string; proper: boolean; lessons: TodayLesson[]; cites: Record<string, number> }) {
  return (
    <section>
      <h2 className="font-serif italic text-lg mb-3" style={{ color: 'var(--ink)' }}>{title}</h2>
      <dl className="font-serif" style={{ color: 'var(--ink-soft)' }}>
        <div className="py-2" style={{ borderBottom: '1px solid var(--rule)' }}>
          <dt className="caption" style={{ color: 'var(--ink-mute)' }}>{proper ? 'Proper psalms' : 'Psalms'}</dt>
          <dd>{psalms}</dd>
        </div>
        {lessons.map((l) => (
          <div key={l.label} className="py-2" style={{ borderBottom: '1px solid var(--rule)' }}>
            <dt className="caption" style={{ color: 'var(--ink-mute)' }}>{l.label}</dt>
            <dd>
              {l.ref}
              {l.alternative && <span style={{ color: 'var(--ink-mute)' }}> or {l.alternative}</span>}
              {l.chapters.filter((c) => cites[c]).map((c) => {
                const [book, chapter] = c.split('.')
                const name = `${displayBookName(book)} ${chapter}`
                const n = cites[c]
                return (
                  <Link
                    key={c}
                    href={`/scripture/${encodeURIComponent(name)}`}
                    className="flex items-center text-sm"
                    style={{ color: 'var(--gold-ink)', minHeight: 44 }}
                    data-umami-event="scripture-lookup"
                    data-umami-event-from="today-page"
                  >
                    {n === 1 ? 'One text' : `${n} texts`} in the library on {name} →
                  </Link>
                )
              })}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * The week ahead, as a row of lancets: every day with a holy day, a
 * remembrance in the 1662 calendar or a library author's feast, and tomorrow's
 * text whatever the day. A library author shows their portrait; a 1662
 * remembrance with no author here shows their initial; a red-letter day shows
 * a cross. A named day ahead is the page's reason to come back.
 */
function ComingUp({ day, tomorrow, feasts }: { day: TodayDay; tomorrow: TodayDay | undefined; feasts: Feasts }) {
  const rows = day.upcoming.filter(
    (u) => u.inDays === 1 || u.holyDay || u.remembers || feasts[u.ddmm]?.length,
  )
  return (
    <section aria-labelledby="coming-up" className="mt-12 pt-6 font-serif" style={{ borderTop: '1px solid var(--rule)' }}>
      <h2 id="coming-up" className="kicker mb-5">Coming up this week</h2>
      <ol className="grid gap-y-5 md:grid-cols-4 md:gap-x-6 md:gap-y-8">
        {rows.map((u) => {
          const authors = feasts[u.ddmm] ?? []
          const pick = u.inDays === 1 ? tomorrow?.pick : null
          // The face for the day: a library author on their feast first.
          // A holy day or remembrance outranks tomorrow's author, so a face
          // never sits beside a name that is not theirs.
          const blank = { imageUrl: null, focusX: null, focusY: null, zoom: null, eraSlug: null }
          const face = authors[0]
            ? { seed: authors[0].slug, initial: authors[0].name.charAt(0), ...authors[0].portrait }
            : u.holyDay
              ? { seed: u.date, initial: '✠', ...blank }
              : u.remembers
                ? { seed: u.date, initial: u.remembers.charAt(0), ...blank }
                : pick
                  ? { seed: pick.authorSlug ?? pick.author, initial: pick.author.charAt(0), ...pick.portrait }
                  : { seed: u.date, initial: '✠', ...blank }
          return (
            <li key={u.date} className="flex items-start gap-4 md:flex-col md:gap-3">
              <div aria-hidden className="w-[52px] shrink-0 md:w-[84px]" style={{ aspectRatio: LANCET_TIGHT_RATIO }}>
                <LancetArch fit="tight" label="" initial={face.initial} imageUrl={face.imageUrl} focusX={face.focusX} focusY={face.focusY} zoom={face.zoom} eraSlug={face.eraSlug} seed={face.seed} />
              </div>
              <div className="min-w-0" style={{ color: 'var(--ink-soft)' }}>
                <p className="caption mb-1" style={{ color: 'var(--ink-mute)' }}>
                  {u.inDays === 1 ? 'Tomorrow' : u.dateLabel}
                </p>
                {u.holyDay && <p style={{ color: 'var(--ink)', fontSize: 'var(--text-prose)', lineHeight: 1.3 }}>{u.holyDay}</p>}
                {u.remembers && <p className="italic">{u.remembers}</p>}
                {authors.map((a) => (
                  <p key={a.slug}>
                    <Link
                      href={`/authors/${a.slug}`}
                      className="inline-flex items-center"
                      style={{ minHeight: 44, color: 'var(--ink)', fontSize: 'var(--text-prose)', textDecoration: 'underline', textUnderlineOffset: '3px', textDecorationColor: 'var(--gold-rule)' }}
                      data-umami-event="author-open"
                      data-umami-event-from="today-page"
                      data-umami-event-author={a.name}
                    >
                      {a.name}
                    </Link>
                    <span className="block text-sm" style={{ color: 'var(--gold-ink)' }}>Feast day · in the library</span>
                  </p>
                ))}
                {pick && (
                  <p className="mt-1">
                    <em style={{ color: 'var(--ink)' }}>{pick.title}</em>
                    <span style={{ color: 'var(--ink-mute)' }}>, {pick.author}</span>
                  </p>
                )}
                {u.inDays === 1 && !u.holyDay && !u.remembers && !authors.length && !pick && tomorrow && (
                  <p>{tomorrow.heading}</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {day.next.inDays > 7 && (
        <p className="mt-6" style={{ color: 'var(--ink-soft)' }}>
          <span className="kicker mr-2">Next holy day</span>
          {day.next.name}, {day.next.dateLabel}
          <span style={{ color: 'var(--ink-mute)' }}> · in {day.next.inDays} days</span>
        </p>
      )}
    </section>
  )
}
