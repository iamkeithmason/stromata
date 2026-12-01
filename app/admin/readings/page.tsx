import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import NewReadingForm from './NewReadingForm'

// Admin reads live rows on every visit; without this Next prerenders the list at build.
export const dynamic = 'force-dynamic'

/** Readings (migration 048): an editor's selections across authors. */
export default async function AdminReadingsPage() {
  const supabase = createServerClient()
  const { data: readings, error } = await supabase
    .from('readings')
    .select('id, slug, title, published, introduction, reading_texts(count)')
    .order('title')

  return (
    <main>
      <div className="mb-8">
        <Link href="/admin" className="text-sm text-stone-500 hover:text-stone-700">← Back to dashboard</Link>
      </div>
      <h1 className="text-2xl font-serif text-stone-800 mb-2">Readings</h1>
      <p className="text-sm text-stone-500 mb-8">
        Your selections across authors, read in order. Each text page in a published Reading shows
        &ldquo;A Stromata Reading · 2 of 4&rdquo; and links to the next text.
      </p>

      {error ? (
        <p className="text-sm text-red-600 mb-8">
          Couldn&rsquo;t load Readings: {error.message}. Has migration 048 been applied?
        </p>
      ) : (
        <div className="border border-stone-200 rounded divide-y divide-stone-100 mb-10">
          {(readings ?? []).length === 0 && <p className="px-4 py-3 text-sm text-stone-400">No Readings yet.</p>}
          {(readings ?? []).map(r => {
            const count = (r.reading_texts as unknown as { count: number }[])?.[0]?.count ?? 0
            return (
              <div key={r.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <span className="text-stone-800 text-sm font-medium">{r.title}</span>
                  <span className="text-stone-400 text-xs ml-3">{count} texts</span>
                  <span className={`ml-3 text-xs ${r.published ? 'text-green-600' : 'text-stone-400'}`}>
                    {r.published ? '● Published' : '○ Draft'}
                  </span>
                  {!r.introduction && <span className="ml-3 text-xs text-amber-700">No introduction</span>}
                </div>
                <div className="flex items-center gap-3">
                  {r.published && (
                    <Link href={`/readings/${r.slug}`} className="text-xs text-stone-500 hover:text-stone-900">View</Link>
                  )}
                  <Link href={`/admin/readings/${r.id}`} className="text-xs text-stone-500 hover:text-stone-900">Edit</Link>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <h2 className="text-lg font-semibold text-stone-800 mb-4">New Reading</h2>
      <NewReadingForm />
    </main>
  )
}
