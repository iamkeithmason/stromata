'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'
import type { chapterRows } from '@/lib/ai-translations'

/**
 * Every chapter of a part-translated work, by book, with a button to ask for the ones not done yet.
 * A tap fires `translation-request` (from · collection · chapter) once per chapter per browser. The
 * count is the whole point: it tells the editor which chapters to translate next, if any. Readers who
 * block the tracker can't be counted, so read it as a floor; the request is saved only once sent, so
 * theirs is open again on the next visit.
 */
type Books = ReturnType<typeof chapterRows>

function readSaved(key: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(saved) ? saved.filter(x => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function ChapterRequests({ collectionSlug, books }: { collectionSlug: string; books: Books }) {
  const storageKey = `stromata:translation-requests:${collectionSlug}`
  const [requested, setRequested] = useState<string[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => setRequested(readSaved(storageKey)), [storageKey])

  const request = (id: string, spoken: string) => {
    if (requested.includes(id)) return
    setRequested([...requested, id])
    setMessage(`Thank you. Requested: ${spoken}.`)
    whenTrackerReady(tracker => {
      tracker.track('translation-request', { from: 'collection-page', collection: collectionSlug, chapter: id })
      try {
        localStorage.setItem(storageKey, JSON.stringify([...new Set([...readSaved(storageKey), id])]))
      } catch {}
    })
  }

  return (
    <div>
      {books.map(book => (
        <details key={book.numeral} className="chapter-book" style={{ borderBottom: '1px solid var(--rule-soft)' }}>
          <summary className="flex items-center gap-3 min-h-[44px] py-3 cursor-pointer" style={{ color: 'var(--ink)' }}>
            <span className="flex-1">
              <span className="font-serif block">Book {book.numeral}: {book.subject}</span>
              <span className="block text-xs mt-0.5" style={{ color: 'var(--ink-mute)' }}>{book.chapterCount} chapters</span>
            </span>
            <span aria-hidden className="chapter-book-mark shrink-0" style={{ color: 'var(--ink-mute)' }}>+</span>
          </summary>
          <ul className="pb-4">
            {book.rows.map(row => {
              const done = requested.includes(row.id)
              return (
                <li key={row.id} className="flex items-center gap-3 py-1" style={{ borderTop: '1px solid var(--rule-soft)' }}>
                  <span className="text-sm tabular-nums shrink-0 w-9 text-right" style={{ color: 'var(--ink-mute)' }}>{row.label}</span>
                  <span className="font-serif flex-1 min-w-0 py-2" style={{ color: 'var(--ink)', lineHeight: 1.35 }}>{row.subject}</span>
                  {row.textSlug ? (
                    <Link
                      prefetch={false}
                      href={`/texts/${row.textSlug}`}
                      data-umami-event="text-open"
                      data-umami-event-from="collection-page"
                      data-umami-event-text={row.textSlug}
                      aria-label={`Read ${row.spoken}`}
                      className="shrink-0 inline-flex items-center justify-end min-h-[44px] w-24 text-sm underline underline-offset-2 hover:opacity-70 transition-opacity"
                      style={{ color: 'var(--ink)' }}
                    >
                      Read
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-disabled={done}
                      aria-label={done ? `Requested: ${row.spoken}` : `Request ${row.spoken}`}
                      onClick={() => request(row.id, row.spoken)}
                      className="shrink-0 inline-flex items-center justify-center min-h-[44px] w-24 text-sm hover:opacity-70 transition-opacity print:hidden"
                      style={{
                        color: done ? 'var(--ink-mute)' : 'var(--ink)',
                        border: `1px solid ${done ? 'transparent' : 'var(--rule)'}`,
                        borderRadius: '2px',
                      }}
                    >
                      {done ? 'Requested' : 'Request'}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </details>
      ))}
      <p role="status" className="sr-only">{message}</p>
    </div>
  )
}
