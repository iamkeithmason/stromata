import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { textHistory } from '@/lib/admin/text-record'
import { draftState } from '@/scripts/lib/paragraphs.mjs'
import { sameSections } from '@/scripts/lib/sections.mjs'

// The text's past and its place in review, read-only. Stromata keeps no log of
// single edits, and the panel says so instead of implying the list is complete.

const when = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London' })

const REVIEW_LABEL: Record<string, string> = {
  pending: 'Waiting for a decision',
  approved: 'Approved, not yet published',
  held: 'Held',
}

export default async function HistoryPanel({ id }: { id: string }) {
  const supabase = createServerClient()
  const [{ data: text }, backups] = await Promise.all([
    supabase
      .from('texts')
      .select('slug, created_at, updated_at, published, published_at, accession_number, word_count, review_state, review_note, sections_draft, sections, paragraphs_draft')
      .eq('id', id)
      .single(),
    supabase.from('text_body_backups').select('reason, created_at').eq('text_id', id),
  ])
  if (!text) return <p className="text-sm text-amber-900">The history could not be read. Reload to try again.</p>

  const events = textHistory({ ...text, backups: backups.data ?? [] })
  const waiting = [
    text.sections_draft && !sameSections(text.sections_draft, text.sections) && {
      href: `/admin/review/sections/${text.slug}`, label: 'Section headings to approve',
    },
    text.paragraphs_draft && draftState(text.paragraphs_draft) === 'pending' && {
      href: `/admin/review/paragraphs/${text.slug}`, label: 'Paragraph breaks to approve',
    },
  ].filter((w): w is { href: string; label: string } => !!w)

  const facts: [string, string][] = [
    ['Review', text.published ? 'Published' : REVIEW_LABEL[text.review_state ?? 'pending'] ?? text.review_state],
    ...(text.review_note ? [['Review note', text.review_note] as [string, string]] : []),
    ['Accession number', text.accession_number?.toString() ?? 'None'],
    ['Length', text.word_count ? `${text.word_count.toLocaleString('en-GB')} words` : 'Not counted'],
  ]

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-stone-600">{label}</dt>
            <dd className="text-stone-800 break-words">{value}</dd>
          </div>
        ))}
      </dl>

      {waiting.length > 0 && (
        <section aria-labelledby="waiting">
          <h2 id="waiting" className="text-sm font-semibold text-stone-800">Waiting for you</h2>
          <ul>
            {waiting.map(w => (
              <li key={w.href}>
                <Link href={w.href} prefetch={false} className="min-h-11 inline-flex items-center text-sm text-stone-800 underline decoration-stone-300 hover:decoration-stone-600">
                  {w.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="timeline">
        <h2 id="timeline" className="text-sm font-semibold text-stone-800 mb-2">Timeline</h2>
        {backups.error && <p className="mb-2 text-sm text-amber-900">Earlier versions could not be read. Reload to try again.</p>}
        <ol className="border-l border-stone-300 pl-4 space-y-3">
          {events.map(e => (
            <li key={`${e.at}${e.label}`} className="text-sm">
              <time dateTime={e.at} className="text-stone-600">{when(e.at)}</time>
              <p className="text-stone-800">{e.label}</p>
              {e.detail && <p className="text-stone-600">{e.detail}</p>}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-stone-600">
          Single edits are not logged, so changes between these dates do not appear. An earlier version is kept only when a
          correction run replaces the text.
        </p>
      </section>
    </div>
  )
}
