import Link from 'next/link'
import { SiteHeader } from '@/app/components/SiteHeader'
import { SectionHeader } from '@/app/components/SectionHeader'
import { browseCounts, textCount } from '@/lib/browse/counts'
import { traditionEntries, type TraditionRow } from '@/lib/browse/traditions'
import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { traditionColor } from '@/lib/tradition-colors'

// Cached for a week like the tradition pages; a publish refreshes it (textPaths).
export const revalidate = 604800

export const metadata = {
  title: 'Traditions – The Stromata',
  description:
    'Christian texts by tradition, from the early church and the Fathers to the Orthodox, Catholic, Anglican, Reformed, Lutheran and Methodist churches.',
  alternates: { canonical: '/traditions' },
}

export default async function TraditionsPage() {
  const supabase = createPublicClient()
  const [{ traditions: counts }, res] = await Promise.all([
    browseCounts(),
    supabase.from('traditions').select('slug, name'),
  ])
  const entries = traditionEntries(orThrow(res, 'the traditions index') as TraditionRow[], counts)

  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="content-shell py-12">
        <SectionHeader level="page" title="Traditions" aside={`${entries.length} traditions`} />
        <p className="font-serif mb-6" style={{ color: 'var(--ink-soft)', maxWidth: '38rem' }}>
          In rough order of age. Each takes the colour its books wear in the library.
        </p>
        <ol className="grid md:grid-cols-2 md:gap-x-12">
          {entries.map(t => (
            <li key={t.slug}>
              <Link
                prefetch={false}
                href={`/traditions/${t.slug}`}
                className="flex items-stretch gap-4 py-4 h-full font-serif hover:opacity-70 transition-opacity"
                style={{ borderBottom: '1px solid var(--rule-soft)' }}
                data-umami-event="tradition-click"
                data-umami-event-from="traditions-index"
                data-umami-event-tradition={t.slug}
              >
                <span aria-hidden="true" className="shrink-0" style={{ width: 10, background: traditionColor(t.slug) }} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-4">
                    <span style={{ color: 'var(--ink)', fontSize: '1.15rem' }}>{t.name}</span>
                    <span className="shrink-0" style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-label)' }}>{textCount(t.count)}</span>
                  </span>
                  {t.line && <span className="block mt-0.5" style={{ color: 'var(--ink-mute)' }}>{t.line}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </main>
    </div>
  )
}
