'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import IntroductionDraft from '../../IntroductionDraft'

export type TextOption = { id: string; title: string; slug: string; published: boolean; authorName: string | null }
type Member = { textId: string; note: string }

const input = 'w-full px-3 py-2 border border-stone-300 rounded text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-400 bg-white'
const label = 'block text-sm font-medium text-stone-700 mb-1'
const small = 'px-2 py-1 text-xs border border-stone-300 rounded text-stone-600 hover:border-stone-500 disabled:opacity-30'

type Props = {
  id: string
  initial: { title: string; slug: string; subtitle: string; introduction: string; published: boolean; members: Member[] }
  options: TextOption[]
}

/**
 * Edit a Reading: its words (title, subtitle, introduction), its texts in order
 * with a one-line note each, and whether it is published. Saving writes the
 * whole list; the server numbers positions 1..n.
 */
export default function EditReadingForm({ id, initial, options }: Props) {
  const router = useRouter()
  const [title, setTitle] = useState(initial.title)
  const [slug, setSlug] = useState(initial.slug)
  const [subtitle, setSubtitle] = useState(initial.subtitle)
  const [introduction, setIntroduction] = useState(initial.introduction)
  const [published, setPublished] = useState(initial.published)
  const [members, setMembers] = useState<Member[]>(initial.members)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const byId = useMemo(() => new Map(options.map(o => [o.id, o])), [options])
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 3) return []
    const inReading = new Set(members.map(m => m.textId))
    return options
      .filter(o => !inReading.has(o.id))
      .filter(o => o.title.toLowerCase().includes(q) || (o.authorName ?? '').toLowerCase().includes(q))
      .slice(0, 8)
  }, [query, options, members])

  const drafts = members.filter(m => !byId.get(m.textId)?.published)

  function move(i: number, d: -1 | 1) {
    setMembers(ms => {
      const next = [...ms]
      const [m] = next.splice(i, 1)
      next.splice(i + d, 0, m)
      return next
    })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSaved(false)
    const res = await fetch(`/api/admin/readings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title, slug, subtitle, introduction, published,
        texts: members.map(m => ({ text_id: m.textId, note: m.note })),
      }),
    })
    setLoading(false)
    if (res.ok) { setSaved(true); router.refresh() }
    else setError((await res.json()).error || 'Something went wrong.')
  }

  return (
    <form onSubmit={save} className="space-y-6 max-w-3xl">
      <div>
        <label className={label}>Title</label>
        <input value={title} onChange={e => setTitle(e.target.value)} required className={input} />
      </div>
      <div>
        <label className={label}>
          Slug <span className="text-stone-400 font-normal">(the page is /readings/{slug || '…'}; the print edition&rsquo;s QR code points here)</span>
        </label>
        <input value={slug} onChange={e => setSlug(e.target.value)} required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={input} />
      </div>
      <div>
        <label className={label}>Subtitle <span className="text-stone-400 font-normal">(one line under the title)</span></label>
        <input value={subtitle} onChange={e => setSubtitle(e.target.value)} className={input} />
      </div>
      <IntroductionDraft
        initialDraft={null}
        onUse={setIntroduction}
        request={() =>
          fetch(`/api/admin/readings/${id}/draft-introduction`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            // What is on screen, so a draft can follow an unsaved reordering.
            body: JSON.stringify({ title, subtitle, texts: members.map(m => ({ text_id: m.textId, note: m.note })) }),
          })
        }
      />
      <div>
        <label className={label}>
          Introduction <span className="text-stone-400 font-normal">(plain prose; leave a blank line between paragraphs)</span>
        </label>
        <textarea value={introduction} onChange={e => setIntroduction(e.target.value)} rows={10} className={input} />
      </div>

      <div>
        <p className={label}>Texts, in reading order</p>
        <ol className="border border-stone-200 rounded divide-y divide-stone-100">
          {members.length === 0 && <li className="px-4 py-3 text-sm text-stone-400">No texts yet.</li>}
          {members.map((m, i) => {
            const t = byId.get(m.textId)
            return (
              <li key={m.textId} className="px-4 py-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm">
                    <span className="text-stone-400 mr-2">{i + 1}.</span>
                    <span className="text-stone-800 font-medium">{t?.title ?? m.textId}</span>
                    {t?.authorName && <span className="text-stone-500"> · {t.authorName}</span>}
                    {t && !t.published && <span className="ml-2 text-xs text-amber-700">draft (hidden until published)</span>}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                    <button type="button" className={small} disabled={i === members.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                    <button type="button" className={small} onClick={() => setMembers(ms => ms.filter(x => x.textId !== m.textId))}>Remove</button>
                  </div>
                </div>
                <input
                  value={m.note}
                  maxLength={280}
                  placeholder="Why this text is here, in one sentence (optional)"
                  onChange={e => setMembers(ms => ms.map(x => x.textId === m.textId ? { ...x, note: e.target.value } : x))}
                  className={input + ' text-sm'}
                />
              </li>
            )
          })}
        </ol>
        <div className="mt-3">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Add a text: type 3+ letters of a title or author" className={input} />
          {matches.length > 0 && (
            <ul className="border border-stone-200 rounded mt-1 divide-y divide-stone-100">
              {matches.map(o => (
                <li key={o.id}>
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2 text-sm hover:bg-stone-50"
                    onClick={() => { setMembers(ms => [...ms, { textId: o.id, note: '' }]); setQuery('') }}
                  >
                    {o.title}
                    {o.authorName && <span className="text-stone-500"> · {o.authorName}</span>}
                    {!o.published && <span className="ml-2 text-xs text-amber-700">draft</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input type="checkbox" id="published" checked={published} onChange={e => setPublished(e.target.checked)} className="rounded border-stone-300" />
        <label htmlFor="published" className="text-sm text-stone-700">Published</label>
        {published && !introduction.trim() && (
          <span className="text-xs text-amber-700 ml-2">It will publish without an introduction.</span>
        )}
        {published && drafts.length > 0 && (
          <span className="text-xs text-amber-700 ml-2">{drafts.length} draft text(s) stay hidden until published.</span>
        )}
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved. The public pages refresh now.</p>}

      <div className="pt-2 pb-12">
        <button type="submit" disabled={loading}
          className="px-6 py-2 bg-stone-800 text-white rounded hover:bg-stone-700 disabled:opacity-50 transition-colors">
          {loading ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}
