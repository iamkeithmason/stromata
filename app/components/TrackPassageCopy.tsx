'use client'
import { useEffect } from 'react'
import { copiedWordCount, PASSAGE_COPY_SESSION_CAP } from '@/lib/analytics/passage-copy'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'

// Fires `passage-copy` (from · text · words · section) when a reader copies part of the
// text body. Records the length and the section, never the copied words. `section` is the
// id of the nearest heading or editorial section start above the selection, or "" when the
// copy sits before the first one. Mounted on /texts/[slug] only.

const SESSION_KEY = 'stromata:passage-copy-count'
const SECTION_MARKERS = 'h1[id], h2[id], h3[id], [data-section][id]'

function sectionFor(body: Element, node: Node): string {
  let section = ''
  for (const el of Array.from(body.querySelectorAll(SECTION_MARKERS))) {
    // Keep the last marker that starts before (or contains) the selection's start.
    const pos = el.compareDocumentPosition(node)
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING || pos & Node.DOCUMENT_POSITION_CONTAINED_BY) section = el.id
    else break
  }
  return section
}

export function TrackPassageCopy({ slug, bodySelector }: { slug: string; bodySelector: string }) {
  useEffect(() => {
    const body = document.querySelector(bodySelector)
    if (!body) return
    const onCopy = () => {
      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0) return
      const range = sel.getRangeAt(0)
      if (!body.contains(range.commonAncestorContainer)) return
      const words = copiedWordCount(sel.toString())
      if (words === 0) return
      let n = 0
      try {
        n = Number(sessionStorage.getItem(SESSION_KEY) || 0)
      } catch {}
      if (n >= PASSAGE_COPY_SESSION_CAP) return
      const data = {
        from: 'text-reader',
        text: slug,
        words,
        section: sectionFor(body, range.startContainer),
      }
      // A copy is a click-time action, so the tracker is almost always up; going through
      // whenTrackerReady keeps the session count honest if it is not.
      whenTrackerReady((tracker) => {
        tracker.track('passage-copy', data)
        try {
          sessionStorage.setItem(SESSION_KEY, String(n + 1))
        } catch {}
      })
    }
    document.addEventListener('copy', onCopy)
    return () => document.removeEventListener('copy', onCopy)
  }, [slug, bodySelector])
  return null
}
