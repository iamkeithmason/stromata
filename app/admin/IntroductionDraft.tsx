'use client'

import { useState } from 'react'

type Props = {
  /** A draft already waiting (a collection's `description_draft`), or null. */
  initialDraft: string | null
  /** POST to the draft route; resolves with the route's JSON. */
  request: () => Promise<Response>
  /** Copy the draft into the live field. Nothing is saved until the form is. */
  onUse: (draft: string) => void
}

/**
 * The AI-drafted introduction, shown above the field Keith edits: a grey box
 * he can read, "Use this draft" to copy it into the field, and "Draft with AI"
 * (or "Redraft") to ask Claude for one. The draft never reaches the public page
 * by itself; the form's own save does that, after Keith has edited it.
 */
export default function IntroductionDraft({ initialDraft, request, onUse }: Props) {
  const [draft, setDraft] = useState(initialDraft ?? '')
  const [warnings, setWarnings] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function generate() {
    setBusy(true)
    setError('')
    try {
      const res = await request()
      const json = await res.json()
      if (res.ok) {
        setDraft(json.draft)
        setWarnings(json.warnings ?? [])
      } else {
        setError(json.error || 'Drafting failed.')
      }
    } catch {
      setError('Drafting failed. Check your connection and try again.')
    }
    setBusy(false)
  }

  const button = 'px-3 py-1.5 text-xs border border-stone-300 rounded text-stone-600 hover:bg-stone-100 disabled:opacity-50 transition-colors'

  return (
    <div>
      <p className="block text-sm font-medium text-stone-500 mb-1">
        Draft introduction <span className="font-normal">(AI-generated, for you to edit)</span>
      </p>
      {draft && (
        <div className="w-full px-3 py-2 mb-2 border border-stone-200 rounded bg-stone-50 text-stone-500 text-sm leading-relaxed whitespace-pre-wrap">
          {draft}
        </div>
      )}
      {warnings.length > 0 && (
        <p className="mb-2 text-xs text-amber-700">Stock phrasing to edit out: {warnings.join('; ')}.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {draft && (
          <button type="button" onClick={() => onUse(draft)} className={button}>
            Use this draft
          </button>
        )}
        <button type="button" onClick={generate} disabled={busy} className={button}>
          {busy ? 'Drafting…' : draft ? 'Redraft' : 'Draft with AI'}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
