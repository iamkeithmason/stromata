import Link from 'next/link'
import { portraitSrc, type Person } from '@/lib/liturgical/bcp1662/people-shared'
import type { TodaySurface } from './DayArticle'
import { MapPlate } from './MapPlate'

/**
 * Who the calendar remembers today, for a reader arriving cold: a picture,
 * when they lived, why they are kept, and where (Keith, 10 Dec). It comes
 * before the library's text, so the day reads person first. The portraits
 * are public-domain works on Wikimedia Commons, kept in public/people/ at
 * display size and credited under the picture.
 */
export function PersonCard({ person, from }: { person: Person; from: TodaySurface }) {
  const p = person.portrait
  const label = person.kind === 'event' ? 'What the day keeps' : 'Who is remembered'
  return (
    <section aria-labelledby="today-person" className="mt-8 pt-6" style={{ borderTop: '1px solid var(--rule)' }}>
      <p className="kicker-gold mb-3">{label}</p>
      <div className={p ? 'grid grid-cols-[minmax(0,1fr)_6.5rem] sm:grid-cols-[minmax(0,1fr)_9rem] gap-x-5' : ''}>
        <div className="min-w-0">
          <h2 id="today-person" className="font-serif text-2xl leading-tight" style={{ color: 'var(--ink)' }}>
            {person.name}
          </h2>
          {person.lived && (
            <p className="font-serif mt-1" style={{ color: 'var(--ink-soft)' }}>{person.lived}</p>
          )}
          <p className="font-serif mt-3 leading-relaxed" style={{ color: 'var(--ink)' }}>{person.summary}</p>
          {person.library_author && (
            <p className="mt-2">
              <Link prefetch={false}
                href={`/authors/${person.library_author}`}
                className="font-serif underline underline-offset-2 inline-flex items-center min-h-[44px]"
                style={{ color: 'var(--accent)' }}
                data-umami-event="author-open"
                data-umami-event-from={from}
                data-umami-event-author={person.name}
              >
                {person.name} in the library →
              </Link>
            </p>
          )}
        </div>
        {p && (
          <figure>
            {/* A static file already at display size; next/image would only add the optimiser's cost. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={portraitSrc(person)}
              alt={`${person.kind === 'event' ? 'A painting of' : 'A picture of'} ${person.name}`}
              width={144}
              height={180}
              loading="lazy"
              decoding="async"
              className="block w-full object-cover"
              style={{ aspectRatio: '4 / 5', border: '1px solid var(--rule)' }}
            />
            <figcaption className="mt-1 leading-snug" style={{ color: 'var(--ink-mute)', fontSize: 'var(--text-sm)' }}>
              {p.artist}{p.work_date ? `, ${p.work_date}` : ''}.{' '}
              <a href={p.page_url} className="underline underline-offset-2" style={{ color: 'var(--ink-mute)' }}>
                Wikimedia Commons
              </a>
              , public domain.
            </figcaption>
          </figure>
        )}
      </div>
      {person.places.length > 0 && <MapPlate places={person.places} name={person.name} from={from} />}
    </section>
  )
}
