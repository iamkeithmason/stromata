import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { loadBioQueue, type BioAuthor } from '@/lib/review/bio-queue'
import { isWikipediaSource } from '@/scripts/lib/author-bios.mjs'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Author bios · Review queue' }

/** What readers see on the author's page today. */
function liveNow(a: BioAuthor): string {
  if (!a.bio?.trim()) return 'no bio'
  if (isWikipediaSource(a.bio_source)) return 'Wikipedia bio'
  if (!a.bio_source?.trim()) return 'source not recorded'
  return a.bio_source
}

/**
 * The author bio queue: live authors whose page shows a Wikipedia bio, no bio,
 * or a bio with no recorded source, most published texts first. Each opens its
 * own page to edit and approve.
 */
export default async function AuthorBioQueuePage() {
  const queue = await loadBioQueue(createServerClient())
  const inLane = (lane: BioAuthor['lane']) => (queue ?? []).filter(a => a.lane === lane)
  const pending = inLane('pending')
  const drafted = pending.filter(a => a.review?.draft?.trim())
  const undrafted = pending.filter(a => !a.review?.draft?.trim())
  const held = inLane('held')
  const approved = inLane('approved')

  return (
    <main>
      <div className="mb-4">
        <Link href="/admin/review" className="inline-block py-3.5 text-xs text-stone-500 hover:text-stone-800">← Review queue</Link>
      </div>

      <h1 className="text-lg font-semibold text-stone-800">Author bios</h1>
      <p className="text-sm text-stone-600 mt-1">
        Authors whose page shows a Wikipedia bio, no bio, or one with no recorded source. Nothing changes on the
        site until you approve it.
      </p>

      {queue === null ? (
        <p className="text-sm text-amber-800 mt-8">The bios could not be loaded just now. Reload to try again.</p>
      ) : (
        <>
          <p className="text-sm text-stone-600 mt-2">
            {drafted.length} to review · {undrafted.length} without a draft · {held.length} held · {approved.length} approved
          </p>
          {pending.length + held.length === 0 && (
            <p className="text-sm text-stone-600 mt-8">Nothing to review: every live author has an editor&rsquo;s bio.</p>
          )}
          <List label="To review" rows={drafted} />
          <List label="Held" rows={held} />
          <List
            label="No draft yet"
            note="Open one to write its bio or keep the current one. Drafts come from npm run generate:review-drafts -- --authors."
            rows={undrafted}
          />
          <List label="Approved" rows={approved} />
        </>
      )}
    </main>
  )
}

function List({ label, note, rows }: { label: string; note?: string; rows: BioAuthor[] }) {
  if (rows.length === 0) return null
  return (
    <section className="mt-8">
      <h2 className="text-xs uppercase tracking-wide text-stone-500 mb-2">{label}</h2>
      {note && <p className="text-xs text-stone-500 mb-2 break-words">{note}</p>}
      <ul className="space-y-2">
        {rows.map(a => (
          <li key={a.id}>
            <Link
              href={`/admin/review/authors/${a.slug}`}
              className="block border border-stone-300 rounded p-4 active:bg-stone-100 hover:border-stone-500 transition-colors"
            >
              <span className="font-medium leading-snug text-stone-800">{a.name}</span>
              <p className="text-xs text-stone-500 mt-1">
                {a.texts} text{a.texts === 1 ? '' : 's'} · {liveNow(a)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
