import Link from 'next/link'
import type { Season } from '@/lib/liturgical/year'
import { BookCover } from '@/app/components/BookCover'
import { LancetArch } from '@/app/components/LancetArch'
import { readingMinutes } from '@/lib/reading-time'
import { SEASON_FILL } from './YearRibbon'
import type { TodayDay } from './TodayView'

type Pick = NonNullable<TodayDay['pick']>

// The homepage seasonal panel's reversed-out palette and label, so the day's
// pick reads as the same object: a plaque in the season's colour.
const LABEL: React.CSSProperties = {
  fontFamily: 'var(--serif-smallcaps)',
  fontFeatureSettings: '"smcp" 1',
  fontSize: 'var(--text-sm)',
  letterSpacing: '0.08em',
  color: 'var(--on-dark-gold)',
}
const CORNER_R = 14
const FOCUS =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--on-dark-gold)]'

/**
 * The day's text, set like the homepage's seasonal panel (concave-cornered
 * plaque, inset gold keyline, cream on the season's ground) with the book's
 * cover where the panel has its portrait. Unlike the panel it is not one big
 * link: the title, cover, author and "Begin reading" each go where they say.
 */
export function PickPanel({ pick, season }: { pick: Pick; season: Season }) {
  const ground = SEASON_FILL[season]
  const concave = ['0% 0%', '100% 0%', '0% 100%', '100% 100%']
    .map((at) => `radial-gradient(circle at ${at}, transparent ${CORNER_R}px, ${ground} ${CORNER_R}px)`)
    .join(', ')
  const textOpen = {
    'data-umami-event': 'text-open',
    'data-umami-event-from': 'today-page',
    'data-umami-event-text': pick.slug,
  }

  return (
    <section
      aria-labelledby="today-pick"
      className="mt-8 p-3 sm:p-6"
      style={{
        backgroundImage: concave,
        backgroundSize: '51% 51%',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'top left, top right, bottom left, bottom right',
        filter: 'var(--shadow-panel-drop)',
      }}
    >
      <div
        className="px-4 py-6 sm:px-8 sm:py-8"
        style={{ border: '1px solid var(--gold-border)', boxShadow: 'var(--shadow-panel)' }}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 sm:gap-x-10">
          <div className="min-w-0">
            <p id="today-pick" style={{ ...LABEL, fontSize: 'var(--text-base)', marginBottom: '0.9rem' }}>
              ✠ From the library
            </p>
            <h2
              style={{
                fontFamily: 'var(--serif)',
                fontStyle: 'italic',
                fontSize: 'clamp(1.5rem, 4.5vw, 2.75rem)',
                fontWeight: 400,
                lineHeight: 1.1,
                marginBottom: '0.5rem',
              }}
            >
              <Link href={`/texts/${pick.slug}`} className={`transition-opacity hover:opacity-80 ${FOCUS}`} style={{ color: 'var(--on-dark)', textDecoration: 'none' }} {...textOpen}>
                {pick.title}
              </Link>
            </h2>
            <p className="font-serif italic" style={{ color: 'var(--on-dark-gold)', fontSize: 'var(--text-base)' }}>
              {pick.why}
            </p>
          </div>

          {/* The cover repeats the title link, so it is hidden from the
              keyboard and screen readers. */}
          <Link
            href={`/texts/${pick.slug}`}
            aria-hidden
            tabIndex={-1}
            className="row-span-2 w-[84px] sm:w-[150px] self-start transition-opacity hover:opacity-90"
            {...textOpen}
          >
            <BookCover
              fluid
              title={pick.title}
              authorName={pick.author}
              deathYear={pick.cover.deathYear}
              accessionNumber={pick.cover.accessionNumber}
              traditionSlug={pick.cover.traditionSlug}
              genre={pick.cover.genre}
              index={0}
            />
          </Link>

          <div className="col-span-2 sm:col-span-1 min-w-0">
            <Byline pick={pick} />
            <hr style={{ borderColor: 'var(--on-dark-rule)', borderTopWidth: 1, margin: '1rem 0 1.25rem' }} />
            {pick.summary && (
              <p
                className="font-serif leading-[1.6] sm:text-[length:var(--text-xl)] sm:leading-[1.65]"
                style={{ color: 'var(--on-dark-body)', fontSize: 'var(--text-prose)', maxWidth: '46ch' }}
              >
                {pick.summary}
              </p>
            )}
            <p style={{ ...LABEL, marginTop: '1.5rem', marginBottom: '0.25rem' }}>Read for the day</p>
            <p className="flex flex-wrap items-center gap-x-3">
              <Link
                href={`/texts/${pick.slug}`}
                className={`inline-flex items-center font-serif ${FOCUS}`}
                style={{
                  minHeight: 44,
                  fontSize: 'var(--text-xl)',
                  color: 'var(--on-dark-gold)',
                  textDecoration: 'underline',
                  textUnderlineOffset: '4px',
                  textDecorationColor: 'var(--on-dark-gold-soft)',
                }}
                {...textOpen}
              >
                Begin reading →
              </Link>
              {pick.wordCount ? (
                <span className="font-serif" style={{ color: 'var(--on-dark-mute)', fontSize: 'var(--text-sm)' }}>
                  ~ {readingMinutes(pick.wordCount)} min
                </span>
              ) : null}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/** The author's lancet-arch portrait beside their name, linking to their page. */
function Byline({ pick }: { pick: Pick }) {
  const arch = (
    <span aria-hidden className="shrink-0 block w-[36px] sm:w-[44px]" style={{ aspectRatio: '200 / 380' }}>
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
  const style = { color: 'var(--on-dark-soft)', fontSize: 'var(--text-base)', minHeight: 44, textDecoration: 'none' }
  if (!pick.authorSlug) {
    return <p className="flex items-center gap-3 font-serif mt-3" style={style}>{arch}{pick.author}</p>
  }
  return (
    <Link
      href={`/authors/${pick.authorSlug}`}
      className={`inline-flex items-center gap-3 font-serif mt-3 transition-opacity hover:opacity-80 ${FOCUS}`}
      style={style}
      data-umami-event="author-open"
      data-umami-event-from="today-page"
      data-umami-event-author={pick.author}
    >
      {arch}
      {pick.author}
    </Link>
  )
}
