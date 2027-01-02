import type { SupabaseClient } from '@supabase/supabase-js'
import { taxonomyWarnings, type ReviewState } from './queue'

/**
 * Approving a whole collection at once (STR-205).
 *
 * `planBatch` decides which drafts one approval may cover. The collection
 * screen uses it to say exactly what the button will do, and `approveBatch`
 * runs it again on fresh rows before writing, so the screen and the server
 * cannot disagree about what counts as ready.
 *
 * It approves, and only that. Publishing stays a second, separate action
 * through lib/publishing/publish-text.ts.
 */

// The same limit as SUMMARY_MAX in publish-text.ts, which is server-only code
// the review screen cannot import. A test keeps the two equal.
export const SUMMARY_LIMIT = 160

/** Under this, an import may have been cut short: look before approving. */
export const SHORT_TEXT_WORDS = 50

export type BatchText = {
  id: string
  title: string
  introduction: string
  summary: string
  reviewState: ReviewState
  wordCount: number | null
  translationNotes: string | null
  warnings: string[]
  /** The screen shows words the database does not have. Only the browser can know. */
  unsaved?: boolean
}

/** What stops a text being approved at all, one at a time or together. */
export function approvalBlockers(t: { introduction: string; summary: string }): string[] {
  const blockers: string[] = []
  if (!t.introduction.trim()) blockers.push('No introduction yet')
  const summary = t.summary.trim()
  if (!summary) blockers.push('No summary yet')
  else if (t.summary.length > SUMMARY_LIMIT) blockers.push(`Summary is over ${SUMMARY_LIMIT} characters`)
  return blockers
}

export type LeftOutGroup = { reason: string; texts: { id: string; title: string }[] }

export type BatchPlan = {
  ready: BatchText[]
  /** Undecided texts the sweep skips, grouped by why. A text can be in two groups. */
  leftOut: LeftOutGroup[]
  /** How many undecided texts are skipped, each counted once. */
  leftOutCount: number
  /** Warnings every text carries: one decision for the collection, not one per text. */
  shared: string[]
}

export function planBatch(texts: BatchText[]): BatchPlan {
  const shared =
    texts.length > 1
      ? [...new Set(texts[0].warnings)].filter(w => texts.every(t => t.warnings.includes(w)))
      : []

  const ready: BatchText[] = []
  const groups = new Map<string, LeftOutGroup>()
  let leftOutCount = 0

  for (const t of texts) {
    if (t.reviewState !== 'pending') continue
    const reasons = [
      ...(t.unsaved ? ['Has changes that are not saved yet'] : []),
      ...approvalBlockers(t),
      // A machine translation carries its own reader-facing label and rules, so
      // it is never approved as part of a sweep.
      ...(isAiTranslation(t.translationNotes) ? ['Translated by AI, so approve it on its own card'] : []),
      ...(t.wordCount !== null && t.wordCount < SHORT_TEXT_WORDS
        ? [`Under ${SHORT_TEXT_WORDS} words, so check it is complete`]
        : []),
      ...t.warnings.filter(w => !shared.includes(w)),
    ]
    if (reasons.length === 0) {
      ready.push(t)
      continue
    }
    leftOutCount++
    for (const reason of reasons) {
      if (!groups.has(reason)) groups.set(reason, { reason, texts: [] })
      groups.get(reason)!.texts.push({ id: t.id, title: t.title })
    }
  }

  return { ready, leftOut: [...groups.values()], leftOutCount, shared }
}

/** Errs wide on purpose: a wrong match only means one draft is approved on its own card. */
export function isAiTranslation(translationNotes: string | null | undefined): boolean {
  return /\b(AI|Claude|ChatGPT|GPT|Gemini|LLM)\b|\b[Mm]achine[- ]translat/.test(translationNotes ?? '')
}

// ── Rows ─────────────────────────────────────────────────────────────────────

/** Everything `toBatchText` reads. No body: this runs over a whole collection. */
export const BATCH_SELECT =
  'id, title, note_draft, editorial_introduction, summary, summary_draft, review_state, word_count, translation_notes, ' +
  'author:authors(name, draft, death_year, tradition:traditions(slug, name)), ' +
  'text_themes(theme:themes(name))'

export type BatchRow = {
  id: string
  title: string
  note_draft: string | null
  editorial_introduction: string | null
  summary: string | null
  summary_draft: string | null
  review_state: ReviewState | null
  word_count: number | null
  translation_notes: string | null
  author: {
    name: string
    draft: boolean
    death_year: number | null
    tradition: { slug: string; name: string } | null
  } | null
  text_themes: { theme: { name: string } | null }[]
}

export function toBatchText(r: BatchRow): BatchText {
  return {
    id: r.id,
    title: r.title,
    // The operator's own edit if there is one, else the generated draft.
    introduction: r.editorial_introduction ?? r.note_draft ?? '',
    summary: r.summary ?? r.summary_draft ?? '',
    reviewState: r.review_state ?? 'pending',
    wordCount: r.word_count,
    translationNotes: r.translation_notes,
    warnings: taxonomyWarnings({
      authorName: r.author?.name,
      traditionSlug: r.author?.tradition?.slug ?? null,
      traditionName: r.author?.tradition?.name ?? null,
      deathYear: r.author?.death_year ?? null,
      authorIsDraft: r.author?.draft,
      themeCount: r.text_themes.filter(tt => tt.theme).length,
    }),
  }
}

// ── The write ────────────────────────────────────────────────────────────────

export type BatchResult =
  | { ok: true; changed: string[]; skipped: { id: string; title: string }[] }
  | { ok: false; status: number; error: string }

/**
 * Approve the named drafts of one collection, or put them back.
 *
 * `ids` is the list the operator was shown. Anything on it that is no longer
 * ready (held on another device, edited since, already published) is skipped
 * and reported; anything ready but not on it is left alone.
 */
export async function approveBatch(
  supabase: SupabaseClient,
  collectionId: string,
  ids: string[],
  action: 'approve' | 'undo'
): Promise<BatchResult> {
  const { data: collection, error: collectionError } = await supabase
    .from('collections')
    .select('id, provenance_verified_at')
    .eq('id', collectionId)
    .maybeSingle()
  if (collectionError) return { ok: false, status: 500, error: collectionError.message }
  if (!collection) return { ok: false, status: 404, error: 'Collection not found.' }
  if (action === 'approve' && !(collection as { provenance_verified_at: string | null }).provenance_verified_at) {
    return { ok: false, status: 409, error: 'Verify provenance before approving.' }
  }

  const { data, error } = await supabase
    .from('texts')
    .select(BATCH_SELECT)
    .eq('collection_id', collectionId)
    .eq('published', false)
  if (error) return { ok: false, status: 500, error: error.message }

  const texts = ((data ?? []) as unknown as BatchRow[]).map(toBatchText)
  const allowed =
    action === 'approve' ? planBatch(texts).ready : texts.filter(t => t.reviewState === 'approved')
  const wanted = new Set(ids)
  const targets = allowed.filter(t => wanted.has(t.id)).map(t => t.id)

  const changed: string[] = []
  // In slices, because the ids travel in the request URL.
  for (let i = 0; i < targets.length; i += 100) {
    const update = supabase
      .from('texts')
      .update({ review_state: action === 'approve' ? 'approved' : 'pending' })
      .in('id', targets.slice(i, i + 100))
      .eq('published', false)
    // Re-stated in the write itself, so a hold made since the read above wins.
    const guarded =
      action === 'approve'
        ? update.or('review_state.is.null,review_state.eq.pending')
        : update.eq('review_state', 'approved')
    const { data: written, error: writeError } = await guarded.select('id')
    if (writeError) {
      return {
        ok: false,
        status: 500,
        error: changed.length > 0
          ? `Stopped after ${changed.length} of ${targets.length}. Reload to see where it got to.`
          : writeError.message,
      }
    }
    for (const row of (written ?? []) as { id: string }[]) changed.push(row.id)
  }

  const done = new Set(changed)
  const titles = new Map(texts.map(t => [t.id, t.title]))
  return {
    ok: true,
    changed,
    skipped: [...wanted].filter(id => !done.has(id)).map(id => ({ id, title: titles.get(id) ?? 'A text no longer in this queue' })),
  }
}

// ── Queue order ──────────────────────────────────────────────────────────────

type QueueGroup = {
  title: string
  standalone: boolean
  approved: number
  pending: number
  /** Undecided texts that cannot be approved yet, for want of a summary. */
  waiting: number
}

/**
 * Closest to done first: collections only waiting to be published, then those
 * with something to approve, fewest left first. Collections nobody can act on
 * yet come after, then those where everything left is held, and the standalone
 * bucket last, because it is a miscellany and never finishes.
 */
export function compareByCloseness(a: QueueGroup, b: QueueGroup): number {
  const rank = (g: QueueGroup) => {
    if (g.standalone) return 4
    if (g.pending === 0) return g.approved > 0 ? 0 : 3
    return g.pending > g.waiting ? 1 : 2
  }
  return rank(a) - rank(b) || a.pending - b.pending || a.title.localeCompare(b.title)
}
