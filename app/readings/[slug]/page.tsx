import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createPublicClient } from '@/lib/supabase/public'
import { orThrow } from '@/lib/supabase/query'
import { SiteHeader } from '@/app/components/SiteHeader'
import { TrackPageEvent } from '@/app/components/TrackPageEvent'
import { JsonLd } from '@/app/components/JsonLd'
import { readingMinutes } from '@/lib/reading-time'
import { OG_IMAGE, SITE_URL } from '@/lib/metadata'

/**
 * A Reading: an editor's ordered selection of texts across authors, with an
 * introduction (migration 048). The companion page to a Stromata print edition
 * and the destination of the "A Stromata Reading" band on each member text.
 *
 * Cached like every public entity page: a week, refreshed on save by
 * revalidateEntity('reading', …), and ISR via an empty generateStaticParams.
 */
export const revalidate = 604800

export async function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ slug: string }> }

type MemberRow = {
  position: number
  note: string | null
  text: {
    id: string
    slug: string
    title: string
    word_count: number | null
    author: { name: string; slug: string | null; birth_year: number | null; death_year: number | null } | null
  } | null
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const supabase = createPublicClient()
  const { data } = await supabase
    .from('readings')
    .select('title, subtitle')
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle()

  if (!data) return { title: 'Reading | The Stromata' }

  const title = `${data.title} – A Stromata Reading`
  const description = data.subtitle
    ? `${data.subtitle}. An editor's selection of freely readable texts at The Stromata.`
    : `${data.title}: an editor's selection of freely readable texts at The Stromata.`
  const canonical = `/readings/${slug}`
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE.url] },
  }
}

/** Blank-line-separated paragraphs; the introduction is plain prose. */
function paragraphs(text: string | null): string[] {
  return (text ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
}

function dates(birth: number | null, death: number | null): string {
  if (birth && death) return `${birth}–${death}`
  if (death) return `d. ${death}`
  return ''
}

export default async function ReadingPage({ params }: Props) {
  const { slug } = await params
  const supabase = createPublicClient()

  const reading = orThrow(
    await supabase
      .from('readings')
      .select('id, slug, title, subtitle, introduction')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle(),
    'a reading page',
  )
  if (!reading) notFound()

  // RLS returns only rows whose text is published, so a draft never shows.
  const rows = orThrow(
    await supabase
      .from('reading_texts')
      .select('position, note, text:texts(id, slug, title, word_count, author:authors(name, slug, birth_year, death_year))')
      .eq('reading_id', reading.id)
      .order('position', { ascending: true }),
    'a reading page (texts)',
  )
  const members = ((rows ?? []) as unknown as MemberRow[]).filter(r => r.text)
  const totalMinutes = members.reduce((n, r) => n + readingMinutes(r.text!.word_count), 0)
  const intro = paragraphs(reading.introduction)

  const canonicalUrl = `${SITE_URL}/readings/${slug}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: reading.title,
    url: canonicalUrl,
    ...(reading.subtitle ? { description: reading.subtitle } : {}),
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: members.length,
      itemListElement: members.map((r, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}/texts/${r.text!.slug}`,
        name: r.text!.title,
      })),
    },
  }

  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <JsonLd data={jsonLd} />
      <SiteHeader />

      <main id="main-content" className="content-shell py-12">
        <header className="mb-10">
          <p className="kicker-gold mb-3">A Stromata Reading</p>
          <h1 className="font-serif italic text-3xl md:text-4xl mb-3" style={{ lineHeight: 1.15, color: 'var(--ink)' }}>
            {reading.title}
          </h1>
          {reading.subtitle && (
            <p className="font-serif mb-2" style={{ fontSize: 'var(--text-prose)', color: 'var(--ink-soft)' }}>
              {reading.subtitle}
            </p>
          )}
          {members.length > 0 && (
            <p className="smallcaps" style={{ color: 'var(--ink-faint)' }}>
              {members.length} texts · about {totalMinutes} min in all
            </p>
          )}
        </header>

        {intro.length > 0 && (
          <section aria-label="Introduction" className="mb-10 font-serif" style={{ color: 'var(--ink)', lineHeight: 1.65 }}>
            {intro.map((p, i) => (
              <p key={i} className="mb-4">{p}</p>
            ))}
          </section>
        )}

        <hr className="mb-6" style={{ borderColor: 'var(--rule-soft)' }} />

        {members.length > 0 ? (
          <ol>
            {members.map((r, i) => {
              const t = r.text!
              const minutes = readingMinutes(t.word_count)
              const lifespan = t.author ? dates(t.author.birth_year, t.author.death_year) : ''
              return (
                <li key={t.id} style={{ borderBottom: '1px solid var(--rule-soft)' }}>
                  <Link prefetch={false}
                    href={`/texts/${t.slug}`}
                    className="flex items-start gap-4 py-5 group"
                    data-umami-event="text-open"
                    data-umami-event-from="reading-page"
                    data-umami-event-text={t.slug}
                    data-umami-event-reading={slug}
                  >
                    <span className="font-serif tabular-nums shrink-0 w-6 text-right" style={{ fontSize: 'var(--text-prose)', color: 'var(--gold-ink)' }}>
                      {i + 1}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-serif italic group-hover:opacity-70 transition-opacity" style={{ fontSize: 'var(--text-prose)', color: 'var(--ink)' }}>
                        {t.title}
                      </span>
                      <span className="block font-serif mt-0.5" style={{ color: 'var(--ink-mute)' }}>
                        {[t.author?.name, lifespan, minutes > 0 ? `${minutes} min read` : null].filter(Boolean).join(' · ')}
                      </span>
                      {r.note && (
                        <span className="block font-serif mt-2" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
                          {r.note}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 mt-1" aria-hidden="true" style={{ color: 'var(--rule)' }}>→</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="text-sm italic" style={{ color: 'var(--ink-faint)' }}>No published texts in this Reading yet.</p>
        )}
      </main>

      <TrackPageEvent event="reading-view" data={{ reading: slug }} />
    </div>
  )
}
