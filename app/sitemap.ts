import type { MetadataRoute } from 'next'
import { createPublicClient } from '@/lib/supabase/public'
import { SITE_URL } from '@/lib/metadata'
import { LAUNCH } from '@/lib/liturgical/bcp1662/today'
import { londonDate } from '@/lib/liturgical/bcp1662/calendar'

// Serves /sitemap.xml — a full map of the public site for search engines,
// generated from the live library. Covers the static hub pages plus every
// published text, non-draft author, published collection, location, and the
// taxonomy detail pages (theme / tradition / era) that actually have texts.
// Generated dynamically so it stays current as texts are published, and so the
// build never needs database access (mirrors the RSS and llms.txt routes).

export const dynamic = 'force-dynamic'

type Slugged = { slug: string } | null
type TextRow = {
  slug: string
  updated_at: string | null
  author_id: string | null
  author: { tradition: Slugged; era: Slugged } | null
  text_themes: { theme: Slugged }[] | null
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Live read: this feed declares `revalidate = 0` above and must reflect the
  // database as it is now, not the public client's daily cache.
  const supabase = createPublicClient({ live: true })
  const loc = (path: string) => `${SITE_URL}${path}`

  const [textsRes, authorsRes, collectionsRes, locationsRes, readingsRes] = await Promise.all([
    supabase
      .from('texts')
      .select(
        'slug, updated_at, author_id, author:authors(tradition:traditions(slug), era:eras(slug)), text_themes(theme:themes(slug))'
      )
      .eq('published', true),
    supabase.from('authors').select('id, slug, updated_at').eq('draft', false).not('slug', 'is', null),
    supabase.from('collections').select('slug').eq('published', true),
    supabase.from('locations').select('slug'),
    // Readings (migration 048). An error before the migration gives no rows, not a failure.
    supabase.from('readings').select('slug').eq('published', true),
  ])

  const textRows = (textsRes.data ?? []) as unknown as TextRow[]

  // Only emit the taxonomy [slug] pages that actually carry published texts.
  // Their index pages are in staticPages.
  const themes = new Set<string>()
  const traditions = new Set<string>()
  const eras = new Set<string>()
  for (const row of textRows) {
    if (row.author?.tradition) traditions.add(row.author.tradition.slug)
    if (row.author?.era) eras.add(row.author.era.slug)
    for (const tt of row.text_themes ?? []) {
      if (tt.theme) themes.add(tt.theme.slug)
    }
  }

  const staticPages: MetadataRoute.Sitemap = [
    { url: loc('/'), changeFrequency: 'daily', priority: 1 },
    { url: loc('/texts'), changeFrequency: 'daily', priority: 0.9 },
    { url: loc('/ten-minutes'), changeFrequency: 'weekly', priority: 0.7 },
    { url: loc('/authors'), changeFrequency: 'weekly', priority: 0.8 },
    { url: loc('/themes'), changeFrequency: 'weekly', priority: 0.7 },
    { url: loc('/traditions'), changeFrequency: 'weekly', priority: 0.7 },
    { url: loc('/eras'), changeFrequency: 'weekly', priority: 0.7 },
    { url: loc('/locations'), changeFrequency: 'monthly', priority: 0.6 },
    { url: loc('/scripture'), changeFrequency: 'weekly', priority: 0.6 },
    { url: loc('/about'), changeFrequency: 'monthly', priority: 0.5 },
  ]

  const textPages: MetadataRoute.Sitemap = textRows.map(t => ({
    url: loc(`/texts/${t.slug}`),
    lastModified: t.updated_at ? new Date(t.updated_at) : undefined,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  // Only authors with a published text, matching the /authors index.
  const authorsWithTexts = new Set(textRows.map(t => t.author_id).filter(Boolean))
  const authorPages: MetadataRoute.Sitemap = (
    (authorsRes.data ?? []) as { id: string; slug: string; updated_at: string | null }[]
  )
    .filter(a => authorsWithTexts.has(a.id))
    .map(a => ({
    url: loc(`/authors/${a.slug}`),
    lastModified: a.updated_at ? new Date(a.updated_at) : undefined,
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  const collectionPages: MetadataRoute.Sitemap = (
    (collectionsRes.data ?? []) as { slug: string }[]
  ).map(c => ({ url: loc(`/collections/${c.slug}`), changeFrequency: 'monthly', priority: 0.6 }))

  const readingPages: MetadataRoute.Sitemap = (
    (readingsRes.data ?? []) as { slug: string }[]
  ).map(r => ({ url: loc(`/readings/${r.slug}`), changeFrequency: 'monthly', priority: 0.6 }))

  const locationPages: MetadataRoute.Sitemap = (
    (locationsRes.data ?? []) as { slug: string }[]
  ).map(l => ({ url: loc(`/locations/${l.slug}`), changeFrequency: 'monthly', priority: 0.5 }))

  const taxonomyPages: MetadataRoute.Sitemap = [
    ...[...themes].map(slug => loc(`/themes/${slug}`)),
    ...[...traditions].map(slug => loc(`/traditions/${slug}`)),
    ...[...eras].map(slug => loc(`/eras/${slug}`)),
  ].map(url => ({ url, changeFrequency: 'weekly' as const, priority: 0.5 }))

  return [
    ...staticPages,
    ...textPages,
    ...authorPages,
    ...collectionPages,
    // /today joins on its launch day (18 January 2027), the same day its noindex
    // lifts. The sitemap renders per request, so no deploy is needed then.
    ...(londonDate().toISOString().slice(0, 10) >= LAUNCH
      ? [{ url: loc('/today'), changeFrequency: 'daily' as const, priority: 0.8 }]
      : []),
    ...(readingPages.length > 0 ? [{ url: loc('/readings'), changeFrequency: 'monthly' as const, priority: 0.5 }] : []),
    ...readingPages,
    ...taxonomyPages,
    ...locationPages,
  ]
}
