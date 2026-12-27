import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { groupDrafts } from '@/lib/admin/draft-groups'

// Read live on every visit; without this Next prerenders the list at build and
// production shows the drafts as they were at the last release.
export const dynamic = 'force-dynamic'

type DraftRow = {
  id: string
  title: string
  slug: string
  note_draft: string | null
  editorial_introduction: string | null
  created_at: string
  collection_order: number | null
  collection: { slug: string; title: string } | null
  author: { name: string; draft: boolean } | null
  genre: { name: string } | null
  text_themes: { theme: { name: string } | null }[]
}

export default async function AdminDraftsPage() {
  const supabase = createServerClient()

  const { data: drafts, error } = await supabase
    .from('texts')
    .select(
      'id, title, slug, note_draft, editorial_introduction, created_at, collection_order, collection:collections(slug, title), author:authors(name, draft), genre:genres(name), text_themes(theme:themes(name))'
    )
    .eq('published', false)

  const rows = (drafts ?? []) as unknown as DraftRow[]
  const groups = groupDrafts(rows)

  return (
    <main>
      <div className="mb-6">
        <Link href="/admin" className="text-xs text-stone-400 hover:text-stone-700">← Admin</Link>
      </div>

      <div className="space-y-8">
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-stone-800">
                Drafts {!error && <span className="text-stone-400 font-normal text-sm">({rows.length})</span>}
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                Unpublished texts awaiting review – most from the content pipeline. Grouped by collection, in reading order; review and publish from the text edit form.
              </p>
            </div>
            <Link href="/admin/texts/new" className="text-sm text-stone-600 hover:text-stone-900">
              + Add text
            </Link>
          </div>

          {error ? (
            <p className="text-sm text-amber-800">The drafts could not be loaded just now. Reload to try again.</p>
          ) : groups.length > 0 ? (
            <div className="space-y-8">
              {groups.map(group => (
                <section key={group.collection?.slug ?? 'standalone'}>
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <h3 className="text-sm font-semibold text-stone-800">
                      {group.collection?.title ?? 'Not in a collection'}{' '}
                      <span className="text-stone-500 font-normal">({group.drafts.length})</span>
                    </h3>
                    {group.collection && (
                      <Link
                        href={`/admin/review/${group.collection.slug}`}
                        prefetch={false}
                        className="shrink-0 py-3 -my-3 text-xs text-stone-600 hover:text-stone-900"
                      >
                        Review in queue →
                      </Link>
                    )}
                  </div>
                  <div className="border border-stone-200 rounded divide-y divide-stone-100">
                    {group.drafts.map(t => {
                      const themes = t.text_themes.map(tt => tt.theme?.name).filter(Boolean)
                      const hasNoteDraft = !!t.note_draft
                      const hasEditorialIntro = !!t.editorial_introduction
                      return (
                        <div key={t.id} className="px-4 py-3">
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-stone-800 text-sm font-medium">
                                  {group.collection && t.collection_order != null && (
                                    <span className="text-stone-500 font-normal tabular-nums">{t.collection_order}. </span>
                                  )}
                                  {t.title}
                                </span>
                                {t.author?.draft && (
                                  <span className="text-xs font-medium text-amber-700 bg-amber-100 border border-amber-200 rounded px-1.5 py-0.5">
                                    Author draft
                                  </span>
                                )}
                              </div>
                              <p className="text-stone-400 text-xs mt-1">
                                {t.author?.name ?? 'Unknown author'}
                                {t.genre?.name ? ` · ${t.genre.name}` : ''}
                                {themes.length > 0 ? ` · ${(themes as string[]).join(', ')}` : ''}
                              </p>
                              {hasNoteDraft && (
                                <p className="text-stone-500 text-xs mt-2 leading-relaxed line-clamp-2">
                                  {t.note_draft}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-col items-end gap-2 shrink-0">
                              <div className="flex items-center gap-1.5 text-xs">
                                <span className={hasNoteDraft ? 'text-green-600' : 'text-amber-500'}>
                                  {hasNoteDraft ? '● draft note' : '○ no draft note'}
                                </span>
                                <span className="text-stone-300">·</span>
                                <span className={hasEditorialIntro ? 'text-green-600' : 'text-amber-500'}>
                                  {hasEditorialIntro ? '● intro written' : '○ no intro'}
                                </span>
                              </div>
                              <Link href={`/admin/texts/${t.id}/edit`} className="text-xs text-stone-500 hover:text-stone-900">
                                Review →
                              </Link>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-400">No drafts – everything is published.</p>
          )}
        </section>
      </div>
    </main>
  )
}
