'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { BatchPlan, LeftOutGroup } from '@/lib/review/batch'
import { REVIEW_PAGE_SIZE, pageForIndex, type Progress } from '@/lib/review/queue'

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-800'

type Props = {
  collectionId: string
  slug: string
  page: number
  /** Every draft in the collection, in reading order: it places each one on its page. */
  orderedIds: string[]
  plan: BatchPlan
  progress: Progress
  gateOpen: boolean
  firstPendingId: string | null
  onApproved: (ids: string[]) => void
  onUndone: (ids: string[]) => void
  /** Resolves to what went wrong, or null. */
  onHold: (id: string) => Promise<string | null>
  held: { id: string; title: string }[]
}

/**
 * The collection as one decision: what its drafts share, which ones need their
 * own look, and one button for the rest.
 */
export default function BatchPanel({
  collectionId, slug, page, orderedIds, plan, progress, gateOpen, firstPendingId,
  onApproved, onUndone, onHold, held,
}: Props) {
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState<{ ids: string[]; skipped: string[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  // What was pressed disappears from the page each time, so focus is moved by hand.
  const [focusOn, setFocusOn] = useState<string | null>(null)
  const panel = useRef<HTMLElement>(null)
  const { ready, leftOut, leftOutCount, shared } = plan

  useEffect(() => {
    if (!focusOn) return
    const target = panel.current?.querySelector<HTMLElement>(`[data-focus="${focusOn}"]`)
    ;(target ?? panel.current?.querySelector<HTMLElement>('[data-focus="heading"]'))?.focus()
    setFocusOn(null)
  }, [focusOn])

  async function hold(id: string) {
    const i = ready.findIndex(t => t.id === id)
    const next = ready[i + 1] ?? ready[i - 1]
    setError(null)
    const saving = onHold(id)
    setFocusOn(next ? `hold-${next.id}` : 'heading')
    const problem = await saving
    setError(problem)
    if (problem) setFocusOn('error')
  }

  async function send(action: 'approve' | 'undo', ids: string[]) {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/review/collections/${collectionId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, text_ids: ids }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(json.error ?? 'Could not save.')
      const skipped = (json.skipped as { title: string }[]).map(s => s.title)
      if (action === 'approve') {
        onApproved(json.changed)
        setLast({ ids: json.changed, skipped })
        setFocusOn('result')
      } else {
        onUndone(json.changed)
        setLast(null)
        if (skipped.length > 0) setError(`Not put back, because they changed meanwhile: ${skipped.join(', ')}. Reload to see them.`)
        setFocusOn('heading')
      }
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Could not reach the site. Check your connection and try again.'
          : err instanceof Error ? err.message : 'Could not save.'
      )
      setFocusOn('error')
    } finally {
      setBusy(false)
    }
  }

  const place = (id: string) => pageForIndex(orderedIds.indexOf(id), REVIEW_PAGE_SIZE)

  return (
    <section ref={panel} className="border border-stone-300 rounded p-4 mb-5 bg-white" aria-labelledby="batch-heading">
      <h2 id="batch-heading" data-focus="heading" tabIndex={-1} className="outline-none text-sm font-semibold text-stone-800">Approve together</h2>
      <p className="text-sm text-stone-600 mt-1" aria-live="polite">
        {ready.length > 0
          ? `${ready.length} of ${progress.total} are ready.`
          : progress.pending > 0
            ? progress.approved > 0
              ? 'No more can be approved together.'
              : 'None can be approved together.'
            : 'Every draft here has been decided.'}
        {leftOutCount > 0 && ` ${leftOutCount} left out.`}
        {progress.approved > 0 && ` ${progress.approved} approved.`}
        {progress.held > 0 && ` ${progress.held} held.`}
      </p>

      {shared.length > 0 && (
        <div className="mt-3 border border-amber-300 bg-amber-50 rounded px-3 py-2">
          <p className="text-xs font-semibold text-amber-900">True of every draft here</p>
          <ul className="mt-1 space-y-1">
            {shared.map(w => <li key={w} className="text-xs text-amber-900">{w}</li>)}
          </ul>
        </div>
      )}

      {leftOut.length > 0 && (
        <div className="mt-3">
          <h3 className="text-xs font-semibold text-stone-700">Left out</h3>
          {leftOut.map(group => (
            <LeftOut key={group.reason} group={group} slug={slug} page={page} place={place} />
          ))}
        </div>
      )}

      {held.length > 0 && (
        <LeftOut group={{ reason: 'Held', texts: held }} slug={slug} page={page} place={place} />
      )}

      {ready.length > 0 && (
        <details className="mt-2">
          <summary className={`text-sm text-stone-700 cursor-pointer select-none min-h-[44px] py-3 rounded ${FOCUS}`}>
            Read the {ready.length} that {ready.length === 1 ? 'is' : 'are'} ready
          </summary>
          <ul className="divide-y divide-stone-200 border-y border-stone-200">
            {ready.map(t => (
              <li key={t.id} className="py-3">
                <p className="text-sm font-medium text-stone-800">{t.title}</p>
                <p className="text-sm text-stone-600 mt-1 italic">{t.summary}</p>
                <p className="text-sm text-stone-600 mt-1 leading-relaxed whitespace-pre-line">{t.introduction}</p>
                <div className="flex gap-3 mt-2">
                  <button
                    type="button"
                    data-focus={`hold-${t.id}`}
                    onClick={() => hold(t.id)}
                    className={`flex-1 min-h-[44px] rounded border border-stone-300 text-sm text-stone-700 active:bg-stone-100 ${FOCUS}`}
                  >
                    Hold<span className="sr-only"> {t.title}</span>
                  </button>
                  <CardLink
                    id={t.id}
                    slug={slug}
                    page={page}
                    target={place(t.id)}
                    className={`flex-1 min-h-[44px] rounded border border-stone-300 text-sm text-stone-700 active:bg-stone-100 inline-flex items-center justify-center ${FOCUS}`}
                  >
                    Edit<span className="sr-only"> {t.title}</span>
                  </CardLink>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}

      {ready.length > 0 && (
        <button
          type="button"
          onClick={() => send('approve', ready.map(t => t.id))}
          disabled={busy || !gateOpen}
          className={`mt-3 w-full min-h-[48px] rounded font-medium text-sm bg-stone-800 text-white active:bg-stone-700 disabled:bg-stone-200 disabled:text-stone-600 ${FOCUS}`}
        >
          {busy ? 'Saving…' : `Approve ${ready.length} of ${progress.total}`}
        </button>
      )}
      {ready.length > 0 && (
        <p className="text-xs text-stone-600 mt-2">
          {gateOpen
            ? 'Nothing goes live until you press Publish.'
            : 'Verify provenance above first.'}
        </p>
      )}

      {error && (
        <p role="alert" data-focus="error" tabIndex={-1} className="outline-none scroll-my-24 mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
          {error}
        </p>
      )}

      {last && (
        <div
          role="status"
          data-focus="result"
          tabIndex={-1}
          className={`mt-3 border rounded px-3 py-2 outline-none ${
            last.ids.length > 0 ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'
          }`}
        >
          <p className={`text-sm ${last.ids.length > 0 ? 'text-green-900' : 'text-amber-900'}`}>
            {last.ids.length > 0 ? `Approved ${last.ids.length} together.` : 'None were approved.'}
          </p>
          {last.skipped.length > 0 && (
            <p className="text-xs text-stone-700 mt-1">
              Skipped, because the saved copy is no longer ready: {last.skipped.join(', ')}.
            </p>
          )}
          {last.skipped.length > 0 && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={`min-h-[44px] mr-4 text-sm text-stone-800 underline rounded ${FOCUS}`}
            >
              Reload to see them
            </button>
          )}
          {last.ids.length > 0 && (
            <button
              type="button"
              onClick={() => send('undo', last.ids)}
              disabled={busy}
              className={`min-h-[44px] text-sm text-green-900 underline rounded ${FOCUS}`}
            >
              {busy ? 'Saving…' : 'Undo'}
            </button>
          )}
        </div>
      )}

      {firstPendingId && (
        <CardLink
          id={firstPendingId}
          slug={slug}
          page={page}
          target={place(firstPendingId)}
          className={`mt-1 min-h-[44px] inline-flex items-center text-sm text-stone-700 underline rounded ${FOCUS}`}
        >
          Go to the first undecided draft
        </CardLink>
      )}
    </section>
  )
}

function LeftOut({
  group, slug, page, place,
}: {
  group: LeftOutGroup
  slug: string
  page: number
  place: (id: string) => number
}) {
  return (
    <details className="border-b border-stone-200">
      <summary className={`text-sm text-stone-700 cursor-pointer min-h-[44px] py-3 rounded ${FOCUS}`}>
        {group.reason} <span className="text-stone-500 tabular-nums">({group.texts.length})</span>
      </summary>
      <ul className="pb-2">
        {group.texts.map(t => (
          <li key={t.id}>
            <CardLink
              id={t.id}
              slug={slug}
              page={page}
              target={place(t.id)}
              className={`min-h-[44px] flex items-center text-sm text-stone-700 underline rounded ${FOCUS}`}
            >
              {t.title}
            </CardLink>
          </li>
        ))}
      </ul>
    </details>
  )
}

/** To a draft's own card. In place when it is on this page, so a half-saved edit is not lost. */
function CardLink({
  id, slug, page, target, className, children,
}: {
  id: string
  slug: string
  page: number
  target: number
  className: string
  children: React.ReactNode
}) {
  return target === page ? (
    <a href={`#card-${id}`} className={className}>{children}</a>
  ) : (
    <Link href={`/admin/review/${slug}?page=${target}#card-${id}`} className={className}>{children}</Link>
  )
}
