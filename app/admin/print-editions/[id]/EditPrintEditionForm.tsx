'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'

export type LinkOption = {
  kind: 'text' | 'collection'
  id: string
  title: string
  slug: string
  published: boolean
  authorName: string | null
}
type Item = { kind: 'text' | 'collection'; id: string }

type Fields = {
  title: string
  slug: string
  subtitle: string
  isbn: string
  asin: string
  format: string
  price_label: string
  cover_image_path: string
  published: boolean
}

const input = 'w-full px-3 py-2 border border-stone-300 rounded text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-400 bg-white'
const label = 'block text-sm font-medium text-stone-700 mb-1'
const hint = 'text-stone-400 font-normal'
const small = 'px-2 py-1 text-xs border border-stone-300 rounded text-stone-600 hover:border-stone-500'

const key = (i: Item) => `${i.kind}:${i.id}`

/**
 * Edit a print edition: its details, the texts and collections it contains,
 * and whether the "Also in print" block shows. Linking a collection covers its
 * chapters too, so On the Priesthood is one link, not seven.
 */
export default function EditPrintEditionForm({
  id,
  initial,
  options,
}: {
  id: string
  initial: Fields & { items: Item[] }
  options: LinkOption[]
}) {
  const router = useRouter()
  const { items: initialItems, ...initialFields } = initial
  const [fields, setFields] = useState<Fields>(initialFields)
  const [items, setItems] = useState<Item[]>(initialItems)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const byKey = useMemo(() => new Map(options.map(o => [key(o), o])), [options])
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 3) return []
    const linked = new Set(items.map(key))
    return options
      .filter(o => !linked.has(key(o)))
      .filter(o => o.title.toLowerCase().includes(q) || (o.authorName ?? '').toLowerCase().includes(q))
      .slice(0, 10)
  }, [query, options, items])

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields(f => ({ ...f, [k]: k === 'published' ? e.target.checked : e.target.value }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSaved(false)
    const res = await fetch(`/api/admin/print-editions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...fields,
        items: items.map(i => (i.kind === 'text' ? { text_id: i.id } : { collection_id: i.id })),
      }),
    })
    setLoading(false)
    if (res.ok) { setSaved(true); router.refresh() }
    else setError((await res.json()).error || 'Something went wrong.')
  }

  return (
    <form onSubmit={save} className="space-y-6 max-w-3xl">
      <div>
        <label className={label}>Title <span className={hint}>(as on the cover)</span></label>
        <input value={fields.title} onChange={set('title')} required className={input} />
      </div>
      <div>
        <label className={label}>Subtitle</label>
        <input value={fields.subtitle} onChange={set('subtitle')} className={input} />
      </div>
      <div>
        <label className={label}>Slug <span className={hint}>(sent with each click as the edition)</span></label>
        <input value={fields.slug} onChange={set('slug')} required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={input} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label}>ASIN <span className={hint}>(builds both Amazon links)</span></label>
          <input value={fields.asin} onChange={set('asin')} required className={input} />
        </div>
        <div>
          <label className={label}>ISBN <span className={hint}>(13 digits)</span></label>
          <input value={fields.isbn} onChange={set('isbn')} className={input} />
        </div>
        <div>
          <label className={label}>Format</label>
          <input value={fields.format} onChange={set('format')} placeholder="Paperback" className={input} />
        </div>
        <div>
          <label className={label}>Price label <span className={hint}>(shown as written, e.g. £7.99)</span></label>
          <input value={fields.price_label} onChange={set('price_label')} className={input} />
        </div>
      </div>
      <div>
        <label className={label}>
          Cover image <span className={hint}>(a site path such as /print-editions/{fields.slug || 'slug'}.jpg, put the file in public/print-editions/; or an https address)</span>
        </label>
        <input value={fields.cover_image_path} onChange={set('cover_image_path')} className={input} />
      </div>

      <div>
        <p className={label}>Contains</p>
        <ul className="border border-stone-200 rounded divide-y divide-stone-100">
          {items.length === 0 && <li className="px-4 py-3 text-sm text-stone-400">Nothing linked yet.</li>}
          {items.map(i => {
            const o = byKey.get(key(i))
            return (
              <li key={key(i)} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <span className="text-xs uppercase tracking-wide text-stone-400 mr-2">{i.kind}</span>
                  <span className="text-stone-800 font-medium">{o?.title ?? i.id}</span>
                  {o?.authorName && <span className="text-stone-500"> · {o.authorName}</span>}
                  {o && !o.published && <span className="ml-2 text-xs text-amber-700">draft (no public page yet)</span>}
                </div>
                <button type="button" className={small} onClick={() => setItems(xs => xs.filter(x => key(x) !== key(i)))}>Remove</button>
              </li>
            )
          })}
        </ul>
        <div className="mt-3">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Link a collection or text: type 3+ letters of a title or author" className={input} />
          {matches.length > 0 && (
            <ul className="border border-stone-200 rounded mt-1 divide-y divide-stone-100">
              {matches.map(o => (
                <li key={key(o)}>
                  <button
                    type="button"
                    className="w-full text-left px-3 py-2 text-sm hover:bg-stone-50"
                    onClick={() => { setItems(xs => [...xs, { kind: o.kind, id: o.id }]); setQuery('') }}
                  >
                    <span className="text-xs uppercase tracking-wide text-stone-400 mr-2">{o.kind}</span>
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
        <input type="checkbox" id="published" checked={fields.published} onChange={set('published')} className="rounded border-stone-300" />
        <label htmlFor="published" className="text-sm text-stone-700">Show &ldquo;Also in print&rdquo; on the linked pages</label>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}
      {saved && <p className="text-sm text-green-700">Saved. The linked pages refresh now.</p>}

      <div className="pt-2 pb-12">
        <button type="submit" disabled={loading}
          className="px-6 py-2 bg-stone-800 text-white rounded hover:bg-stone-700 disabled:opacity-50 transition-colors">
          {loading ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  )
}
