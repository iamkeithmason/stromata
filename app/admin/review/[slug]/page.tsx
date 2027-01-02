import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import {
  REVIEW_PAGE_SIZE,
  clampPage,
  firstPendingIndex,
  pageForIndex,
  spotCheck,
  summariseProvenance,
  STANDALONE_SLUG,
} from '@/lib/review/queue'
import { BATCH_SELECT, planBatch, toBatchText, type BatchRow } from '@/lib/review/batch'
import { byCollectionOrder } from '@/lib/admin/draft-groups'
import ReviewClient, { type ReviewCard, type CollectionHeader } from './ReviewClient'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}

type Row = BatchRow & {
  slug: string
  review_note: string | null
  ocr_quality: string | null
  collection_order: number | null
  source_attribution: string | null
  provenance_notes: string | null
  source_url: string | null
  collection: {
    id: string
    slug: string
    title: string
    published: boolean
    description: string | null
    description_draft: string | null
    provenance_verified_at: string | null
  } | null
}

const COLLECTION_FIELDS =
  '(id, slug, title, published, description, description_draft, provenance_verified_at)'

export default async function ReviewCollectionPage({ params, searchParams }: Props) {
  const { slug } = await params
  const { page: pageParam } = await searchParams
  const supabase = createServerClient()

  const isStandalone = slug === STANDALONE_SLUG
  // Only this group's rows, and no bodies: those are read below for the one page shown.
  const query = supabase
    .from('texts')
    .select(
      `${BATCH_SELECT}, slug, review_note, ocr_quality, collection_order, ` +
      'source_attribution, provenance_notes, source_url, ' +
      `collection:collections${isStandalone ? '' : '!inner'}${COLLECTION_FIELDS}`
    )
    .eq('published', false)
  const { data, error } = await (isStandalone
    ? query.is('collection_id', null)
    : query.eq('collection.slug', slug))
  if (error) throw new Error(`The review queue could not be loaded: ${error.message}`)

  const rows = ((data ?? []) as unknown as Row[]).sort(byCollectionOrder)

  if (rows.length === 0) notFound()

  const collection = isStandalone ? null : rows[0].collection
  const provenance = summariseProvenance(rows)

  // Resume: the page holding the first undecided card. A hand-typed ?page=
  // overrides it, clamped to a page that exists.
  const texts = rows.map(toBatchText)
  const states = rows.map(r => r.review_state)
  const resumeIndex = firstPendingIndex(states)
  const defaultPage = pageForIndex(resumeIndex)
  const page = pageParam ? clampPage(pageParam, rows.length) : defaultPage
  const pageCount = Math.max(1, Math.ceil(rows.length / REVIEW_PAGE_SIZE))
  const start = (page - 1) * REVIEW_PAGE_SIZE
  const pageRows = rows.slice(start, start + REVIEW_PAGE_SIZE)

  const { data: bodyRows, error: bodyError } = await supabase
    .from('texts')
    .select('id, body')
    .in('id', pageRows.map(r => r.id))
  if (bodyError) throw new Error(`The texts could not be loaded: ${bodyError.message}`)
  const bodies = new Map((bodyRows ?? []).map(b => [b.id as string, b.body as string | null]))

  const cards: ReviewCard[] = pageRows.map((r, i) => {
    const text = texts[start + i]
    const body = bodies.get(r.id) ?? null
    const themes = r.text_themes.map(tt => tt.theme?.name).filter(Boolean) as string[]
    return {
      id: r.id,
      title: r.title,
      slug: r.slug,
      position: start + i + 1,
      total: rows.length,
      introduction: text.introduction,
      hadNoDraft: !r.note_draft && !r.editorial_introduction,
      summary: text.summary,
      reviewState: text.reviewState,
      reviewNote: r.review_note,
      ocrQuality: r.ocr_quality,
      wordCount: countWords(body),
      themes,
      spot: spotCheck(body),
      warnings: text.warnings,
    }
  })

  const header: CollectionHeader = {
    id: collection?.id ?? null,
    slug,
    title: collection?.title ?? 'Standalone texts',
    author: rows[0].author?.name ?? null,
    published: collection?.published ?? false,
    descriptionDraft: collection?.description_draft ?? null,
    descriptionApproved: !!collection?.description,
    description: collection?.description ?? null,
    provenanceVerifiedAt: collection?.provenance_verified_at ?? null,
    // A standalone group is not one work from one source, so there is no single
    // provenance to verify and no gate to open — each text carries its own.
    requiresProvenanceGate: !isStandalone,
    provenance,
  }

  // A collection with drafts ready to approve together opens at the top, where
  // that choice is, rather than part-way down at the first undecided card.
  const offersBatch = !isStandalone && texts.length > 1 && planBatch(texts).ready.length > 0

  return (
    <main>
      <div className="mb-4">
        <Link href="/admin/review" className="text-xs text-stone-400 hover:text-stone-700">← Review queue</Link>
      </div>

      <ReviewClient
        header={header}
        cards={cards}
        texts={texts}
        page={page}
        pageCount={pageCount}
        resumeId={resumeIndex >= 0 && !offersBatch ? rows[resumeIndex].id : null}
      />
    </main>
  )
}

function countWords(body: string | null): number {
  if (!body) return 0
  return body.trim().split(/\s+/).filter(Boolean).length
}
