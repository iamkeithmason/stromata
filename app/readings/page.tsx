import Link from 'next/link'
import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { SiteHeader } from '@/app/components/SiteHeader'
import { OG_IMAGE } from '@/lib/metadata'

/** Every published Reading (migration 048). Refreshed on save by revalidateEntity('reading'). */
export const revalidate = 604800

const title = 'Readings | The Stromata'
const description = "Editor's selections from The Stromata: short sets of texts across authors, read in order, with an introduction."

export const metadata = {
  title,
  description,
  alternates: { canonical: '/readings' },
  openGraph: { title, description, url: '/readings', images: [OG_IMAGE] },
}

export default async function ReadingsIndex() {
  const supabase = createPublicClient()
  const readings = orThrow(
    await supabase
      .from('readings')
      .select('slug, title, subtitle, reading_texts(count)')
      .eq('published', true)
      .order('title'),
    'the readings index',
  ) as unknown as { slug: string; title: string; subtitle: string | null; reading_texts: { count: number }[] }[] | null

  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="content-shell py-12">
        <p className="kicker-gold mb-3">Readings</p>
        <h1 className="font-serif text-3xl mb-3" style={{ color: 'var(--ink)' }}>An editor&rsquo;s selections</h1>
        <p className="font-serif mb-8" style={{ color: 'var(--ink-soft)' }}>
          Short sets of texts across authors, chosen to be read in order, each with an introduction.
        </p>
        <hr className="mb-6" style={{ borderColor: 'var(--rule-soft)' }} />
        {readings && readings.length > 0 ? (
          <ul>
            {readings.map(r => (
              <li key={r.slug} style={{ borderBottom: '1px solid var(--rule-soft)' }}>
                <Link prefetch={false}
                  href={`/readings/${r.slug}`}
                  className="block py-5 group"
                  data-umami-event="reading-open"
                  data-umami-event-from="readings-index"
                  data-umami-event-reading={r.slug}
                >
                  <span className="block font-serif italic group-hover:opacity-70 transition-opacity" style={{ fontSize: 'var(--text-prose)', color: 'var(--ink)' }}>
                    {r.title}
                  </span>
                  <span className="block font-serif mt-0.5" style={{ color: 'var(--ink-mute)' }}>
                    {[r.subtitle, r.reading_texts?.[0]?.count ? `${r.reading_texts[0].count} texts` : null].filter(Boolean).join(' · ')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm italic" style={{ color: 'var(--ink-faint)' }}>No Readings published yet.</p>
        )}
      </main>
    </div>
  )
}
