import Link from 'next/link'
import { BookCover } from '@/app/components/BookCover'
import { readingMinutes } from '@/lib/reading-time'
import type { CollectionPlace } from '@/lib/collections/place'

export type CollectionNeighbour = { id: string; slug: string; title: string }

/** What the next part's cover and reading time need; null if that read failed. */
export type NextPartDetails = {
  wordCount: number | null
  accessionNumber: number | null
  authorName: string | null
  deathYear: number | null
  traditionSlug: string | null
  genreName: string | null
}

/**
 * The end of a text that is one part of a collection: the next part, as the one
 * clear step on, then the way back and the full list (Feature Backlog card
 * "Collection navigation UI"). It comes straight after the body and outranks
 * "Read next", as it already does in the phone sheet (Keith, 29 Oct 2026: in a
 * collection, the next part always leads). The last part says so and leaves the
 * lead to "Read next".
 *
 * Analytics: prev, next and end stay on `collection-nav` from `text-reader`, so
 * the series continues across the redesign; `collection` there is the title, a
 * legacy exception. The list link is `collection-open` from `text-end`.
 */
export function CollectionNext({
  collection,
  place,
  details,
}: {
  collection: { slug: string; title: string }
  /** Null for a one-part collection: only the way back to it is offered. */
  place: CollectionPlace<CollectionNeighbour> | null
  details: NextPartDetails | null
}) {
  if (!place) {
    return (
      <nav aria-label={collection.title} className="mb-12 pt-6 border-t print:hidden" style={{ borderColor: 'var(--rule)' }}>
        <Link prefetch={false}
          href={`/collections/${collection.slug}`}
          className="group inline-flex items-center font-serif"
          style={{ minHeight: 44, color: 'var(--accent)' }}
          data-umami-event="collection-nav"
          data-umami-event-from="text-reader"
          data-umami-event-direction="end"
          data-umami-event-collection={collection.title}
        >
          <span className="group-hover:opacity-70 transition-opacity">Return to {collection.title} <span aria-hidden="true">→</span></span>
        </Link>
      </nav>
    )
  }
  const { prev, next } = place
  const minutes = readingMinutes(details?.wordCount ?? null)
  const quiet = 'group inline-flex items-center font-serif'
  return (
    <nav
      aria-label={`Parts of ${collection.title}`}
      className="mb-12 pt-6 border-t print:hidden"
      style={{ borderColor: 'var(--rule)' }}
    >
      {next ? (
        <>
          <p className="kicker-gold" style={{ marginBottom: '1rem' }}>Next in {collection.title}</p>
          <Link prefetch={false}
            href={`/texts/${next.slug}`}
            className="group flex gap-5 items-start"
            data-umami-event="collection-nav"
            data-umami-event-from="text-reader"
            data-umami-event-direction="next"
            data-umami-event-collection={collection.title}
            data-umami-event-text={next.slug}
          >
            <div className="shrink-0 w-[92px] md:w-[110px]" aria-hidden="true">
              <BookCover
                title={next.title}
                authorName={details?.authorName ?? null}
                deathYear={details?.deathYear ?? null}
                accessionNumber={details?.accessionNumber ?? null}
                traditionSlug={details?.traditionSlug ?? null}
                genre={details?.genreName ?? null}
                index={0}
              />
            </div>
            <div className="min-w-0">
              <span
                className="block font-serif italic group-hover:opacity-70 transition-opacity"
                style={{ fontSize: 'var(--text-xl)', lineHeight: 1.2, color: 'var(--ink)' }}
              >
                {place.nextLabel}
              </span>
              <span className="block font-serif mt-1" style={{ color: 'var(--ink-mute)' }}>
                {[`Part ${place.part + 1} of ${place.total}`, minutes > 0 ? `${minutes} min read` : null].filter(Boolean).join(' · ')}
              </span>
              <span className="block font-serif mt-3" style={{ color: 'var(--accent)' }}>
                Read on <span aria-hidden="true">→</span>
              </span>
            </div>
          </Link>
        </>
      ) : (
        <>
          <p className="kicker-gold" style={{ marginBottom: '0.5rem' }}>The last of {place.total} parts</p>
          <p className="font-serif" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
            You have reached the end of <span className="italic">{collection.title}</span>.
          </p>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6">
        {prev && (
          <Link prefetch={false}
            href={`/texts/${prev.slug}`}
            className={quiet}
            style={{ minHeight: 44, color: 'var(--ink-soft)' }}
            data-umami-event="collection-nav"
            data-umami-event-from="text-reader"
            data-umami-event-direction="prev"
            data-umami-event-collection={collection.title}
            data-umami-event-text={prev.slug}
          >
            <span className="line-clamp-2 group-hover:opacity-70 transition-opacity">
              <span aria-hidden="true">← </span><span className="sr-only">Previous part: </span>{place.prevLabel}
            </span>
          </Link>
        )}
        <Link prefetch={false}
          href={`/collections/${collection.slug}`}
          className={quiet}
          style={{ minHeight: 44, color: 'var(--accent)' }}
          {...(next
            ? {
                'data-umami-event': 'collection-open',
                'data-umami-event-from': 'text-end',
                'data-umami-event-collection': collection.slug,
              }
            : {
                'data-umami-event': 'collection-nav',
                'data-umami-event-from': 'text-reader',
                'data-umami-event-direction': 'end',
                'data-umami-event-collection': collection.title,
              })}
        >
          <span className="group-hover:opacity-70 transition-opacity">All {place.total} parts <span aria-hidden="true">→</span></span>
        </Link>
      </div>
    </nav>
  )
}
