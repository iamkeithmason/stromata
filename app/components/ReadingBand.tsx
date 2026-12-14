import Link from 'next/link'
import type { ReadingPlace } from '@/lib/readings/readings'

/**
 * End-of-text band for a text that sits in a Reading (an editor's selection
 * across authors, migration 048): "A Stromata Reading · 2 of 4", the Reading's
 * title, and the next text in it. Sits above "Read next", because the editor's
 * sequence is a stronger reason to continue than a rule's pick.
 *
 * Analytics: the next-text link is `text-open` from `reading-band`; the
 * Reading's own title is `reading-open` from `reading-band`. A finished Reading
 * (the last text) offers the Reading page instead of a next text.
 */
export function ReadingBand({ places }: { places: ReadingPlace[] }) {
  if (places.length === 0) return null
  return (
    <>
      {places.map(place => (
        <nav
          key={place.reading.slug}
          aria-label={`${place.reading.title}, a Stromata Reading`}
          className="mb-12 pt-6 border-t print:hidden"
          style={{ borderColor: 'var(--rule)' }}
        >
          <p className="kicker-gold" style={{ marginBottom: '0.5rem' }}>
            A Stromata Reading · {place.part} of {place.total}
          </p>
          <Link prefetch={false}
            href={`/readings/${place.reading.slug}`}
            className="font-serif italic hover:opacity-70 transition-opacity"
            style={{ fontSize: 'var(--text-xl)', lineHeight: 1.2, color: 'var(--ink)' }}
            data-umami-event="reading-open"
            data-umami-event-from="reading-band"
            data-umami-event-reading={place.reading.slug}
          >
            {place.reading.title}
          </Link>

          {place.next ? (
            <Link prefetch={false}
              href={`/texts/${place.next.slug}`}
              className="group flex flex-col mt-4"
              style={{ minHeight: '44px' }}
              data-umami-event="text-open"
              data-umami-event-from="reading-band"
              data-umami-event-text={place.next.slug}
              data-umami-event-reading={place.reading.slug}
            >
              <span className="smallcaps group-hover:opacity-70 transition-opacity" style={{ color: 'var(--ink-mute)' }}>
                Next in this Reading →
              </span>
              <span className="font-serif group-hover:opacity-70 transition-opacity" style={{ color: 'var(--ink)' }}>
                {place.next.title}
                {place.next.authorName && (
                  <span style={{ color: 'var(--ink-mute)' }}> · {place.next.authorName}</span>
                )}
              </span>
            </Link>
          ) : (
            <p className="font-serif mt-4" style={{ color: 'var(--ink-soft)' }}>
              This is the last text in the Reading.{' '}
              <Link prefetch={false}
                href={`/readings/${place.reading.slug}`}
                className="underline hover:opacity-70 transition-opacity"
                style={{ color: 'var(--ink)' }}
                data-umami-event="reading-open"
                data-umami-event-from="reading-band"
                data-umami-event-reading={place.reading.slug}
              >
                See all {place.total}
              </Link>
            </p>
          )}
        </nav>
      ))}
    </>
  )
}
