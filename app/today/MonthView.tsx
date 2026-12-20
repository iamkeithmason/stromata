import Link from 'next/link'
import { FIRST_DAY, LAST_DAY, monthName, monthSlug, type MonthDay } from '@/lib/liturgical/bcp1662/month'

export type MonthAuthor = { name: string; slug: string }

/**
 * The Kalendar for one month, as the 1662 book prints it and as the 1928
 * rules keep it that year: every day, its holy day in the rubric colour, its
 * Sunday, the name it remembers, the library's authors who keep a feast that
 * day, and the text the calendar picks. Moveable feasts sit on the date they
 * fall on this year. Each date links to its day page.
 */
export function MonthView({ year, m0, days, authors }: {
  year: number; m0: number; days: MonthDay[]; authors: Record<string, MonthAuthor[]>
}) {
  const prev = (m0 + 11) % 12
  const next = (m0 + 1) % 12
  // A neighbouring month gets a link only when some of it has day pages.
  const lastOf = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10)
  const firstOf = (y: number, m: number) => new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
  const prevYear = m0 === 0 ? year - 1 : year
  const nextYear = m0 === 11 ? year + 1 : year
  const hasPrev = lastOf(prevYear, prev) >= FIRST_DAY
  const hasNext = firstOf(nextYear, next) <= LAST_DAY

  const monthLink = (m: number, text: string, align: string) => (
    <Link prefetch={false}
      href={`/today/${monthSlug(m)}`}
      className={`inline-flex items-center ${align}`}
      style={{ color: 'var(--gold-ink)', minHeight: 44 }}
      data-umami-event="today-month-open"
      data-umami-event-from="today-month"
      data-umami-event-month={monthSlug(m)}
    >
      {text}
    </Link>
  )

  return (
    <article style={{ maxWidth: 'var(--reading-measure)' }} className="mx-auto font-serif">
      <p className="kicker mb-3">The Book of Common Prayer, 1662</p>
      <h1 className="text-3xl md:text-4xl leading-tight mb-3" style={{ color: 'var(--ink)' }}>
        {monthName(m0)} {year}
      </h1>
      <p className="mb-2" style={{ color: 'var(--ink-soft)', fontSize: 'var(--text-prose)' }}>
        The month in the Prayer Book&rsquo;s calendar: its holy days, its Sundays and the names it remembers.
        Open a day for its psalms and lessons{days.some((d) => d.pick) ? ' and the text from the library chosen to read with them' : ''}.
      </p>
      <p className="text-sm mb-6" style={{ color: 'var(--ink-mute)' }}>
        <span style={{ color: 'var(--season-feast)' }}>✠</span> holy day
        <span className="mx-2">·</span><span style={{ color: 'var(--gold-ink)' }}>•</span> remembered in the calendar
        <span className="mx-2">·</span><span style={{ color: 'var(--gold-ink)' }}>●</span> feast of an author in the library
      </p>

      <ol style={{ borderTop: '1px solid var(--rule)' }}>
        {days.map((d) => {
          const lib = authors[d.ddmm] ?? []
          const red = d.mark === 'red'
          // The date and the day's name are one link to the day page, so a
          // plain weekday is as tappable as a feast and there is one link per day.
          const head = (
            <>
              <span className="block">
                <span className="block" style={{ color: red ? 'var(--season-feast)' : 'var(--ink)', fontSize: 'var(--text-xl)', lineHeight: 1, fontWeight: d.mark === 'sunday' ? 600 : 400 }}>
                  {d.day}
                </span>
                <span className="caption block mt-1" style={{ color: 'var(--ink-mute)' }}>{d.weekday.slice(0, 3)}</span>
              </span>
              <span className="block min-w-0" style={{ color: 'var(--ink-soft)' }}>
                {d.name && (
                  <span className="block" style={{ color: red ? 'var(--season-feast)' : 'var(--ink)', fontSize: 'var(--text-prose)', lineHeight: 1.3 }}>
                    {red && <span aria-hidden>✠ </span>}
                    <span style={d.linked ? { textDecoration: 'underline', textUnderlineOffset: '3px', textDecorationColor: 'var(--gold-rule)' } : undefined}>{d.name}</span>
                  </span>
                )}
                {(d.movedFrom || d.moveable) && (
                  <span className="block text-sm" style={{ color: 'var(--ink-mute)' }}>
                    {d.movedFrom ? `Moved here from ${d.movedFrom} under the 1928 rules` : `Moves with Easter; falls here in ${year}`}
                  </span>
                )}
                {d.remembers && (
                  <span className="block italic">
                    <span aria-hidden style={{ color: 'var(--gold-ink)' }}>• </span>
                    {d.remembers}
                  </span>
                )}
                {!d.name && !d.remembers && d.linked && (
                  <span className="block text-sm" style={{ color: 'var(--ink-mute)' }}>Psalms and lessons</span>
                )}
              </span>
            </>
          )
          const grid = 'grid grid-cols-[3rem_minmax(0,1fr)] gap-x-4'
          return (
            <li key={d.date} className="py-2" style={{ borderBottom: '1px solid var(--rule)' }}>
              {d.linked ? (
                <Link prefetch={false}
                  href={`/today/${d.date}`}
                  className={`${grid} py-1 no-underline`}
                  style={{ minHeight: 44 }}
                  data-umami-event="today-open"
                  data-umami-event-from="today-month"
                  data-umami-event-date={d.date}
                >
                  {head}
                </Link>
              ) : (
                <div className={`${grid} py-1`}>{head}</div>
              )}
              {(lib.length > 0 || d.pick) && (
                <div className="pl-16" style={{ color: 'var(--ink-soft)' }}>
                  {lib.map((a) => (
                    <p key={a.slug}>
                      <span aria-hidden style={{ color: 'var(--gold-ink)' }}>● </span>
                      <Link prefetch={false}
                        href={`/authors/${a.slug}`}
                        className="inline-flex items-center"
                        style={{ minHeight: 44, color: 'var(--ink)', textDecoration: 'underline', textUnderlineOffset: '3px', textDecorationColor: 'var(--gold-rule)' }}
                        data-umami-event="author-open"
                        data-umami-event-from="today-month"
                        data-umami-event-author={a.name}
                      >
                        {a.name}
                      </Link>
                      <span className="text-sm" style={{ color: 'var(--ink-mute)' }}> · feast day</span>
                    </p>
                  ))}
                  {d.pick && (
                    <p className="text-sm pb-1" style={{ color: 'var(--ink-mute)' }}>
                      Read: <em style={{ color: 'var(--ink-soft)' }}>{d.pick.title}</em>, {d.pick.author}
                    </p>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>

      <nav aria-label="Other months" className="mt-8 grid grid-cols-3 items-center gap-2 text-sm">
        <span>{hasPrev && monthLink(prev, `← ${monthName(prev)}`, 'justify-start')}</span>
        <span className="text-center">
          <Link prefetch={false} href="/today" className="inline-flex items-center justify-center" style={{ color: 'var(--ink-soft)', minHeight: 44 }} data-umami-event="today-open" data-umami-event-from="today-month">
            Today
          </Link>
        </span>
        <span className="text-right">{hasNext && monthLink(next, `${monthName(next)} →`, 'justify-end')}</span>
      </nav>

      <p className="text-sm mt-10 leading-relaxed" style={{ color: 'var(--ink-mute)' }}>
        Names from the Kalendar of the 1662 book. Where two holy days meet, the rules of the 1928 book decide, and
        a remembrance that falls on a Sunday or a holy season is printed but not kept. The colours are the
        site&rsquo;s own; the Prayer Book names none.
        {days.some((d) => !d.linked) && ' The calendar runs from Advent 2026 to 17 January 2028, so days outside it have no page yet.'}
        {days.some((d) => d.linked && !d.pick) && ' A text from the library is chosen for each day from 18 January 2027.'}
      </p>
    </article>
  )
}
