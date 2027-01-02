import Link from 'next/link'
import { createPublicClient } from '@/lib/supabase/public'
import { SiteHeader } from '@/app/components/SiteHeader'
import { TrackPageEvent } from '@/app/components/TrackPageEvent'
import { readingMinutes } from '@/lib/reading-time'
import { parseReferenceQuery } from '@/lib/scripture'
import { bookChapters, getChapter } from '@/lib/scripture/chapters'
import { buildGloss, type GlossRow } from '@/lib/scripture/gloss'
import ScriptureSearch from '../ScriptureSearch'
import ChapterReader from './ChapterReader'

// Incremental Static Regeneration: serve a cached render and refresh it at most
// daily, so a crawler sweep costs one Supabase query per page per day rather
// than one per request.
// 4,268 distinct reference routes are reachable from the scripture index, and
// every one of them re-queried Supabase on each request without this.
//
// Deliberately NOT weekly like the other public pages: publishing refreshes the
// scripture index but does not fan out to these ~4,000 leaves (see the
// "does not fan out" test in lib/publishing/publish-text.test.ts), so the window
// IS the freshness guarantee here. It must be passed to the client too — a page
// refreshes as often as its shortest data-cache entry, and the client default
// is a week.
export const revalidate = 86400

// Cache each page on its first visit. Without generateStaticParams, Next 15
// classes a [param] route as dynamic and renders it on EVERY request, and the
// `revalidate` above does nothing for the page: in the 12 hours to 4 Nov 2026
// /texts/[slug] rendered 1,100 times for ~4 min of CPU, most of the Hobby
// allowance. An empty list prebuilds nothing at deploy (builds stay cheap) but
// makes the route ISR: `next build` shows it as ● with a cache window, not ƒ.
// lib/cache/public-pages-are-cached.test.ts keeps it that way.
export async function generateStaticParams() {
  return []
}
const CACHE_SECONDS = 86400

type Props = { params: Promise<{ ref: string }> }

type TextRow = {
  id: string
  title: string
  slug: string
  word_count: number | null
  collection_id: string | null
  genre: { name: string } | null
  author: { name: string; slug: string | null; tradition: { name: string } | null } | null
}

type Entry =
  | { kind: 'text'; text: TextRow; cited: string[] }
  | { kind: 'collection'; id: string; title: string; slug: string; matched: TextRow[]; totalCount: number }

function referenceLabel(bookName: string, chapter: number, verse: number | null): string {
  return verse == null ? `${bookName} ${chapter}` : `${bookName} ${chapter}:${verse}`
}

export async function generateMetadata({ params }: Props) {
  const { ref } = await params
  const q = parseReferenceQuery(decodeURIComponent(ref))
  const label = q ? referenceLabel(q.bookName, q.chapter, q.verse) : decodeURIComponent(ref)
  return {
    title: `${label} – The Stromata`,
    // Canonical to the normalised reference label so aliases (e.g. "Rom. 8:28"
    // and "Romans 8:28") fold into one indexed URL. Where the chapter reader
    // shows the text, a verse URL renders its whole chapter, so it points at
    // the chapter's URL instead: one indexed page per chapter, not per verse.
    alternates: {
      canonical: `/scripture/${encodeURIComponent(
        q && getChapter(q.book, q.chapter) ? referenceLabel(q.bookName, q.chapter, null) : label,
      )}`,
    },
  }
}

export default async function ScriptureLookupPage({ params }: Props) {
  const { ref } = await params
  const raw = decodeURIComponent(ref)
  const query = parseReferenceQuery(raw)

  const shell = (children: React.ReactNode) => (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader breadcrumb={null} />
      <main id="main-content" className="content-shell py-12">{children}</main>
    </div>
  )

  // Couldn't parse a reference out of the input — let the reader try again.
  if (!query) {
    return shell(
      <>
        <div className="mb-8">
          <h1 className="font-serif text-3xl mb-3" style={{ color: 'var(--ink)' }}>Scripture</h1>
          <p className="font-serif leading-relaxed" style={{ color: 'var(--ink)' }}>
            We couldn&rsquo;t read a verse reference in{' '}
            <span style={{ fontStyle: 'italic' }}>&ldquo;{raw}&rdquo;</span>. Try something like{' '}
            <span style={{ fontStyle: 'italic' }}>John 3:16</span>.
          </p>
        </div>
        <ScriptureSearch initialValue={raw} />
      </>
    )
  }

  const supabase = createPublicClient({ revalidate: CACHE_SECONDS })
  const label = referenceLabel(query.bookName, query.chapter, query.verse)
  const chapterLabel = referenceLabel(query.bookName, query.chapter, null)
  // The chapter in the Revised Version, when the bundle has it (every canonical
  // and apocryphal chapter does; a chapter number past the end does not).
  const chapter = getChapter(query.book, query.chapter)

  // Reverse lookup. Exact-verse match: a text cites this verse if it has a
  // reference in the same book+chapter whose span covers the verse. Whole-chapter
  // citations (verse_start NULL) are excluded for a verse query — matching a whole
  // chapter to any of its verses is the deferred chapter-scan feature.
  let refFilter = supabase
    .from('text_scripture_references')
    .select('text_id, raw')
    .eq('book', query.book)
    .eq('chapter', query.chapter)

  if (query.verse == null) {
    // With the chapter on the page, list every text citing anything in it;
    // without, only whole-chapter citations, as before.
    if (!chapter) refFilter = refFilter.is('verse_start', null)
  } else {
    refFilter = refFilter.lte('verse_start', query.verse).or(`verse_start.eq.${query.verse},verse_end.gte.${query.verse}`)
  }

  const { data: refRows } = await refFilter
  const citedByText = new Map<string, Set<string>>()
  for (const r of (refRows ?? []) as { text_id: string; raw: string }[]) {
    if (!citedByText.has(r.text_id)) citedByText.set(r.text_id, new Set())
    citedByText.get(r.text_id)!.add(r.raw)
  }
  const textIds = [...citedByText.keys()]

  let texts: TextRow[] = []
  if (textIds.length > 0) {
    const { data } = await supabase
      .from('texts')
      .select('id, title, slug, word_count, collection_id, genre:genres(name), author:authors(name, slug, tradition:traditions(name))')
      .in('id', textIds)
      .eq('published', true)
      .order('title')
    texts = (data ?? []) as unknown as TextRow[]
  }

  // The margin gloss: every citation anywhere in the chapter, with its verse span.
  let reader: React.ReactNode = null
  if (chapter) {
    const { data: chapterRefs } = await supabase
      .from('text_scripture_references')
      .select('text_id, verse_start, verse_end, raw')
      .eq('book', query.book)
      .eq('chapter', query.chapter)
    const refs = (chapterRefs ?? []) as { text_id: string; verse_start: number | null; verse_end: number | null; raw: string }[]
    const ids = [...new Set(refs.map(r => r.text_id))]
    const glossTexts = new Map<string, GlossRow['text']>()
    if (ids.length > 0) {
      const { data } = await supabase
        .from('texts')
        .select('id, title, slug, genre:genres(name), author:authors(name)')
        .in('id', ids)
        .eq('published', true)
      for (const t of (data ?? []) as unknown as { id: string; title: string; slug: string; genre: { name: string } | null; author: { name: string } | null }[]) {
        glossTexts.set(t.id, { slug: t.slug, title: t.title, author: t.author?.name ?? null, genre: t.genre?.name ?? null })
      }
    }
    const gloss = buildGloss(
      refs.flatMap(r => {
        const text = glossTexts.get(r.text_id)
        return text ? [{ verse_start: r.verse_start, verse_end: r.verse_end, raw: r.raw, text }] : []
      }),
    )
    const chapters = bookChapters(query.book)
    const at = chapters.indexOf(query.chapter)
    const nav = (n: number | undefined) =>
      n == null ? null : { label: query.book === 'Ps' ? `Psalm ${n}` : referenceLabel(query.bookName, n, null), href: `/scripture/${encodeURIComponent(referenceLabel(query.bookName, n, null))}` }
    reader = (
      <ChapterReader
        chapter={chapter}
        label={query.book === 'Ps' ? `Psalm ${query.chapter}` : chapterLabel}
        gloss={gloss}
        targetVerse={query.verse}
        prev={nav(at > 0 ? chapters[at - 1] : undefined)}
        next={nav(at >= 0 && at < chapters.length - 1 ? chapters[at + 1] : undefined)}
      />
    )
  }

  // Roll multi-chapter collections up into a single entry, as the themes page does.
  const collectionIds = [...new Set(texts.map(t => t.collection_id).filter(Boolean))] as string[]
  let collectionMeta: Record<string, { title: string; slug: string }> = {}
  let collectionTotals: Record<string, number> = {}
  if (collectionIds.length > 0) {
    const [{ data: collectionsData }, { data: allCollectionTexts }] = await Promise.all([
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

  const entries: Entry[] = []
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
      entries.push({ kind: 'text', text: t, cited: [...(citedByText.get(t.id) ?? [])] })
    }
  }
  entries.sort((a, b) => {
    const titleA = a.kind === 'text' ? a.text.title : a.title
    const titleB = b.kind === 'text' ? b.text.title : b.title
    return titleA.localeCompare(titleB)
  })

  return shell(
    <>
      {reader ?? (
        <div className="mb-8">
          <div className="smallcaps mb-2" style={{ color: 'var(--ink-faint)' }}>
            Texts citing
          </div>
          <h1 className="font-serif text-3xl mb-4" style={{ color: 'var(--ink)' }}>{label}</h1>
          <ScriptureSearch initialValue={raw} />
        </div>
      )}

      {texts.length > 0 ? (
        <div className={reader ? 'mt-16' : undefined}>
          <div className="mb-6">
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="font-serif italic text-base" style={{ color: 'var(--ink)' }}>
                {reader ? `Every text citing ${label}` : 'Referenced in'}
              </h2>
              <span className="smallcaps" style={{ color: 'var(--ink-faint)' }}>{texts.length}</span>
            </div>
            <hr style={{ borderColor: 'var(--ink)', borderTopWidth: '1px' }} />
          </div>

          <ul className="divide-y" style={{ borderColor: 'var(--rule-soft)' }}>
            {entries.map(entry => {
              if (entry.kind === 'text') {
                const t = entry.text
                return (
                  <li key={t.id}>
                    <Link prefetch={false} data-umami-event="text-open" data-umami-event-from="scripture-page" data-umami-event-text={t.slug} href={`/texts/${t.slug}`} className="flex items-start justify-between py-4 group">
                      <div>
                        <div>
                          <span className="font-serif group-hover:opacity-70 transition-opacity" style={{ color: 'var(--ink)' }}>
                            {t.title}
                          </span>
                          {t.author && (
                            <span className="text-xs ml-3" style={{ color: 'var(--ink-faint)' }}>
                              {t.author.name}
                              {t.author.tradition && ` · ${t.author.tradition.name}`}
                            </span>
                          )}
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--ink-faint)' }}>
                          approx. {readingMinutes(t.word_count)} min read
                        </div>
                      </div>
                      <span className="text-xs ml-4 shrink-0 mt-0.5" style={{ color: 'var(--ink-faint)' }}>{t.genre?.name}</span>
                    </Link>
                  </li>
                )
              }

              const author = entry.matched[0]?.author
              return (
                <li key={entry.id} className="pb-4">
                  <Link prefetch={false} data-umami-event="collection-open" data-umami-event-from="scripture-page" data-umami-event-collection={entry.slug} href={`/collections/${entry.slug}`} className="flex items-start justify-between pt-4 pb-1 group">
                    <div>
                      <span className="font-serif group-hover:opacity-70 transition-opacity" style={{ color: 'var(--ink)' }}>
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
                  <div className="flex flex-wrap gap-x-1.5 gap-y-0 md:mt-1 md:gap-y-1">
                    {entry.matched.map((m, i) => (
                      <span key={m.id} className="text-xs" style={{ color: 'var(--ink-faint)' }}>
                        <Link prefetch={false} data-umami-event="text-open" data-umami-event-from="scripture-page" data-umami-event-text={m.slug} href={`/texts/${m.slug}`} className="inline-block py-3.5 md:py-0 hover:opacity-70 transition-opacity" style={{ textDecoration: 'underline', textDecorationColor: 'var(--rule)' }}>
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
      ) : reader ? null : (
        <p className="text-sm" style={{ color: 'var(--ink-faint)' }}>
          No texts in the library cite {label} yet.
        </p>
      )}

      {reader && (
        <div className="mt-12">
          <ScriptureSearch initialValue={label} />
        </div>
      )}

      <TrackPageEvent event="scripture-lookup-view" data={{ from: 'scripture-lookup', osis: query.osis }} />
    </>
  )
}
