import Link from 'next/link'
import { SiteHeader } from '@/app/components/SiteHeader'
import { SectionHeader } from '@/app/components/SectionHeader'
import { eraSpan, type EraRow } from '@/app/components/EraStrip'
import { browseCounts, textCount } from '@/lib/browse/counts'
import { eraArchPlate } from '@/lib/eras/plates'
import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'

// Cached for a week like the era pages; a publish or an era save refreshes it.
export const revalidate = 604800

export const metadata = {
  title: 'Eras – The Stromata',
  description:
    'Christian texts by era, in order: from the generation of the apostles through the great councils, the Middle Ages and the Reformation to 1900.',
  alternates: { canonical: '/eras' },
}

/** The database's era copy ends with its dates ("… c. 325–600."), which this page sets on their own. */
const withoutDates = (s: string) => s.replace(/\s*(?:c\.|To c\.)\s*[\d–]+\.?\s*$/, '')

export default async function ErasPage() {
  const supabase = createPublicClient()
  const [{ eras: counts }, res] = await Promise.all([
    browseCounts(),
    supabase.from('eras').select('slug, label, year_start, year_end, description'),
  ])
  const rows = orThrow(res, 'the eras index') as (EraRow & { description: string | null })[]
  // Ordered by the database's years, so an era added later finds its own place.
  const entries = rows
    .filter(e => counts[e.slug])
    .sort((a, b) => (a.year_end ?? Infinity) - (b.year_end ?? Infinity))

  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="content-shell py-12">
        <SectionHeader level="page" title="Eras" aside={`${entries.length} eras`} />
        <ol>
          {entries.map((e, i) => {
            const plate = eraArchPlate(e.slug)
            return (
              <li key={e.slug}>
                <Link
                  prefetch={false}
                  href={`/eras/${e.slug}`}
                  className="flex items-start gap-4 sm:gap-8 py-5 font-serif hover:opacity-70 transition-opacity"
                  style={{ borderBottom: '1px solid var(--rule-soft)' }}
                  data-umami-event="era-click"
                  data-umami-event-from="eras-index"
                  data-umami-event-era={e.slug}
                >
                  {plate && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={plate}
                      alt=""
                      loading={i < 4 ? 'eager' : 'lazy'}
                      decoding="async"
                      className="shrink-0 object-cover w-[92px] h-[92px] sm:w-[224px] sm:h-[112px]"
                      style={{ filter: 'var(--plate-wash)', border: '1px solid var(--gold-rule)' }}
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block" style={{ color: 'var(--ink)', fontSize: '1.15rem', lineHeight: 1.25 }}>{e.label}</span>
                    <span className="block" style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-label)' }}>
                      {[eraSpan(e), textCount(counts[e.slug])].filter(Boolean).join(' · ')}
                    </span>
                    {e.description && (
                      <span className="block mt-1.5" style={{ color: 'var(--ink-mute)', lineHeight: 1.4, maxWidth: '40rem' }}>
                        {withoutDates(e.description)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
        <p className="caption mt-6">Each picture is named and credited on its era&rsquo;s page.</p>
      </main>
    </div>
  )
}
