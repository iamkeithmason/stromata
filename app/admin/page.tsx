import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { readQueue } from '@/lib/pipeline/queue'
import { hasOutput } from '@/lib/pipeline/outputs'
import { LANES, groupByLane, type LaneId } from '@/lib/pipeline/lanes'
import { resolveLiveStatuses } from '@/lib/pipeline/liveStatus'
import { listStagedBundles } from '@/lib/sourcer/staging'
import { countEditorialWaiting } from '@/lib/admin/editorial-waiting'
import { waitingActions } from '@/lib/admin/next-action'
import { one, type MaybeEmbedded } from '@/lib/collections/author'
import AgentSchedule from './AgentSchedule'

// Overview: what is wrong, what to do next, and where everything in the
// pipeline has got to. Nothing here may grow with the corpus: lists are capped,
// everything else is a count. Indexes belong on their own pages (lib/admin/nav.ts).

/** Rows shown per alert before "and N more". */
const ALERT_ROWS = 5

export const metadata = { title: 'Overview' }

type AlertRow = {
  id: string; title: string
  author: MaybeEmbedded<{ id: string; name: string }>
  collection: MaybeEmbedded<{ id: string; title: string }>
}

/** The pipeline half: lane counts, and Sourcer bundles nobody has picked up. */
async function readPipeline(): Promise<{ lanes: Map<LaneId, number>; sourcerBundles: number } | null> {
  try {
    const queue = await readQueue()
    const slugOf = (p: { collection_slug?: string; id: string }) => p.collection_slug || p.id
    const [live, bundles] = await Promise.all([
      resolveLiveStatuses(queue.prospects.filter(p => p.status === 'imported').map(slugOf)),
      listStagedBundles(queue),
    ])
    const placed = groupByLane(
      await Promise.all(
        queue.prospects.map(async p => ({
          ...p,
          _hasOutput: await hasOutput(slugOf(p)),
          _liveStatus: live.get(slugOf(p))?.status ?? ('unknown' as const),
        }))
      )
    )
    return {
      lanes: new Map(LANES.map(l => [l.id, placed.get(l.id)!.length])),
      // Once bridged, a bundle is a prospect and is counted in the lanes.
      sourcerBundles: bundles.filter(b => b.bridgeStatus === null).length,
    }
  } catch {
    return null
  }
}

type Props = { searchParams: Promise<{ success?: string }> }

export default async function AdminOverview({ searchParams }: Props) {
  const params = await searchParams
  const supabase = createServerClient()
  const drafts = () => supabase.from('texts').select('id', { count: 'exact', head: true }).eq('published', false)

  const [draftAuthor, draftCollection, approved, pending, introductions, editorial, pipeline] = await Promise.all([
    // A published text whose author or collection is still hidden is a
    // half-published state. The public pages degrade gracefully, so it is not a
    // dead link, but it is almost always an oversight worth finishing.
    supabase
      .from('texts')
      .select('id, title, author:authors!inner(id, name, draft)', { count: 'exact' })
      .eq('published', true)
      .eq('author.draft', true)
      .order('title')
      .limit(ALERT_ROWS),
    supabase
      .from('texts')
      .select('id, title, collection:collections!inner(id, title, published)', { count: 'exact' })
      .eq('published', true)
      .eq('collection.published', false)
      .order('title')
      .limit(ALERT_ROWS),
    drafts().eq('review_state', 'approved'),
    drafts().or('review_state.is.null,review_state.eq.pending'),
    supabase
      .from('collections')
      .select('id', { count: 'exact', head: true })
      .not('description_draft', 'is', null)
      .or('description.is.null,description.eq.'),
    countEditorialWaiting(supabase),
    readPipeline(),
  ])

  const countOf = (r: { count: number | null; error: unknown }) => (r.error ? null : r.count)

  const { next, then, unread } = waitingActions({
    approvedDrafts: countOf(approved),
    pendingDrafts: countOf(pending),
    fetchedToReview: pipeline ? pipeline.lanes.get('review')! : null,
    sourcerBundles: pipeline ? pipeline.sourcerBundles : null,
    introductions: countOf(introductions),
    ...editorial,
  })

  const alerts = [
    {
      key: 'author',
      result: draftAuthor,
      message: 'Live, but the author is still a draft: their page shows no bio and they are missing from the Authors index.',
      more: '/admin/texts?status=published&authorDraft=yes',
      fix: (t: AlertRow) => {
        const a = one(t.author)
        return a && { name: a.name, href: `/admin/authors/${a.id}/edit`, label: 'Open author' }
      },
    },
    {
      key: 'collection',
      result: draftCollection,
      message: 'Live, but the collection is still a draft: it is hidden from the site, so the text stands alone.',
      more: '/admin/collections',
      fix: (t: AlertRow) => {
        const c = one(t.collection)
        return c && { name: c.title, href: `/admin/collections/${c.id}/edit`, label: 'Open collection' }
      },
    },
  ].map(a => ({ ...a, count: countOf(a.result), rows: (a.result.data ?? []) as unknown as AlertRow[] }))
  const raised = alerts.filter(a => a.count)
  const alertsUnread = alerts.some(a => a.count === null)

  return (
    <main className="space-y-8">
      <h1 className="text-lg font-semibold text-stone-800">Overview</h1>

      {params.success === 'text' && (
        <p role="status" className="text-sm text-green-700 bg-green-50 border border-green-200 rounded px-3 py-2">
          Text saved successfully.
        </p>
      )}

      {(raised.length > 0 || alertsUnread) && (
        <section aria-labelledby="alerts" className="border border-amber-300 bg-amber-50 rounded px-4 py-3">
          <h2 id="alerts" className="text-sm font-semibold text-amber-900">Needs attention</h2>
          {alertsUnread && (
            <p className="text-sm text-amber-900 mt-1">The check for half-published texts could not run. Reload to try again.</p>
          )}
          {raised.map(a => (
            <div key={a.key} className="mt-2">
              <p className="text-sm text-amber-900">{a.message}</p>
              <ul className="mt-1">
                {a.rows.map(t => {
                  const fix = a.fix(t)
                  return (
                    <li key={t.id} className="flex flex-wrap items-center gap-x-3 text-sm text-stone-700">
                      <Link href={`/admin/texts/${t.id}/edit`} prefetch={false} className="min-h-11 inline-flex items-center font-medium underline hover:text-stone-900">
                        {t.title}
                      </Link>
                      {fix && (
                        <Link href={fix.href} prefetch={false} className="min-h-11 inline-flex items-center underline text-amber-900 hover:text-stone-900">
                          {fix.label}: {fix.name}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
              {a.count! > a.rows.length && (
                <Link href={a.more} prefetch={false} className="min-h-11 inline-flex items-center text-sm underline text-amber-900 hover:text-stone-900">
                  and {a.count! - a.rows.length} more
                </Link>
              )}
            </div>
          ))}
        </section>
      )}

      <section aria-labelledby="next">
        <h2 id="next" className="text-sm font-semibold text-stone-800 mb-2">Next for you</h2>
        {next ? (
          <Link
            href={next.href}
            prefetch={false}
            className="flex items-center justify-between gap-3 rounded bg-stone-800 text-white px-4 py-4 text-lg font-semibold hover:bg-stone-700 transition-colors"
          >
            {next.title}
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          unread.length === 0 && <p className="text-sm text-stone-600">Nothing is waiting for you.</p>
        )}
        {then.length > 0 && (
          <ul className="mt-2 divide-y divide-stone-200">
            {then.map(a => (
              <li key={a.key}>
                <Link href={a.href} prefetch={false} className="min-h-11 flex items-center justify-between gap-3 px-4 text-sm text-stone-700 hover:text-stone-900 hover:bg-white transition-colors">
                  {a.title}
                  <span aria-hidden="true" className="text-stone-500">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {unread.length > 0 && (
          <p className="text-sm text-amber-800 mt-2">Could not be counted just now: {unread.join(', ')}.</p>
        )}
      </section>

      <section aria-labelledby="funnel">
        <h2 id="funnel" className="text-sm font-semibold text-stone-800">From prospect to published</h2>
        <p className="text-sm text-stone-600 mt-0.5 mb-2">Works at each step. One work can hold many texts.</p>
        {pipeline ? (
          <ol className="border border-stone-200 rounded bg-white divide-y divide-stone-100">
            {LANES.filter(l => l.id !== 'rejected').map(l => (
              <li key={l.id}>
                <Link
                  href={`/admin/pipeline#lane-${l.id}`}
                  prefetch={false}
                  className="min-h-11 flex items-center gap-3 px-4 text-sm text-stone-700 hover:bg-stone-50 hover:text-stone-900 transition-colors"
                >
                  <span className="w-8 text-right text-base font-semibold tabular-nums text-stone-900">{pipeline.lanes.get(l.id)}</span>
                  <span className="flex-1">{l.label}</span>
                  {l.owner !== '–' && <span className="text-xs text-stone-500">{l.owner}</span>}
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-amber-800">The pipeline could not be read just now. Reload to try again.</p>
        )}
        <AgentSchedule />
      </section>
    </main>
  )
}
