'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { approvalProblems, bioWarnings, sameBio, wordCount } from '@/scripts/lib/author-bios.mjs'

type Lane = 'pending' | 'approved' | 'held'

type Props = {
  id: string
  name: string
  slug: string
  years: string | null
  tradition: string | null
  texts: number
  liveBio: string | null
  liveSource: string | null
  initial: string
  initialLane: Lane
  next: { slug: string; name: string } | null
}

const AUTOSAVE_MS = 900

/**
 * One author's bio, edited on a phone. Edits autosave to the draft; the live page
 * changes only on Approve. Requests run one at a time, so a slow autosave can never
 * land after the approval that follows it.
 */
export default function BioEditor(props: Props) {
  const { id, name, slug, years, tradition, texts, next } = props
  const router = useRouter()
  const [text, setText] = useState(props.initial)
  const [live, setLive] = useState({ bio: props.liveBio, bio_source: props.liveSource })
  const [lane, setLane] = useState<Lane>(props.initialLane)
  const [busy, setBusy] = useState<'approve' | 'hold' | null>(null)
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [error, setError] = useState<string | null>(null)
  /** The editor's text before "Use the current bio" replaced it. */
  const [setAside, setSetAside] = useState<string | null>(null)

  const area = useRef<HTMLTextAreaElement>(null)
  const latest = useRef(props.initial)
  const stored = useRef(props.initial)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const line = useRef<Promise<unknown>>(Promise.resolve())
  /** The text a request now under way is carrying. */
  const sending = useRef<string | null>(null)
  /** The live bio, put in the box by "Start from this bio" and not edited since. */
  const untouched = useRef<string | null>(null)
  const nextLink = useRef<HTMLAnchorElement>(null)
  const decided = useRef(false)

  const problems = useMemo(() => approvalProblems(text) as string[], [text])
  const warnings = useMemo(() => bioWarnings(text, live) as string[], [text, live])
  const approved = lane === 'approved' && sameBio(text, live.bio)

  const send = useCallback(
    (action: 'save' | 'approve' | 'hold', bio: string) => {
      sending.current = bio
      const request = line.current.then(async () => {
        const res = await fetch(`/api/admin/review/authors/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, bio }),
          keepalive: true, // an edit made just before leaving the page still lands
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(json.error ?? `Save failed (${res.status}).`)
        stored.current = bio
        return json as { bio_source?: string }
      })
      line.current = request.catch(() => {}).then(() => { if (sending.current === bio) sending.current = null })
      return request
    },
    [id]
  )

  const saveNow = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    const bio = latest.current
    if (bio === stored.current) return
    setSaved('saving')
    try {
      await send('save', bio)
      setSaved(latest.current === bio ? 'saved' : 'idle')
      setError(null)
    } catch (e) {
      setSaved('failed')
      setError((e as Error).message)
    }
  }, [send])

  function edit(value: string) {
    untouched.current = null
    latest.current = value
    setText(value)
    setSaved('idle')
    setError(null)
    setLane('pending')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(saveNow, AUTOSAVE_MS)
  }

  // Leaving with an edit not stored yet, whether it is waiting or a save failed.
  // Text already on its way is left alone: a second save would undo an approval.
  useEffect(() => {
    const flush = () => { if (latest.current !== sending.current && latest.current !== untouched.current) void saveNow() }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [saveNow])

  // Keep the line being typed above the fixed bar.
  useEffect(() => {
    const root = document.documentElement
    root.style.scrollPaddingBottom = '8rem'
    return () => { root.style.scrollPaddingBottom = '' }
  }, [])

  // The pressed button is gone once a decision lands, so move focus to what replaced it.
  useEffect(() => {
    if (!decided.current) return
    decided.current = false
    nextLink.current?.focus()
  }, [lane])

  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [text])

  // Putting the live bio in the box leaves the stored draft alone until an edit,
  // Hold or Approve, so leaving now still keeps the draft. An edit that could not
  // be saved first stops the swap, with its error showing.
  async function startFromLive() {
    await saveNow()
    if (latest.current !== stored.current) return
    const bio = live.bio!.trim()
    setSetAside(latest.current)
    untouched.current = bio
    latest.current = bio
    setText(bio)
    setSaved('idle')
    area.current?.focus()
  }

  function goBack(to: string) {
    untouched.current = null
    latest.current = to
    setText(to)
    setSetAside(null)
    void saveNow() // a no-op unless the swapped text was edited and saved
  }

  async function decide(action: 'approve' | 'hold') {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    const bio = latest.current
    setBusy(action)
    setError(null)
    try {
      const json = await send(action, bio)
      setSaved('idle')
      setSetAside(null)
      decided.current = true
      if (action === 'approve') {
        setLive({ bio, bio_source: json.bio_source ?? null })
        setLane('approved')
      } else {
        setLane('held')
      }
      router.refresh() // the list and the next author
    } catch (e) {
      if (bio !== stored.current) setSaved('failed')
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const source = live.bio_source?.trim() || 'source not recorded'
  const canSwap = !!live.bio?.trim() && !sameBio(text, live.bio)

  return (
    <div className="pb-36">
      <header className="mb-5">
        <h1 className="text-lg font-semibold text-stone-800 leading-snug">{name}</h1>
        <p className="text-sm text-stone-600 mt-1">
          {[years, tradition, `${texts} text${texts === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
        </p>
        <a
          href={`/authors/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="inline-block py-3.5 text-xs text-stone-600 underline"
        >
          Open the author page ↗
        </a>
      </header>

      <label htmlFor="bio" className="block text-sm font-medium text-stone-700">
        {approved ? 'Live bio' : 'New bio'}
      </label>
      <textarea
        id="bio"
        ref={area}
        value={text}
        onChange={e => edit(e.target.value)}
        readOnly={busy !== null}
        rows={8}
        aria-describedby="bio-status bio-notes"
        placeholder="No draft yet. Write one here, or start from the current bio below."
        className="mt-1 w-full border border-stone-400 rounded px-3 py-3 text-base leading-relaxed text-stone-800 font-serif resize-none overflow-hidden"
      />
      <p className="mt-1 flex justify-between gap-3 text-xs text-stone-600">
        <span className="tabular-nums">{wordCount(text)} words</span>
        <span id="bio-status" role="status">
          {saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'Draft saved' : saved === 'failed' ? 'Draft not saved' : ''}
        </span>
      </p>
      <ul id="bio-notes" className="mt-1 text-xs text-amber-800 space-y-0.5">
        {text.trim() && [...problems, ...warnings].map(w => <li key={w}>{w}</li>)}
      </ul>

      {setAside !== null && (
        <button
          type="button"
          onClick={() => goBack(setAside)}
          className="mt-2 min-h-[44px] text-sm text-stone-700 underline"
        >
          Back to what was here before
        </button>
      )}

      {!approved && (
        <section className="mt-6 border border-stone-200 rounded p-4 bg-stone-50" aria-labelledby="live-heading">
          <h2 id="live-heading" className="text-sm font-medium text-stone-700">On the site now</h2>
          <p className="text-xs text-stone-600 mt-0.5">{live.bio?.trim() ? source : 'No bio'}</p>
          {live.bio?.trim() && (
            <p className="mt-3 text-sm leading-relaxed text-stone-700 whitespace-pre-line break-words">{live.bio.trim()}</p>
          )}
          {canSwap && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={startFromLive}
              className="mt-3 min-h-[44px] px-4 border border-stone-400 rounded text-sm text-stone-700 bg-white disabled:opacity-40"
            >
              Start from this bio
            </button>
          )}
        </section>
      )}

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="max-w-3xl mx-auto">
          <p role="alert" className={error ? 'text-sm text-red-700 mb-2' : 'sr-only'}>{error}</p>
          <p role="status" className={!error && (approved || lane === 'held') ? 'text-sm text-stone-700 mb-2' : 'sr-only'}>
            {approved ? 'Approved: live on the site.' : lane === 'held' ? 'Held. The site is unchanged.' : ''}
          </p>
          <div className="flex gap-2">
            {!approved && lane !== 'held' && (
              <button
                type="button"
                onClick={() => decide('hold')}
                disabled={busy !== null}
                className="flex-1 min-h-[44px] border border-stone-400 rounded py-3 text-sm text-stone-700 disabled:opacity-40"
              >
                {busy === 'hold' ? 'Holding…' : 'Hold'}
              </button>
            )}
            {!approved && (
              <button
                type="button"
                onClick={() => decide('approve')}
                disabled={busy !== null || problems.length > 0}
                className="flex-1 min-h-[44px] rounded py-3 text-sm bg-stone-800 text-white active:bg-stone-700 disabled:opacity-40"
              >
                {busy === 'approve' ? 'Approving…' : 'Approve'}
              </button>
            )}
            {(approved || lane === 'held') && (
              <Link
                ref={nextLink}
                href={next ? `/admin/review/authors/${next.slug}` : '/admin/review/authors'}
                className={`flex-1 min-h-[44px] rounded py-3 px-3 text-sm text-center truncate ${
                  approved ? 'bg-stone-800 text-white active:bg-stone-700' : 'border border-stone-400 text-stone-700'
                }`}
              >
                {next ? `Next: ${next.name}` : 'Back to the list'}
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
