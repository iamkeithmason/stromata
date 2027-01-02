import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { one, type MaybeEmbedded } from '@/lib/collections/author'
import { parseRecordTab } from '@/lib/admin/text-record'
import EditTextForm, { type AuthorOption } from './EditTextForm'
import HistoryPanel from './HistoryPanel'
import RelatedLinks from './RelatedLinks'

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string | string[] }>
}

// Named rather than *: the row also carries body_tsv, a search index about as heavy as the body itself.
const SELECT =
  'id, title, slug, author_id, body, collection_id, collection_order, source_url, source_attribution, ' +
  'provenance_notes, translation_notes, ocr_quality, license, note_draft, summary, editorial_introduction, ' +
  'published, featured, featured_from, featured_note, read_next_text_id, read_next_note, ' +
  'genre:genres(slug), text_themes(theme:themes(slug)), collection:collections(id, title)'

type Row = {
  id: string; title: string; slug: string; author_id: string | null; body: string
  collection_id: string | null; collection_order: number | null
  source_url: string | null; source_attribution: string | null; provenance_notes: string | null
  translation_notes: string | null; ocr_quality: string | null; license: string | null
  note_draft: string | null; summary: string | null; editorial_introduction: string | null
  published: boolean; featured: boolean | null; featured_from: string | null; featured_note: string | null
  read_next_text_id: string | null; read_next_note: string | null
  genre: MaybeEmbedded<{ slug: string }>
  text_themes: { theme: MaybeEmbedded<{ slug: string }> }[] | null
  collection: MaybeEmbedded<{ id: string; title: string }>
}

const headerLink = 'min-h-11 inline-flex items-center underline decoration-stone-300 hover:text-stone-900'

export default async function EditTextPage({ params, searchParams }: Props) {
  const { id } = await params
  const { tab } = await searchParams
  const supabase = createServerClient()

  const [{ data }, { data: authors }, { data: collections }] = await Promise.all([
    supabase.from('texts').select(SELECT).eq('id', id).single(),
    supabase.from('authors').select('id, name, death_year, draft').order('name'),
    supabase.from('collections').select('id, title').order('title'),
  ])
  if (!data) notFound()
  const text = data as unknown as Row

  const { data: readNext } = text.read_next_text_id
    ? await supabase.from('texts').select('slug').eq('id', text.read_next_text_id).maybeSingle()
    : { data: null }

  const author = (authors as AuthorOption[] | null)?.find(a => a.id === text.author_id)
  const collection = one(text.collection)

  return (
    <main>
      <Link
        href={text.published ? '/admin/texts' : '/admin/drafts'}
        prefetch={false}
        className="min-h-11 inline-flex items-center text-sm text-stone-600 hover:text-stone-900"
      >
        ← {text.published ? 'Library' : 'Drafts'}
      </Link>
      <h1 className="text-2xl font-serif text-stone-800 break-words">{text.title}</h1>
      <p className="mb-3 flex flex-wrap items-center gap-x-4 text-sm text-stone-600">
        <span className={text.published ? 'text-green-700' : 'text-stone-600'}>
          {text.published ? '● Published' : '○ Draft'}
        </span>
        {author && (
          <Link href={`/admin/authors/${author.id}/edit`} prefetch={false} className={headerLink}>{author.name}</Link>
        )}
        {collection && (
          <Link href={`/admin/collections/${collection.id}/edit`} prefetch={false} className={headerLink}>{collection.title}</Link>
        )}
        {text.published && (
          <a href={`/texts/${text.slug}`} target="_blank" rel="noopener noreferrer" className={headerLink}>View on site ↗</a>
        )}
      </p>
      <EditTextForm
        // A different text is a different form: never carry one record's edits into the next.
        key={id}
        id={id}
        initialTab={parseRecordTab(tab)}
        authors={(authors ?? []) as AuthorOption[]}
        collections={collections ?? []}
        license={text.license}
        initialNoteDraft={text.note_draft ?? ''}
        initial={{
          title: text.title,
          slug: text.slug,
          authorId: text.author_id ?? '',
          genreSlug: one(text.genre)?.slug ?? '',
          themeSlugs: (text.text_themes ?? []).map(tt => one(tt.theme)?.slug).filter((s): s is string => !!s),
          collectionId: text.collection_id ?? '',
          collectionOrder: text.collection_order?.toString() ?? '',
          sourceUrl: text.source_url ?? '',
          sourceAttribution: text.source_attribution ?? '',
          provenanceNotes: text.provenance_notes ?? '',
          translationNotes: text.translation_notes ?? '',
          ocrQuality: text.ocr_quality ?? '',
          summary: text.summary ?? '',
          editorialIntroduction: text.editorial_introduction ?? '',
          body: text.body,
          published: text.published,
          featured: text.featured ?? false,
          featuredFrom: text.featured_from ?? '',
          featuredNote: text.featured_note ?? '',
          readNextSlug: (readNext as { slug: string } | null)?.slug ?? '',
          readNextNote: text.read_next_note ?? '',
        }}
        relatedLinks={<RelatedLinks id={id} collectionId={text.collection_id} />}
        history={<HistoryPanel id={id} />}
      />
    </main>
  )
}
