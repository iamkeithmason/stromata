import Link from 'next/link'
import { SiteHeader } from '@/app/components/SiteHeader'
import { SectionHeader } from '@/app/components/SectionHeader'
import { ThemeDoorway } from '@/app/components/ThemeDoorway'
import { THEME_CLUSTERS } from '@/lib/constants'
import { browseCounts, textCount } from '@/lib/browse/counts'

// Cached for a week like the theme pages; a publish refreshes it (textPaths).
export const revalidate = 604800

export const metadata = {
  title: 'Themes – The Stromata',
  description:
    'Christian texts by theme, from prayer and fasting to the Trinity and martyrdom: five rooms of the library, each opening onto its subjects.',
  alternates: { canonical: '/themes' },
}

const anchor = (cluster: string) => cluster.toLowerCase().replace(/[^a-z]+/g, '-')

/**
 * The five rooms of the library. On a phone the doorways are a row at the top
 * that jumps to each room's list below; from lg each doorway stands over its
 * own list, five bays side by side.
 */
export default async function ThemesPage() {
  const { themes: counts } = await browseCounts()
  const rooms = THEME_CLUSTERS.map(c => ({
    ...c,
    id: anchor(c.cluster),
    themes: c.themes.filter(t => counts[t.slug]),
  }))
  const total = rooms.reduce((n, r) => n + r.themes.length, 0)

  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="content-shell py-12">
        <SectionHeader level="page" title="Themes" aside={`${total} themes`} />
        <p className="font-serif mb-8" style={{ color: 'var(--ink-soft)', maxWidth: '38rem' }}>
          The library in five rooms, with the number of texts on each subject.
        </p>

        <nav aria-label="Rooms" className="lg:hidden mb-10">
          <ul className="grid grid-cols-5 gap-2">
            {rooms.map(r => (
              <li key={r.id}>
                <a href={`#${r.id}`} className="block text-center font-serif" style={{ color: 'var(--ink)', fontSize: 'var(--text-sm)', lineHeight: 1.25 }}>
                  <ThemeDoorway cluster={r.cluster} />
                  <span className="block mt-2">{r.cluster}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="grid lg:grid-cols-5 gap-y-10 lg:gap-x-8">
          {rooms.map(r => (
            <section key={r.id} id={r.id} aria-labelledby={`${r.id}-name`} style={{ scrollMarginTop: '5rem' }}>
              <div className="hidden lg:block mb-4"><ThemeDoorway cluster={r.cluster} /></div>
              <h2
                id={`${r.id}-name`}
                className="font-serif italic pb-2 lg:text-center"
                style={{ color: 'var(--ink)', fontSize: '1.2rem', borderBottom: '1px solid var(--gold-rule)' }}
              >
                {r.cluster}
              </h2>
              <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-x-6">
                {r.themes.map(t => (
                  <li key={t.slug}>
                    <Link
                      prefetch={false}
                      href={`/themes/${t.slug}`}
                      aria-label={`${t.name}, ${textCount(counts[t.slug])}`}
                      className="flex items-center justify-between gap-2 font-serif hover:opacity-70 transition-opacity"
                      style={{ minHeight: 44, color: 'var(--ink)', lineHeight: 1.2, borderBottom: '1px solid var(--rule-soft)' }}
                      data-umami-event="theme-click"
                      data-umami-event-theme={t.name}
                      data-umami-event-source="themes-index"
                    >
                      <span>{t.name}</span>
                      <span style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-sm)' }}>{counts[t.slug]}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
