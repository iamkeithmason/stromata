import Link from 'next/link'
import type { Season } from '@/lib/liturgical/year'
import { LancetArch } from '@/app/components/LancetArch'
import { readingMinutes } from '@/lib/reading-time'
import { SEASON_FILL } from './YearRibbon'
import type { TodaySurface } from './DayArticle'
import type { TodayDay } from './TodayView'

/** A quote that opens with the source's own quotation mark gets no decorative pair, or it would read ““. */
const OPENS_WITH_QUOTE_MARK = /^…?[“"‘']/

type Pick = NonNullable<TodayDay['pick']>

// The homepage seasonal panel's reversed-out palette and label.
const LABEL: React.CSSProperties = {
  fontFamily: 'var(--serif-smallcaps)',
  fontFeatureSettings: '"smcp" 1',
  fontSize: 'var(--text-sm)',
  letterSpacing: '0.08em',
  color: 'var(--on-dark-gold)',
}
const CTA: React.CSSProperties = {
  fontFamily: 'var(--serif)',
  color: 'var(--on-dark-gold)',
  textDecoration: 'underline',
  textUnderlineOffset: '3px',
  textDecorationColor: 'var(--on-dark-gold-soft)',
}
const CORNER_R = 14

/**
 * The day's text, laid out as the homepage's SeasonalPanel (Keith, 4 Dec):
 * concave-cornered plaque in the season's colour, inset gold keyline, the
 * author's lancet portrait where the panel has its own, and the whole plaque
 * one link to the text. One <Link> wraps everything, so the CTA and portrait
 * are visual affordances only and a click sends exactly one text-open.
 * The author's page stays one click away from the text page itself.
 */
export function PickPanel({ pick, season, from, afterPerson = false }: { pick: Pick; season: Season; from: TodaySurface; afterPerson?: boolean }) {
  const ground = SEASON_FILL[season]
  const concave = ['0% 0%', '100% 0%', '0% 100%', '100% 100%']
    .map((at) => `radial-gradient(circle at ${at}, transparent ${CORNER_R}px, ${ground} ${CORNER_R}px)`)
    .join(', ')
  const minutes = pick.wordCount ? `~ ${readingMinutes(pick.wordCount)} min` : null
  // On a library author's feast day the panel leads with the person, and the
  // text becomes the call to read (Keith, 4 Dec).
  // After the person card, the person has been named: the panel offers the text.
  const feast = pick.rule === 'feast' && !afterPerson
  const cta = feast ? pick.title : 'Begin reading'

  return (
    <section aria-labelledby="today-pick" className="mt-8">
      <div
        className="seasonal-plaque p-3 sm:p-7"
        style={{
          backgroundImage: concave,
          backgroundSize: '51% 51%',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'top left, top right, bottom left, bottom right',
          filter: 'var(--shadow-panel-drop)',
        }}
      >
        <Link prefetch={false}
          href={`/texts/${pick.slug}`}
          data-umami-event="text-open"
          data-umami-event-from={from}
          data-umami-event-text={pick.slug}
          data-umami-event-quote={pick.quote ? String(pick.quote.rank) : undefined}
          className="block px-4 py-6 sm:px-8 sm:py-7 no-underline border border-[color:var(--gold-border)] transition-[border-color] hover:border-[color:var(--gold-border-strong)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--gold)] focus-visible:border-[color:var(--gold-border-strong)]"
          style={{ boxShadow: 'var(--shadow-panel)' }}
        >
          {/* Phone first: heading, then the portrait beside the call to read,
              then the summary. From sm up the portrait takes a right-hand
              column spanning both rows, as on the homepage. */}
          <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] sm:grid-rows-[auto_1fr] sm:gap-x-10">
            <div className="min-w-0 sm:col-start-1 sm:row-start-1">
              <p id="today-pick" style={{ ...LABEL, fontSize: 'var(--text-base)', marginBottom: '1rem' }}>
                {feast ? (from === 'today-page' ? '✠ Today the church remembers' : '✠ On this day the church remembers') : '✠ From the library'}
              </p>
              <h2
                style={{
                  fontFamily: 'var(--serif)',
                  fontStyle: 'italic',
                  fontSize: 'clamp(1.875rem, 5vw, 3rem)',
                  fontWeight: 400,
                  color: 'var(--on-dark)',
                  lineHeight: 1.08,
                  marginBottom: '0.5rem',
                }}
              >
                {feast ? pick.author : pick.title}
              </h2>
              <p
                style={{
                  fontFamily: 'var(--serif)',
                  fontStyle: 'italic',
                  fontSize: 'var(--text-base)',
                  color: 'var(--on-dark-gold)',
                  letterSpacing: '0.02em',
                  marginBottom: '1.5rem',
                }}
              >
                {feast ? (pick.feastNote ? `Feast day · ${pick.feastNote}` : 'Feast day') : afterPerson && pick.rule === 'feast' ? 'Chosen for the feast day.' : from === 'today-page' ? pick.why : pick.why.replace(/\btoday's\b/g, "the day's").replace(/\bToday's\b/g, "The day's")}
              </p>
            </div>

            {/* Portrait. On phones the row is pulled up, as on the homepage:
                the arch starts 18% down its box, so there is empty frame above. */}
            <div className="-mt-6 mb-2 flex items-center gap-4 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:mb-0 sm:block sm:self-start">
              <div className="w-[120px] shrink-0 sm:w-[clamp(140px,18vw,150px)]">
                <div className="opacity-90" style={{ aspectRatio: '200 / 380' }}>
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
                </div>
                <p
                  className={feast ? 'hidden' : 'mt-2 hidden text-center sm:block'}
                  style={{ fontFamily: 'var(--serif)', fontSize: 'var(--text-sm)', color: 'var(--on-dark-mute)' }}
                >
                  {pick.author}
                </p>
              </div>

              {/* Phone only: the call to read beside the portrait. */}
              <div className="min-w-0 sm:hidden">
                <p style={{ ...LABEL, marginBottom: '0.4rem' }}>Read for the day</p>
                <span style={{ ...CTA, fontSize: 'var(--text-prose)', lineHeight: 1.3 }}>
                  {cta}{' '}→
                </span>
                {!feast && (
                  <p style={{ fontFamily: 'var(--serif)', fontSize: 'var(--text-base)', color: 'var(--on-dark-mute)', marginTop: '0.5rem' }}>
                    {pick.author}
                  </p>
                )}
                {minutes && (
                  <p style={{ fontFamily: 'var(--serif)', fontSize: 'var(--text-sm)', color: 'var(--on-dark-mute)' }}>{minutes}</p>
                )}
              </div>
            </div>

            <div className="min-w-0 sm:col-start-1 sm:row-start-2">
              {pick.quote ? (
                <>
                  <hr style={{ borderColor: 'var(--on-dark-rule)', borderTopWidth: '1px', marginBottom: '1.25rem' }} />
                  {/* A line from the text itself, in place of the summary: the
                      reader hears the author before deciding to read. Word for
                      word from the body; an ellipsis marks a cut. */}
                  <blockquote
                    className="text-[length:var(--text-prose)] leading-[1.55] sm:text-[length:var(--text-xl)] sm:leading-[1.65]"
                    style={{ fontFamily: 'var(--serif)', fontStyle: 'italic', color: 'var(--on-dark)', maxWidth: '46ch', whiteSpace: 'pre-line' }}
                  >
                    <span className="sr-only">From the text: </span>
                    {!OPENS_WITH_QUOTE_MARK.test(pick.quote.display) && (
                      <span aria-hidden="true" style={{ color: 'var(--on-dark-gold)' }}>“</span>
                    )}
                    {pick.quote.display}
                    {!OPENS_WITH_QUOTE_MARK.test(pick.quote.display) && (
                      <span aria-hidden="true" style={{ color: 'var(--on-dark-gold)' }}>”</span>
                    )}
                  </blockquote>
                </>
              ) : pick.summary && (
                <>
                  <hr style={{ borderColor: 'var(--on-dark-rule)', borderTopWidth: '1px', marginBottom: '1.25rem' }} />
                  <p
                    className="text-[length:var(--text-prose)] leading-[1.6] sm:text-[length:var(--text-xl)] sm:leading-[1.75]"
                    style={{ fontFamily: 'var(--serif)', color: 'var(--on-dark-body)', maxWidth: '46ch' }}
                  >
                    {pick.summary}
                  </p>
                </>
              )}
              <div className="hidden sm:block" style={{ marginTop: '1.5rem' }}>
                <p style={{ ...LABEL, marginBottom: '0.4rem' }}>Read for the day</p>
                <span style={{ ...CTA, fontSize: 'var(--text-xl)' }}>{cta}{' '}→</span>
                {minutes && (
                  <span style={{ fontFamily: 'var(--serif)', fontSize: 'var(--text-sm)', color: 'var(--on-dark-mute)', marginLeft: '0.75rem' }}>
                    {minutes}
                  </span>
                )}
              </div>
            </div>
          </div>
        </Link>
      </div>
    </section>
  )
}
