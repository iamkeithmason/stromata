'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'
import type { TodayEntry, TodayLesson } from '@/lib/liturgical/bcp1662/today'
import type { Pick } from '@/lib/liturgical/bcp1662/picks'
import { readingMinutes } from '@/lib/reading-time'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'
import { displayBookName } from '@/lib/scripture/books'
import { YearRibbon } from './YearRibbon'
import { BookCover } from '@/app/components/BookCover'
import { LancetArch } from '@/app/components/LancetArch'

export type TodayDay = Omit<TodayEntry, 'pick'> & {
  pick: (Pick & {
    summary: string | null
    wordCount: number | null
    authorSlug: string | null
    cover: { accessionNumber: number | null; genre: string | null; deathYear: number | null; traditionSlug: string | null }
    portrait: { imageUrl: string | null; focusX: number | null; focusY: number | null; zoom: number | null; eraSlug: string | null }
  }) | null
}

/** Where /today remembers the last London date this browser saw it. */
const LAST_SEEN = 'stromata-today-last'

const isoLondon = () => londonDate(new Date()).toISOString().slice(0, 10)
const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)

export function TodayView({ days, serverDate, cites }: { days: TodayDay[]; serverDate: string; cites: Record<string, number> }) {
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
        <section aria-labelledby="today-pick" className="mt-8 pt-6" style={{ borderTop: '1px solid var(--gold-rule)' }}>
          <p className="kicker-gold mb-4" id="today-pick">From the library</p>
          <div className="flex gap-5 md:gap-8 items-start">
            {/* The cover is the same link as the title, so it is hidden from
                assistive tech and the keyboard; the title carries the name. */}
            <Link
              href={`/texts/${day.pick.slug}`}
              aria-hidden
              tabIndex={-1}
              className="shrink-0 w-[104px] md:w-[160px] transition-opacity hover:opacity-80"
              data-umami-event="text-open"
              data-umami-event-from="today-page"
              data-umami-event-text={day.pick.slug}
            >
              <BookCover
                fluid
                title={day.pick.title}
                authorName={day.pick.author}
                deathYear={day.pick.cover.deathYear}
                accessionNumber={day.pick.cover.accessionNumber}
                traditionSlug={day.pick.cover.traditionSlug}
                genre={day.pick.cover.genre}
                index={0}
              />
            </Link>
            <div className="min-w-0">
              <h2 className="font-serif italic" style={{ fontSize: 'clamp(1.4rem, 3vw, 2rem)', fontWeight: 400, lineHeight: 1.2 }}>
                <Link
                  href={`/texts/${day.pick.slug}`}
                  className="transition-opacity hover:opacity-70"
                  style={{ color: 'var(--ink)', textDecoration: 'none' }}
                  data-umami-event="text-open"
                  data-umami-event-from="today-page"
                  data-umami-event-text={day.pick.slug}
                >
                  {day.pick.title}
                </Link>
              </h2>
              <Byline pick={day.pick} />
              <p className="font-serif italic text-sm mt-3" style={{ color: 'var(--gold-ink)' }}>{day.pick.why}</p>
              <div className="hidden md:block">
                <PickBody pick={day.pick} />
              </div>
            </div>
          </div>
          <div className="md:hidden">
            <PickBody pick={day.pick} />
          </div>
        </section>
      )}

      <YearRibbon ribbon={day.ribbon} />

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <Office title="Morning Prayer" psalms={day.morning.psalms} proper={day.properPsalms} lessons={day.morning.lessons} cites={cites} />
        <Office title="Evening Prayer" psalms={day.evening.psalms} proper={day.properPsalms} lessons={day.evening.lessons} cites={cites} />
      </div>

      <section className="mt-10 pt-6 font-serif" style={{ borderTop: '1px solid var(--rule)', color: 'var(--ink-soft)' }}>
        {tomorrow && (
          <p className="mb-3">
            <span className="kicker mr-2">Tomorrow</span>
            {tomorrow.pick ? (
              <>
                <em style={{ color: 'var(--ink)' }}>{tomorrow.pick.title}</em>, {tomorrow.pick.author}
                <span style={{ color: 'var(--ink-mute)' }}> · {tomorrow.heading}</span>
              </>
            ) : tomorrow.heading}
          </p>
        )}
        <p>
          <span className="kicker mr-2">Next holy day</span>
          {day.next.name}, {day.next.dateLabel}
          <span style={{ color: 'var(--ink-mute)' }}> · in {day.next.inDays} {day.next.inDays === 1 ? 'day' : 'days'}</span>
        </p>
      </section>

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

/** The author's lancet-arch portrait beside their name, linking to their page. */
function Byline({ pick }: { pick: NonNullable<TodayDay['pick']> }) {
  const arch = (
    <span aria-hidden className="shrink-0 block w-[36px] md:w-[48px]" style={{ aspectRatio: '200 / 380' }}>
      <LancetArch
        initial={pick.author.charAt(0)}
        label=""
        imageUrl={pick.portrait.imageUrl}
        focusX={pick.portrait.focusX}
        focusY={pick.portrait.focusY}
        zoom={pick.portrait.zoom}
        eraSlug={pick.portrait.eraSlug}
        seed={pick.authorSlug ?? pick.author}
      />
    </span>
  )
  if (!pick.authorSlug) {
    return <p className="flex items-center gap-2.5 font-serif mt-2" style={{ color: 'var(--ink-soft)' }}>{arch}{pick.author}</p>
  }
  return (
    <Link
      href={`/authors/${pick.authorSlug}`}
      className="flex items-center gap-3 font-serif mt-2 transition-opacity hover:opacity-70"
      style={{ color: 'var(--ink-soft)', minHeight: 44, textDecoration: 'none' }}
      data-umami-event="author-open"
      data-umami-event-from="today-page"
      data-umami-event-author={pick.author}
    >
      {arch}
      {pick.author}
    </Link>
  )
}

/** The summary and the way in. Beside the cover on wide screens, below it on phones. */
function PickBody({ pick }: { pick: NonNullable<TodayDay['pick']> }) {
  return (
    <>
      {pick.summary && (
        <p className="font-serif leading-relaxed mt-4" style={{ color: 'var(--ink-soft)' }}>{pick.summary}</p>
      )}
      <p className="mt-3">
        <Link
          href={`/texts/${pick.slug}`}
          className="inline-flex items-center font-serif"
          style={{ color: 'var(--gold-ink)', minHeight: 44, borderBottom: '1px solid var(--gold-rule)' }}
          data-umami-event="text-open"
          data-umami-event-from="today-page"
          data-umami-event-text={pick.slug}
        >
          Begin reading →
        </Link>
        {pick.wordCount ? (
          <span className="caption ml-3" style={{ color: 'var(--ink-mute)' }}>~ {readingMinutes(pick.wordCount)} min</span>
        ) : null}
      </p>
    </>
  )
}
