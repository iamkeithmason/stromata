import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import NewPrintEditionForm from './NewPrintEditionForm'

// Admin reads live rows on every visit; without this Next prerenders the list at build.
export const dynamic = 'force-dynamic'

/** Print editions (migration 050): Stromata paperbacks, linked from the texts they contain. */
export default async function AdminPrintEditionsPage() {
  const supabase = createServerClient()
  const { data: editions, error } = await supabase
    .from('print_editions')
    .select('id, slug, title, asin, published, cover_image_path, print_edition_items(count)')
    .order('title')

  return (
    <main>
      <div className="mb-8">
        <Link href="/admin" className="text-sm text-stone-500 hover:text-stone-700">← Back to dashboard</Link>
      </div>
      <h1 className="text-2xl font-serif text-stone-800 mb-2">Print editions</h1>
      <p className="text-sm text-stone-500 mb-8">
        Stromata paperbacks. Each text and collection an edition contains shows an &ldquo;Also in print&rdquo;
        block at its end, with links to Amazon UK and US.
      </p>

      {error ? (
        <p className="text-sm text-red-600 mb-8">
          Couldn&rsquo;t load print editions: {error.message}. Has migration 050 been applied?
        </p>
      ) : (
        <div className="border border-stone-200 rounded divide-y divide-stone-100 mb-10">
          {(editions ?? []).length === 0 && <p className="px-4 py-3 text-sm text-stone-400">No print editions yet.</p>}
          {(editions ?? []).map(e => {
            const count = (e.print_edition_items as unknown as { count: number }[])?.[0]?.count ?? 0
            return (
              <div key={e.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <span className="text-stone-800 text-sm font-medium">{e.title}</span>
                  <span className="text-stone-400 text-xs ml-3">{count} linked</span>
                  <span className={`ml-3 text-xs ${e.published ? 'text-green-600' : 'text-stone-400'}`}>
                    {e.published ? '● Shown' : '○ Hidden'}
                  </span>
                  {!e.cover_image_path && <span className="ml-3 text-xs text-amber-700">No cover image</span>}
                </div>
                <div className="flex items-center gap-3">
                  <a href={`https://www.amazon.co.uk/dp/${e.asin}`} target="_blank" rel="noopener noreferrer" className="text-xs text-stone-500 hover:text-stone-900">Amazon</a>
                  <Link href={`/admin/print-editions/${e.id}`} className="text-xs text-stone-500 hover:text-stone-900">Edit</Link>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <h2 className="text-lg font-semibold text-stone-800 mb-4">New print edition</h2>
      <NewPrintEditionForm />
    </main>
  )
}
