import Link from 'next/link'
import type { TodayEntry, TodayLesson } from '@/lib/liturgical/bcp1662/today'
import type { Pick } from '@/lib/liturgical/bcp1662/picks'
import type { DayQuote } from '@/lib/liturgical/bcp1662/quotes'
import type { WeekDay } from '@/lib/liturgical/bcp1662/month'
import { displayBookName } from '@/lib/scripture/books'
import { YearRibbon } from './YearRibbon'
import { PickPanel } from './PickPanel'
import { PersonCard } from './PersonCard'
import { LancetArch, LANCET_TIGHT_RATIO } from '@/app/components/LancetArch'

/**
 * One day of the 1662 calendar, as /today and the day pages show it. No
 * hooks and no 'use client', so a day page renders it on the server while
 * /today's client view (TodayView) renders it for the browser's London date.
 * `from` names the surface for every link's analytics.
 */

/** The page a day is shown on: /today, a day page, or (for links into days) the month. */
export type TodaySurface = 'today-page' | 'today-day'

export type TodayDay = Omit<TodayEntry, 'pick'> & {
  pick: (Pick & {
    summary: string | null
    /** A line from the text, shown in place of the summary (lib/liturgical/bcp1662/quotes.ts). */
    quote: DayQuote | null
    wordCount: number | null
    authorSlug: string | null
    /** On an author's feast day, where the day is kept (authors.feast_day_note). */
    feastNote: string | null
    portrait: Portrait
  }) | null
  /** Sunday to Saturday around the day, for the week strip. */
  week: WeekDay[]
  /** The neighbouring day pages, when they exist. */
  prevDay: string | null
  nextDay: string | null
  month: { slug: string; name: string }
}

type Portrait = { imageUrl: string | null; focusX: number | null; focusY: number | null; zoom: number | null; eraSlug: string | null }
export type FeastAuthor = { name: string; slug: string; portrait: Portrait }
type Feasts = Record<string, FeastAuthor[]>

/**
 * The first day with a pick (LAUNCH in today.ts). Written out rather than
 * imported: today.ts pulls in the year's picks file, and this component also
 * runs in the browser on /today. month.test.ts checks the two agree.
 */
export const PICKS_BEGIN = '2027-01-18'

const shortLabel = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`)
  return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${d.getUTCDate()}`
}

export function DayArticle({ day, tomorrow, cites, feasts, from }: {
  day: TodayDay; tomorrow: TodayDay | undefined; cites: Record<string, number>; feasts: Feasts; from: TodaySurface
}) {
  return (
    <article style={{ maxWidth: 'var(--reading-measure)' }} className="mx-auto">
      <WeekStrip day={day} from={from} />

      <p className="kicker mb-3 mt-8">The Book of Common Prayer, 1662</p>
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

      {day.remembered && <PersonCard person={day.remembered} from={from} />}

      {day.pick && (
        <PickPanel
          pick={day.pick}
          from={from}
          afterPerson={!!day.remembered}
          season={day.ribbon.segments.find((g) => g.from <= day.ribbon.at && day.ribbon.at <= g.to)!.season}
        />
      )}

      {!day.pick && day.date < PICKS_BEGIN && (
        <p className="font-serif text-sm mt-6" style={{ color: 'var(--ink-mute)' }}>
          A text from the library is chosen for each day from 18 January 2027.
        </p>
      )}

      <YearRibbon ribbon={day.ribbon} />

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <Office title="Morning Prayer" psalms={day.morning.psalms} proper={day.properPsalms} lessons={day.morning.lessons} cites={cites} from={from} />
        <Office title="Evening Prayer" psalms={day.evening.psalms} proper={day.properPsalms} lessons={day.evening.lessons} cites={cites} from={from} />
      </div>

      <p className="mt-6">
        <Link prefetch={false}
          href={`/today/${day.date}/lessons`}
          className="font-serif inline-flex items-center min-h-[44px] underline underline-offset-2"
          style={{ color: 'var(--accent)' }}
          data-umami-event="lessons-open"
          data-umami-event-from={from}
          data-umami-event-date={day.date}
        >
          Read the psalms and lessons in order →
        </Link>
      </p>

      <ComingUp day={day} tomorrow={tomorrow} feasts={feasts} from={from} />

      <DayNav day={day} from={from} />

      <p className="font-serif text-sm mt-10 leading-relaxed" style={{ color: 'var(--ink-mute)' }}>
        Lessons from the 1871 Table of Lessons, checked against an 1880 Prayer Book; the psalms follow the
        thirty-day course. Where two holy days meet, the rules of the 1928 book decide. The day changes at
        midnight in London.
      </p>
    </article>
  )
}

/**
 * The week around the day, Sunday to Saturday: a red-letter day in the
 * rubric colour with a cross, a Sunday in bold, a remembrance with a dot.
 * Each other day links to its own page; the day shown is marked, not linked.
 */
function WeekStrip({ day, from }: { day: TodayDay; from: TodaySurface }) {
  return (
    <nav aria-label="This week in the calendar" className="font-serif">
      <div className="flex items-baseline justify-between gap-4 mb-2">
        <p className="kicker">The week</p>
        <Link prefetch={false}
          href={`/today/${day.month.slug}`}
          className="inline-flex items-center text-sm"
          style={{ color: 'var(--gold-ink)', minHeight: 44 }}
          data-umami-event="today-month-open"
          data-umami-event-from={from}
          data-umami-event-month={day.month.slug}
        >
          All of {day.month.name} →
        </Link>
      </div>
      <ol className="grid grid-cols-7" style={{ borderTop: '1px solid var(--rule)', borderBottom: '1px solid var(--rule)' }}>
        {day.week.map((w) => {
          const current = w.date === day.date
          const colour = w.mark === 'red' ? 'var(--season-feast)' : w.linked || current ? 'var(--ink)' : 'var(--ink-mute)'
          // The cell shows "Mon 25"; a screen reader hears that, then the day's
          // name, so the spoken name starts with the visible one (WCAG 2.5.3).
          const cell = (
            <>
              <span className="caption block" style={{ color: current ? 'var(--ink-soft)' : 'var(--ink-mute)' }}>{w.weekdayShort}</span>
              <span className="block" style={{ color: colour, fontSize: 'var(--text-prose)', fontWeight: w.mark === 'sunday' || current ? 600 : 400, lineHeight: 1.2 }}>
                {w.day}
              </span>
              <span aria-hidden className="block text-xs" style={{ color: w.mark === 'red' ? 'var(--season-feast)' : 'var(--gold-ink)', minHeight: '1em' }}>
                {w.mark === 'red' ? '✠' : w.mark === 'black' ? '•' : ''}
              </span>
              {w.title && <span className="sr-only">, {w.title}</span>}
              {current && <span className="sr-only">, the day shown</span>}
            </>
          )
          return (
            <li key={w.date} className="text-center" aria-current={current ? 'date' : undefined}>
              {current || !w.linked ? (
                <span
                  className="block py-2"
                  style={current ? { background: 'var(--paper-deep)', boxShadow: 'inset 0 -2px 0 var(--gold)' } : undefined}
                >
                  {cell}
                </span>
              ) : (
                <Link prefetch={false}
                  href={`/today/${w.date}`}
                  className="block py-2 no-underline"
                  style={{ minHeight: 44 }}
                  data-umami-event="today-open"
                  data-umami-event-from={from}
                  data-umami-event-state="week-strip"
                  data-umami-event-date={w.date}
                >
                  {cell}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
      <p aria-hidden className="text-xs mt-2" style={{ color: 'var(--ink-mute)' }}>
        <span style={{ color: 'var(--season-feast)' }}>✠</span> holy day
        <span className="mx-2">·</span><span style={{ color: 'var(--gold-ink)' }}>•</span> remembered in the calendar
      </p>
    </nav>
  )
}

/** Yesterday and tomorrow by date, and the way back to today. */
function DayNav({ day, from }: { day: TodayDay; from: TodaySurface }) {
  const link = (date: string, text: string, align: string) => (
    <Link prefetch={false}
      href={`/today/${date}`}
      className={`inline-flex items-center ${align}`}
      style={{ color: 'var(--gold-ink)', minHeight: 44 }}
      data-umami-event="today-open"
      data-umami-event-from={from}
      data-umami-event-state="day-nav"
      data-umami-event-date={date}
    >
      {text}
    </Link>
  )
  return (
    <nav aria-label="Other days" className="mt-10 pt-4 font-serif grid grid-cols-3 items-center gap-2 text-sm" style={{ borderTop: '1px solid var(--rule)' }}>
      <span>{day.prevDay && link(day.prevDay, `← ${shortLabel(day.prevDay)}`, 'justify-start')}</span>
      <span className="text-center">
        {from === 'today-day' && (
          <Link prefetch={false}
            href="/today"
            className="inline-flex items-center justify-center"
            style={{ color: 'var(--ink-soft)', minHeight: 44 }}
            data-umami-event="today-open"
            data-umami-event-from={from}
            data-umami-event-state="day-nav"
          >
            Today
          </Link>
        )}
      </span>
      <span className="text-right">{day.nextDay && link(day.nextDay, `${shortLabel(day.nextDay)} →`, 'justify-end')}</span>
    </nav>
  )
}

function Office({ title, psalms, proper, lessons, cites, from }: { title: string; psalms: string; proper: boolean; lessons: TodayLesson[]; cites: Record<string, number>; from: TodaySurface }) {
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
                  <Link prefetch={false}
                    key={c}
                    href={`/scripture/${encodeURIComponent(name)}`}
                    className="flex items-center text-sm"
                    style={{ color: 'var(--gold-ink)', minHeight: 44 }}
                    data-umami-event="scripture-lookup"
                    data-umami-event-from={from}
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
function ComingUp({ day, tomorrow, feasts, from }: { day: TodayDay; tomorrow: TodayDay | undefined; feasts: Feasts; from: TodaySurface }) {
  const rows = day.upcoming.filter(
    (u) => u.inDays === 1 || u.holyDay || u.remembers || feasts[u.ddmm]?.length,
  )
  return (
    <section aria-labelledby="coming-up" className="mt-12 pt-6 font-serif" style={{ borderTop: '1px solid var(--rule)' }}>
      <h2 id="coming-up" className="kicker mb-5">{from === 'today-page' ? 'Coming up this week' : 'The week after'}</h2>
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
                  {u.inDays === 1 && from === 'today-page' ? 'Tomorrow' : u.dateLabel}
                </p>
                {u.holyDay && <p style={{ color: 'var(--ink)', fontSize: 'var(--text-prose)', lineHeight: 1.3 }}>{u.holyDay}</p>}
                {u.remembers && <p className="italic">{u.remembers}</p>}
                {authors.map((a) => (
                  <p key={a.slug}>
                    <Link prefetch={false}
                      href={`/authors/${a.slug}`}
                      className="inline-flex items-center"
                      style={{ minHeight: 44, color: 'var(--ink)', fontSize: 'var(--text-prose)', textDecoration: 'underline', textUnderlineOffset: '3px', textDecorationColor: 'var(--gold-rule)' }}
                      data-umami-event="author-open"
                      data-umami-event-from={from}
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
