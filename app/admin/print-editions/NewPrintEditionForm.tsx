'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const input = 'w-full px-3 py-2 border border-stone-300 rounded text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-400 bg-white'
const label = 'block text-sm font-medium text-stone-700 mb-1'

function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** Title, slug and ASIN; everything else, and the links, on the edit page. */
export default function NewPrintEditionForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [asin, setAsin] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const res = await fetch('/api/admin/print-editions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, slug, asin }),
    })
    const json = await res.json()
    if (res.ok) router.push(`/admin/print-editions/${json.id}`)
    else { setError(json.error || 'Something went wrong.'); setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
      <div>
        <label className={label}>Title</label>
        <input value={title} required className={input}
          onChange={e => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)) }} />
      </div>
      <div>
        <label className={label}>Slug</label>
        <input value={slug} required className={input} pattern="[a-z0-9]+(-[a-z0-9]+)*"
          onChange={e => { setSlug(e.target.value); setSlugTouched(true) }} />
      </div>
      <div>
        <label className={label}>ASIN <span className="text-stone-400 font-normal">(the ten characters after /dp/ in the Amazon address)</span></label>
        <input value={asin} required className={input} onChange={e => setAsin(e.target.value)} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={loading}
        className="px-6 py-2 bg-stone-800 text-white rounded hover:bg-stone-700 disabled:opacity-50 transition-colors">
        {loading ? 'Creating…' : 'Create print edition'}
      </button>
    </form>
  )
}
