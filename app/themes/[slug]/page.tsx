import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { SiteHeader } from '@/app/components/SiteHeader'
import { TrackPageEvent } from '@/app/components/TrackPageEvent'
import { THEME_CLUSTERS } from '@/lib/constants'
import { readingMinutes } from '@/lib/reading-time'
import { JsonLd } from '@/app/components/JsonLd'
import { SITE_URL } from '@/lib/metadata'

// Incremental Static Regeneration: these pages are prerendered via
// generateStaticParams, so without a revalidate window newly published texts
// wouldn't appear here until the next redeploy. Revalidate weekly; publishing
// and the admin editors refresh these paths immediately (lib/publishing).
export const revalidate = 604800

type Props = { params: Promise<{ slug: string }> }

type TextRow = {
  id: string
  title: string
  slug: string
  word_count: number | null
  collection_id: string | null
  genre: { name: string } | null
  author: {
    name: string
    slug: string | null
    tradition: { name: string } | null
  } | null
}

type ThemeEntry =
  | { kind: 'text'; text: TextRow }
  | { kind: 'collection'; id: string; title: string; slug: string; matched: TextRow[]; totalCount: number }

const ROMAN_VALUES: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }

function romanToInt(numeral: string): number {
  let total = 0
  for (let i = 0; i < numeral.length; i++) {
    const current = ROMAN_VALUES[numeral[i]]
    const next = ROMAN_VALUES[numeral[i + 1]]
    total += next && current < next ? -current : current
  }
  return total
}

/**
 * Split a title like "Catechetical Lecture IX" into its prefix ("Catechetical Lecture")
 * and trailing Roman numeral value (9). Returns null for the value if there's no
 * trailing numeral, so titles like "On Prayer" fall back to plain alphabetical sorting.
 */
function titleNumeralKey(title: string): { prefix: string; value: number | null } {
  const match = title.match(/^(.*\S)\s+([IVXLCDM]+)$/i)
  if (!match) return { prefix: title, value: null }
  const value = romanToInt(match[2].toUpperCase())
  return value > 0 ? { prefix: match[1], value } : { prefix: title, value: null }
}

/** Sort titles that share a prefix numerically by trailing Roman numeral (…VI, VII…IX, X…); otherwise alphabetically. */
function sortByTitleWithRomanNumerals(texts: TextRow[]): TextRow[] {
  return [...texts]
    .map(text => ({ text, key: titleNumeralKey(text.title) }))
    .sort((a, b) => {
      if (a.key.value !== null && b.key.value !== null && a.key.prefix === b.key.prefix) {
        return a.key.value - b.key.value
      }
      return a.text.title.localeCompare(b.text.title)
    })
    .map(({ text }) => text)
}

export async function generateStaticParams() {
  return THEME_CLUSTERS.flatMap(c => c.themes.map(t => ({ slug: t.slug })))
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const supabase = createPublicClient()
  const { data } = await supabase.from('themes').select('name').eq('slug', slug).single()
  if (!data) return { title: 'Theme – The Stromata' }
  return {
    title: `${data.name} – The Stromata`,
    description: `Texts on ${data.name} from across Christian history, freely readable in The Stromata.`,
    alternates: { canonical: `/themes/${slug}` },
  }
}

export default async function ThemePage({ params }: Props) {
  const { slug } = await params
  const supabase = createPublicClient()

  // `.maybeSingle()` + orThrow, not `.single()`: `.single()` reports zero
  // rows as an ERROR, so a guard around it would turn a genuinely missing
  // theme into a 500. maybeSingle gives null for absence and an error only
  // when the query really failed — so notFound() below means "no such
  // theme", never "Supabase was down". See lib/supabase/query.ts.
  const theme = orThrow(
    await supabase
      .from('themes')
      .select('id, slug, name, description, plain_language_subtitle')
      .eq('slug', slug)
      .maybeSingle(),
    'a theme page',
  )

  if (!theme) notFound()

  // ONE QUERY, VIA AN INNER JOIN — NOT A TWO-STEP `.in('id', ids)`.
  //
  // This used to read every `text_id` for the theme and then pass them back as
  // an `id=in.(…)` filter. PostgREST takes that filter in the query string, and
  // a UUID costs ~37 characters: the largest theme here carries 264 texts,
  // which is a ~10 kB URL. That is past what the gateway accepts, so the
  // busiest theme pages — exactly the ones most worth serving — answered 500
  // while the small ones worked, and the page had no way to tell.
  //
  // Filtering through the embedded `text_themes` row keeps the theme id in the
  // request as a single value, so the URL no longer grows with the corpus.
  const { data } = await supabase
    .from('texts')
    .select('id, title, slug, word_count, collection_id, genre:genres(name), author:authors(name, slug, tradition:traditions(name)), text_themes!inner(theme_id)')
    .eq('text_themes.theme_id', theme.id)
    .eq('published', true)
    .order('title')

  const texts = sortByTitleWithRomanNumerals((data ?? []) as unknown as TextRow[])

  // Roll multi-chapter collections up into a single entry — a theme like "Prayer" shouldn't
  // be dominated by every individual chapter of one multi-book work.
  const collectionIds = [...new Set(texts.map(t => t.collection_id).filter(Boolean))] as string[]

  let collectionMeta: Record<string, { title: string; slug: string }> = {}
  let collectionTotals: Record<string, number> = {}
  if (collectionIds.length > 0) {
    const [{ data: collectionsData }, { data: allCollectionTexts }] = await Promise.all([
      // Only published collections roll up — an unpublished collection's page
      // 404s, so a text under one stays a standalone entry (it's absent from
      // collectionMeta, so the rollup check below falls through).
      supabase.from('collections').select('id, title, slug').eq('published', true).in('id', collectionIds),
      supabase.from('texts').select('id, collection_id').eq('published', true).in('collection_id', collectionIds),
    ])
    collectionMeta = Object.fromEntries(
      (collectionsData ?? []).map((c: { id: string; title: string; slug: string }) => [c.id, { title: c.title, slug: c.slug }])
    )
    collectionTotals = (allCollectionTexts ?? []).reduce((acc: Record<string, number>, t: { collection_id: string | null }) => {
      if (t.collection_id) acc[t.collection_id] = (acc[t.collection_id] ?? 0) + 1
      return acc
    }, {})
  }

  const entries: ThemeEntry[] = []
  const seenCollections = new Set<string>()
  for (const t of texts) {
    if (t.collection_id && collectionMeta[t.collection_id]) {
      if (seenCollections.has(t.collection_id)) continue
      seenCollections.add(t.collection_id)
      const matched = texts.filter(other => other.collection_id === t.collection_id)
      entries.push({
        kind: 'collection',
        id: t.collection_id,
        title: collectionMeta[t.collection_id].title,
        slug: collectionMeta[t.collection_id].slug,
        matched,
        totalCount: collectionTotals[t.collection_id] ?? matched.length,
      })
    } else {
      entries.push({ kind: 'text', text: t })
    }
  }
  entries.sort((a, b) => {
    const titleA = a.kind === 'text' ? a.text.title : a.title
    const titleB = b.kind === 'text' ? b.text.title : b.title
    return titleA.localeCompare(titleB)
  })

  // ── Structured data — CollectionPage + ItemList of the visible entries ──────
  const canonicalUrl = `${SITE_URL}/themes/${theme.slug}`
  const collectionJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: theme.name,
    url: canonicalUrl,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
    ...(theme.description ? { description: theme.description as string } : {}),
    ...(entries.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: entries.length,
            itemListElement: entries.map((e, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: e.kind === 'text' ? `${SITE_URL}/texts/${e.text.slug}` : `${SITE_URL}/collections/${e.slug}`,
              name: e.kind === 'text' ? e.text.title : e.title,
            })),
          },
        }
      : {}),
  }

  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <JsonLd data={collectionJsonLd} />
      <SiteHeader breadcrumb={null} />

      <main id="main-content" className="content-shell py-12">
        <div className="mb-10">
          <h1 className="font-serif text-3xl mb-2" style={{ color: 'var(--ink)' }}>{theme.name}</h1>
          {theme.plain_language_subtitle && (
            <p className="text-sm italic" style={{ color: 'var(--ink-mute)' }}>{theme.plain_language_subtitle}</p>
          )}
        </div>

        {theme.description && (
          <div className="mb-10">
            <p className="font-serif leading-relaxed" style={{ color: 'var(--ink)' }}>{theme.description}</p>
          </div>
        )}

        {texts.length > 0 && (
          <div>
            <div className="mb-6">
              <div className="flex items-baseline justify-between mb-3">
                <h2 className="font-serif italic text-base" style={{ color: 'var(--ink)' }}>
                  Texts in the library
                </h2>
                <span className="smallcaps" style={{ color: 'var(--ink-faint)' }}>
                  {texts.length}
                </span>
              </div>
              <hr style={{ borderColor: 'var(--ink)', borderTopWidth: '1px' }} />
            </div>

            <ul className="divide-y" style={{ borderColor: 'var(--rule-soft)' }}>
              {entries.map(entry => {
                if (entry.kind === 'text') {
                  const t = entry.text
                  return (
                    <li key={t.id}>
                      <Link prefetch={false} data-umami-event="text-open" data-umami-event-from="theme-page" data-umami-event-text={t.slug}
                        href={`/texts/${t.slug}`}
                        className="flex items-start justify-between py-4 group"
                      >
                        <div>
                          <div>
                            <span
                              className="font-serif group-hover:opacity-70 transition-opacity"
                              style={{ color: 'var(--ink)' }}
                            >
                              {t.title}
                            </span>
                            {t.author && (
                              <span className="text-xs ml-3" style={{ color: 'var(--ink-faint)' }}>
                                {t.author.name}
                                {t.author.tradition && ` · ${t.author.tradition.name}`}
                              </span>
                            )}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--ink-mute)' }}>
                            approx. {readingMinutes(t.word_count)} min read
                          </div>
                        </div>
                        <span className="text-xs ml-4 shrink-0 mt-0.5" style={{ color: 'var(--ink-faint)' }}>
                          {t.genre?.name}
                        </span>
                      </Link>
                    </li>
                  )
                }

                const author = entry.matched[0]?.author
                return (
                  <li key={entry.id} className="pb-4">
                    <Link prefetch={false} data-umami-event="collection-open" data-umami-event-from="theme-page" data-umami-event-collection={entry.slug}
                      href={`/collections/${entry.slug}`}
                      className="flex items-start justify-between pt-4 pb-1 group"
                    >
                      <div>
                        <span
                          className="font-serif group-hover:opacity-70 transition-opacity"
                          style={{ color: 'var(--ink)' }}
                        >
                          {entry.title}
                        </span>
                        {author && (
                          <span className="text-xs ml-3" style={{ color: 'var(--ink-faint)' }}>
                            {author.name}
                            {author.tradition && ` · ${author.tradition.name}`}
                          </span>
                        )}
                      </div>
                      <span className="text-xs ml-4 shrink-0 mt-0.5" style={{ color: 'var(--ink-faint)' }}>
                        {entry.matched.length} of {entry.totalCount} books
                      </span>
                    </Link>
                    <div className="flex flex-wrap gap-x-1.5 gap-y-0">
                      {entry.matched.map((m, i) => (
                        <span key={m.id} className="text-xs" style={{ color: 'var(--ink-mute)' }}>
                          <Link prefetch={false} data-umami-event="text-open" data-umami-event-from="theme-page" data-umami-event-text={m.slug} href={`/texts/${m.slug}`} className="inline-block py-1.5 hover:opacity-70 transition-opacity" style={{ textDecoration: 'underline', textDecorationColor: 'var(--rule-soft)' }}>
                            {m.title}
                          </Link>
                          {i < entry.matched.length - 1 ? ' ·' : ''}
                        </span>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {texts.length === 0 && (
          <p className="text-sm" style={{ color: 'var(--ink-faint)' }}>No texts published yet.</p>
        )}
      </main>
      <TrackPageEvent event="theme-page-view" data={{ theme: theme.name }} />
    </div>
  )
}
