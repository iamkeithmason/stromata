'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { GENRES, THEME_CLUSTERS } from '@/lib/constants'
import MarkdownEditor from '@/app/components/MarkdownEditor'
import { MAX_THEMES, toggleThemeCapped } from '@/lib/admin/theme-cap'
import {
  RECORD_TABS, changedFields, recordPayload, saveLabel, tabForKey, tabsWithChanges,
  type RecordTab, type TextRecord,
} from '@/lib/admin/text-record'
import { buildProvenancePanel } from '@/lib/review/provenance-panel'
import ProvenancePanel from './ProvenancePanel'

export type AuthorOption = { id: string; name: string; death_year: number | null; draft: boolean }
type Collection = { id: string; title: string }

// 16px on phones, or iOS zooms in on focus.
const input = 'w-full min-h-11 px-3 py-2 border border-stone-400 rounded text-base sm:text-sm text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-500 bg-white'
const label = 'block text-sm font-medium text-stone-700 mb-1'
const hint = 'text-stone-600 font-normal'
const smallButton = 'min-h-11 sm:min-h-0 px-3 py-1 text-xs border border-stone-300 rounded text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors'

// Pull any http(s) URLs out of the free-text source/provenance/translation notes so
// they can be offered as clickable "open the original in a new tab" links.
function extractSourceLinks(...fields: string[]): string[] {
  const urlPattern = /https?:\/\/[^\s<>"')\]]+/g
  const seen = new Set<string>()
  for (const field of fields) {
    for (const match of field.matchAll(urlPattern)) {
      // Trim trailing punctuation that commonly rides along in prose (e.g. a full stop).
      const url = match[0].replace(/[.,;:]+$/, '')
      if (!seen.has(url)) seen.add(url)
    }
  }
  return [...seen]
}

function linkLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

const LEAVE_WARNING = 'This text has unsaved changes. Leave without saving?'

function urlForTab(tab: RecordTab): string {
  const url = new URL(window.location.href)
  url.searchParams.set('tab', tab)
  url.hash = ''
  return url.href
}

type Props = {
  id: string
  initialTab: RecordTab
  initial: TextRecord
  initialNoteDraft: string
  license: string | null
  authors: AuthorOption[]
  collections: Collection[]
  /** Server-rendered, so a save refreshes them. */
  relatedLinks: ReactNode
  history: ReactNode
}

export default function EditTextForm({
  id, initialTab, initial, initialNoteDraft, license, authors, collections, relatedLinks, history,
}: Props) {
  const router = useRouter()
  const [tab, setTab] = useState(initialTab)
  const [v, setValues] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const [justSaved, setJustSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [noteDraft, setNoteDraft] = useState(initialNoteDraft)
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [generatingSummary, setGeneratingSummary] = useState(false)
  const [generateSummaryError, setGenerateSummaryError] = useState('')

  const form = useRef<HTMLFormElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const scrollOf = useRef<Partial<Record<RecordTab, number>>>({})

  const set = useCallback(<K extends keyof TextRecord>(key: K, value: TextRecord[K]) => {
    setValues(prev => ({ ...prev, [key]: value }))
    setJustSaved(false)
  }, [])
  // Stable, so the memoised editors skip keystrokes made elsewhere.
  const setBody = useCallback((b: string) => set('body', b), [set])
  const setIntroduction = useCallback((i: string) => set('editorialIntroduction', i), [set])

  const changed = useMemo(() => changedFields(saved, v), [saved, v])
  const dirty = changed.length > 0
  const dirtyTabs = tabsWithChanges(changed)

  const sourceLinks = useMemo(
    () => extractSourceLinks(v.sourceUrl, v.sourceAttribution, v.provenanceNotes, v.translationNotes),
    [v.sourceUrl, v.sourceAttribution, v.provenanceNotes, v.translationNotes]
  )
  const author = authors.find(a => a.id === v.authorId)
  const provenance = buildProvenancePanel({
    sourceUrl: v.sourceUrl,
    sourceAttribution: v.sourceAttribution,
    provenanceNotes: v.provenanceNotes,
    translationNotes: v.translationNotes,
    ocrQuality: v.ocrQuality,
    license,
    published: v.published,
    authorName: author?.name,
    authorDeathYear: author?.death_year,
    authorIsDraft: author?.draft,
  })

  // Keep whatever takes focus clear of the sticky tabs and save bar, which is taller while it shows an error.
  useEffect(() => {
    const root = document.documentElement.style
    root.scrollPaddingTop = '4rem'
    root.scrollPaddingBottom = error ? '10rem' : '6rem'
    return () => {
      root.scrollPaddingTop = ''
      root.scrollPaddingBottom = ''
    }
  }, [error])

  // Closing the page, following a link out of it, or going Back would drop unsaved work in every tab at once.
  useEffect(() => {
    if (!dirty) return
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href], [data-leaves-page]')
      if (!a || a.getAttribute('target') === '_blank' || a.getAttribute('href')?.startsWith('#') || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (!window.confirm(LEAVE_WARNING)) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', onUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  // Back needs its own guard: the router has torn this page down before a listener here could object. So the first
  // edit adds a second history entry for this same page. Back lands on the first one, still here, and we ask.
  const spareEntry = useRef(false)
  const dirtyNow = useRef(dirty)
  const tabNow = useRef(tab)
  useEffect(() => { tabNow.current = tab }, [tab])
  useEffect(() => {
    dirtyNow.current = dirty
    if (!dirty || spareEntry.current) return
    window.history.pushState(window.history.state, '', window.location.href)
    spareEntry.current = true
  }, [dirty])
  useEffect(() => {
    const path = window.location.pathname
    const onBack = () => {
      // A # link (the skip link, a footnote in the preview) fires this too, and has gone nowhere.
      if (!spareEntry.current || window.location.pathname !== path || window.location.hash) return
      if (!dirtyNow.current || window.confirm(LEAVE_WARNING)) {
        // Keep going until this page's own entries are behind us, without asking twice.
        dirtyNow.current = false
        window.history.back()
        return
      }
      // The first entry may name a tab opened long ago; the address should name the one on screen.
      window.history.pushState(window.history.state, '', urlForTab(tabNow.current))
    }
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [])

  /** Each tab keeps its own place, so a look at Source does not lose the line you were reading. */
  function openTab(next: RecordTab) {
    if (next === tab) return
    scrollOf.current[tab] = window.scrollY
    setTab(next)
    window.history.replaceState(null, '', urlForTab(next))
    requestAnimationFrame(() => {
      const start = (top.current?.getBoundingClientRect().top ?? 0) + window.scrollY
      const kept = scrollOf.current[next] ?? 0
      // With the tabs stuck to the top, keep them there; otherwise leave the page where it is unless there is a place to restore.
      if (window.scrollY > start) window.scrollTo(0, Math.max(kept, start))
      else if (kept) window.scrollTo(0, kept)
    })
  }

  /** POST to one of the drafting routes; any failure comes back as a message, never a stuck button. */
  async function generate(route: string): Promise<{ json?: Record<string, string>; problem?: string }> {
    try {
      const res = await fetch(`/api/admin/texts/${id}/${route}`, { method: 'POST' })
      const json = await res.json()
      return res.ok ? { json } : { problem: json.error || 'Generation failed.' }
    } catch {
      return { problem: 'Generation failed. Check the connection and try again.' }
    }
  }

  async function handleGenerateSummary() {
    setGeneratingSummary(true)
    setGenerateSummaryError('')
    const { json, problem } = await generate('generate-summary')
    if (json) {
      set('summary', json.summary)
      // The route stores it too, so it is not unsaved work.
      setSaved(prev => ({ ...prev, summary: json.summary }))
    }
    setGenerateSummaryError(problem ?? '')
    setGeneratingSummary(false)
  }

  async function handleGenerateDraft() {
    setGenerating(true)
    setGenerateError('')
    const { json, problem } = await generate('generate-note-draft')
    if (json) setNoteDraft(json.note_draft)
    setGenerateError(problem ?? '')
    setGenerating(false)
  }

  /**
   * The browser cannot point at a field inside a closed tab: it refuses the
   * submit and shows nothing. So the form is noValidate, and this opens the tab
   * that holds the first bad field before asking the browser to explain it.
   */
  function showFirstProblem(): boolean {
    const bad = form.current?.querySelector<HTMLInputElement>('input:invalid, select:invalid, textarea:invalid')
    if (!bad) {
      // In Preview the body has no field for the browser to check.
      if (v.body.trim()) return false
      openTab('content')
      setError('The text body is empty.')
      return true
    }
    const holder = bad.closest<HTMLElement>('[data-tab]')?.dataset.tab as RecordTab | undefined
    if (holder) openTab(holder)
    setTimeout(() => bad.reportValidity(), 50)
    return true
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading || !dirty) return
    setError('')
    if (showFirstProblem()) return
    setLoading(true)
    const sent = v
    try {
      const res = await fetch(`/api/admin/texts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recordPayload(sent)),
      })
      if (res.ok) {
        // What was sent, not what is on screen: typing during the save stays unsaved.
        setSaved(sent)
        setJustSaved(true)
        router.refresh()
      } else {
        const json = await res.json().catch(() => ({}))
        setError(json.error || 'Something went wrong.')
      }
    } catch {
      setError('The save did not reach the server. Your changes are still here; try again.')
    }
    setLoading(false)
  }

  const panel = (name: RecordTab) => ({
    role: 'tabpanel' as const,
    id: `panel-${name}`,
    'data-tab': name,
    'aria-labelledby': `tab-${name}`,
    hidden: tab !== name,
    className: 'space-y-6 pt-5 pb-8',
  })

  return (
    <form ref={form} onSubmit={handleSubmit} noValidate>
      <div ref={top} />
      <div
        role="tablist"
        aria-label="Text record"
        className="sticky top-0 z-10 -mx-4 px-2 sm:mx-0 sm:px-0 flex flex-wrap justify-between sm:justify-start sm:gap-2 bg-stone-50 border-b border-stone-300"
      >
        {RECORD_TABS.map(t => {
          const on = t.id === tab
          const flagged = t.id === 'source' && provenance.status !== 'ok'
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => openTab(t.id)}
              onKeyDown={e => {
                const next = tabForKey(tab, e.key)
                if (!next) return
                e.preventDefault()
                openTab(next)
                document.getElementById(`tab-${next}`)?.focus({ preventScroll: true })
              }}
              className={`min-h-11 -mb-px px-1.5 sm:px-3 text-sm border-b-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stone-800 ${
                on ? 'border-stone-800 text-stone-900 font-medium' : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              {t.label}
              {flagged && <span className="ml-0.5 font-semibold text-red-700"><span aria-hidden>!</span><span className="sr-only"> (needs attention)</span></span>}
              {dirtyTabs.has(t.id) && <span className="ml-0.5 text-amber-700"><span aria-hidden>•</span><span className="sr-only"> (unsaved changes)</span></span>}
            </button>
          )
        })}
      </div>

      <div {...panel('content')}>
        <div>
          <div className="flex items-baseline justify-between gap-3 mb-1">
            <label htmlFor="summary" className="text-sm font-medium text-stone-700">
              Summary <span className={hint}>(meta description, 150–160 characters ideal)</span>
            </label>
            <span className={`text-xs tabular-nums ${v.summary.length > 160 ? 'text-red-700' : 'text-stone-600'}`}>
              {v.summary.length}/160
            </span>
          </div>
          <textarea
            id="summary"
            value={v.summary}
            onChange={e => set('summary', e.target.value)}
            rows={3}
            className={input}
            placeholder="A short descriptive summary used as the meta description and in search results…"
          />
          <div className="mt-1.5 flex items-center gap-2">
            <button type="button" onClick={handleGenerateSummary} disabled={generatingSummary} className={smallButton}>
              {generatingSummary ? 'Generating…' : 'Generate summary'}
            </button>
            {generateSummaryError && <span className="text-xs text-red-700">{generateSummaryError}</span>}
          </div>
        </div>

        <div>
          <p className={label}>
            Draft note <span className="font-normal">(AI-generated)</span>
          </p>
          {noteDraft ? (
            <>
              <div className="w-full px-3 py-2 border border-stone-200 rounded bg-stone-50 text-stone-700 text-sm leading-relaxed whitespace-pre-wrap">
                {noteDraft}
              </div>
              <button
                type="button"
                onClick={() => set('editorialIntroduction', noteDraft)}
                className={`mt-2 ${smallButton}`}
              >
                Use this draft
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleGenerateDraft}
                disabled={generating}
                className={smallButton}
              >
                {generating ? 'Generating…' : 'Generate draft'}
              </button>
              {generateError && (
                <p className="mt-1 text-xs text-red-600">{generateError}</p>
              )}
            </>
          )}
        </div>

        <div>
          <label htmlFor="editorial_introduction" className={label}>
            Editorial introduction <span className={hint}>(optional, your editorial voice, shown above the text)</span>
          </label>
          <MarkdownEditor
            id="editorial_introduction"
            name="editorial_introduction"
            value={v.editorialIntroduction}
            onChange={setIntroduction}
            rows={6}
          />
        </div>

        <div>
          <label htmlFor="body" className={label}>Text body <span className="text-red-700">*</span></label>
          <MarkdownEditor id="body" name="body" required value={v.body} onChange={setBody} rows={24} notes />
        </div>
      </div>

      <div {...panel('metadata')}>
        <div>
          <label htmlFor="title" className={label}>Title <span className="text-red-700">*</span></label>
          <input id="title" type="text" required value={v.title} onChange={e => set('title', e.target.value)} className={input} />
        </div>

        <div>
          <label htmlFor="slug" className={label}>
            Slug <span className="text-red-700">*</span> <span className={hint}>(changing this will break existing links)</span>
          </label>
          <input id="slug" type="text" required value={v.slug} onChange={e => set('slug', e.target.value)} className={input} />
        </div>

        <div>
          <label htmlFor="author" className={label}>Author <span className="text-red-700">*</span></label>
          <select id="author" required value={v.authorId} onChange={e => set('authorId', e.target.value)} className={input}>
            <option value="">Select author…</option>
            {authors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="genre" className={label}>Genre <span className="text-red-700">*</span></label>
          <select id="genre" required value={v.genreSlug} onChange={e => set('genreSlug', e.target.value)} className={input}>
            <option value="">Select genre…</option>
            {GENRES.map(g => <option key={g.slug} value={g.slug}>{g.name}</option>)}
          </select>
        </div>

        <fieldset>
        <legend className={label}>Themes <span className={hint}>({v.themeSlugs.length}/{MAX_THEMES})</span></legend>
        <div className="space-y-4 mt-2">
          {THEME_CLUSTERS.map(cluster => (
            <div key={cluster.cluster}>
              <p className="text-xs font-semibold text-stone-600 uppercase tracking-wide mb-2">
                {cluster.cluster}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-0 sm:gap-y-2">
                {cluster.themes.map(theme => (
                  <label key={theme.slug} className="flex items-center min-h-11 sm:min-h-0 gap-1.5 text-sm text-stone-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={v.themeSlugs.includes(theme.slug)}
                      disabled={!v.themeSlugs.includes(theme.slug) && v.themeSlugs.length >= MAX_THEMES}
                      onChange={() => set('themeSlugs', toggleThemeCapped(v.themeSlugs, theme.slug))}
                      className="rounded border-stone-300"
                    />
                    {theme.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        </fieldset>

        {/* Featured slot */}
        <div className="border border-stone-200 rounded p-4 space-y-4">
          <label className="min-h-11 flex items-center gap-2 text-sm font-medium text-stone-700">
            <input type="checkbox" checked={v.featured} onChange={e => set('featured', e.target.checked)} className="rounded border-stone-300" />
            Feature this text on the homepage
          </label>
          <p className="text-xs text-stone-600 -mt-2">
            One text is shown at a time: the most recently featured wins. Feast days take priority over editorial picks.
          </p>
          <div>
            <label className={label} htmlFor="featured_from">Featured from</label>
            <input id="featured_from" type="date" value={v.featuredFrom} onChange={e => set('featuredFrom', e.target.value)} className={input} />
          </div>
          <div>
            <label className={label} htmlFor="featured_note">Curator&rsquo;s note</label>
            <p className="text-xs text-stone-600 mb-1">Why is this text worth reading now? Shown on the homepage below the title.</p>
            <textarea
              id="featured_note"
              rows={4}
              value={v.featuredNote}
              onChange={e => set('featuredNote', e.target.value)}
              className={input}
              placeholder="Here is why I chose this text this week…"
            />
          </div>
        </div>
      </div>

      <div {...panel('source')}>
        <ProvenancePanel model={provenance} />

      {sourceLinks.length > 0 && (
        <div className="border border-stone-200 rounded p-3 bg-stone-50">
          <p className="text-xs font-semibold text-stone-600 uppercase tracking-wide mb-2">
            Source document
          </p>
          <ul className="space-y-1">
            {sourceLinks.map(url => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={url}
                  className="min-h-11 inline-flex items-center text-sm text-stone-700 underline decoration-stone-300 hover:decoration-stone-600 break-all"
                >
                  {linkLabel(url)} ↗
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-stone-600 mt-2">
            Opens in a new tab, so you can compare against the original while you review. From the fields below.
          </p>
        </div>
      )}

        <div>
          <label htmlFor="source_url" className={label}>
            Source URL <span className={hint}>(link to the original)</span>
          </label>
          <input id="source_url" type="url" value={v.sourceUrl} onChange={e => set('sourceUrl', e.target.value)} className={input} placeholder="https://…" />
        </div>

        <div>
          <label htmlFor="source_attribution" className={label}>Source attribution</label>
          <input id="source_attribution" type="text" value={v.sourceAttribution} onChange={e => set('sourceAttribution', e.target.value)} className={input} />
        </div>

        <div>
          <label htmlFor="provenance_notes" className={label}>Provenance notes</label>
          <textarea id="provenance_notes" rows={4} value={v.provenanceNotes} onChange={e => set('provenanceNotes', e.target.value)} className={input} />
        </div>

        <div>
          <label htmlFor="translation_notes" className={label}>Translation notes</label>
          <textarea
            id="translation_notes"
            rows={4}
            value={v.translationNotes}
            onChange={e => set('translationNotes', e.target.value)}
            className={input}
            placeholder="Note if the translation is not independently public domain…"
          />
        </div>

        <div>
          <label htmlFor="ocr_quality" className={label}>OCR quality</label>
          <select id="ocr_quality" value={v.ocrQuality} onChange={e => set('ocrQuality', e.target.value)} className={input}>
            <option value="">– not assessed –</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      <div {...panel('related')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="collection" className={label}>Collection <span className={hint}>(optional)</span></label>
            <select id="collection" value={v.collectionId} onChange={e => set('collectionId', e.target.value)} className={input}>
              <option value="">– not part of a collection –</option>
              {collections.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
          {v.collectionId && (
            <div>
              <label htmlFor="collection_order" className={label}>Position in collection</label>
              <input
                id="collection_order"
                type="number"
                min={1}
                value={v.collectionOrder}
                onChange={e => set('collectionOrder', e.target.value)}
                className={input}
                placeholder="e.g. 1"
              />
              <p className="text-xs text-stone-600 mt-1">Controls the reading order.</p>
            </div>
          )}
        </div>

        {/* Read next: the editorial override for the end-of-text module (migration 033) */}
        <div className="border border-stone-200 rounded p-4 space-y-4">
          <p className="text-sm font-medium text-stone-700">Read next</p>
          <p className="text-xs text-stone-600 -mt-2">
            The text a reader should go to after finishing this one. It leads the end-of-text module,
            with its cover; the automatic picks fill the rest. Leave blank for automatic picks only.
          </p>
          <div>
            <label className={label} htmlFor="read_next_slug">Text to read next (slug)</label>
            <input
              id="read_next_slug"
              type="text"
              value={v.readNextSlug}
              onChange={e => set('readNextSlug', e.target.value)}
              className={input}
              placeholder="the-didache"
            />
          </div>
          <div>
            <label className={label} htmlFor="read_next_note">Why, in one sentence</label>
            <p className="text-xs text-stone-600 mb-1">Shown under the pick. Up to 280 characters.</p>
            <textarea
              id="read_next_note"
              rows={2}
              maxLength={280}
              value={v.readNextNote}
              onChange={e => set('readNextNote', e.target.value)}
              className={input}
              placeholder="The same worship Pliny heard about, described from the inside."
            />
          </div>
        </div>

        {relatedLinks}
      </div>

      {/* Focusable because it may hold no link to tab to. */}
      <div {...panel('history')} tabIndex={0}>{history}</div>

      {/* One save for the whole record, in reach from every tab. */}
      <div className="sticky bottom-0 z-10 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-stone-50 border-t border-stone-300">
        {error && (
          <p role="alert" className="mb-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>
        )}
        <div className="flex items-center gap-3">
          <label className="min-h-11 flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={v.published} onChange={e => set('published', e.target.checked)} className="rounded border-stone-300" />
            Published
          </label>
          <span role="status" className="ml-auto text-right text-xs text-stone-600">
            {loading ? '' : dirty ? 'Unsaved changes' : justSaved ? 'Saved' : ''}
          </span>
          <button
            type="submit"
            // Not disabled: that would drop keyboard focus the moment a save lands.
            aria-disabled={loading || !dirty}
            className="min-h-11 px-5 text-sm bg-stone-800 text-white rounded hover:bg-stone-700 aria-disabled:opacity-50 aria-disabled:cursor-default transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-800"
          >
            {loading ? 'Saving…' : saveLabel(saved.published, v.published)}
          </button>
        </div>
      </div>
    </form>
  )
}
