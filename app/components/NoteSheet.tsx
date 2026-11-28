'use client'
import { useEffect } from 'react'
import { trackWhenReady } from '@/lib/analytics/track-when-ready'

/** From this width the notes sit in the margin (globals.css, "Notes"). Keep the two in step. */
const MARGIN_NOTES = '(min-width: 1280px)'

/**
 * The behaviour the note markup (lib/markdown/rehype-notes.ts, MarkdownBody) can't carry in HTML
 * alone. Mounted once on a text page whose body has notes; renders nothing.
 *
 * - **Phone and tablet:** a marker opens its note as a popover sheet with no script at all
 *   (popovertarget; a tap outside closes it). This adds the swipe down to close.
 * - **From 1280px:** the note is already in the margin, so a click on its marker must not also
 *   open the sheet. The click is cancelled, which cancels the popover, and the note is briefly
 *   highlighted so the eye finds it.
 * - **`note-open`** fires once per note opened, with the text's slug, the note's kind
 *   (translator | editor) and the layout it opened in (sheet | margin). It is not navigation, so
 *   it carries no `from`. Events Register: The Stromata Growth Tracker.
 */
export function NoteSheet({ slug }: { slug: string }) {
  useEffect(() => {
    // A tap can come before the deferred tracker has loaded; trackWhenReady waits for it.
    const track = (kind: string, layout: 'sheet' | 'margin') => {
      trackWhenReady('note-open', { text: slug, kind, layout })
    }

    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest?.('button[data-note-ref]') as HTMLButtonElement | null
      if (!btn) return
      const kind = btn.dataset.noteKind ?? 'translator'
      if (!window.matchMedia(MARGIN_NOTES).matches) return // the popover opens; its toggle tracks it
      e.preventDefault()
      const note = document.getElementById(btn.dataset.noteRef ?? '')
      if (!note) return
      note.classList.remove('note-flash')
      void note.offsetWidth // restart the animation on a second click
      note.classList.add('note-flash')
      track(kind, 'margin')
    }

    const onToggle = (e: Event) => {
      const t = e.target as HTMLElement
      if (!t.classList?.contains('note') || (e as ToggleEvent).newState !== 'open') return
      track(t.dataset.noteKind ?? 'translator', 'sheet')
    }

    // Swipe down on an open sheet closes it, unless the reader is scrolling a long note.
    let startY: number | null = null
    let sheet: HTMLElement | null = null
    const onTouchStart = (e: TouchEvent) => {
      const t = (e.target as Element | null)?.closest?.('.note') as HTMLElement | null
      if (!t || !t.matches(':popover-open')) return
      sheet = t
      startY = t.scrollTop <= 0 ? e.touches[0].clientY : null
    }
    const onTouchEnd = (e: TouchEvent) => {
      if (sheet && startY !== null && e.changedTouches[0].clientY - startY > 60) sheet.hidePopover()
      sheet = null
      startY = null
    }

    document.addEventListener('click', onClick)
    document.addEventListener('toggle', onToggle, true) // toggle doesn't bubble
    document.addEventListener('touchstart', onTouchStart, { passive: true })
    document.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      document.removeEventListener('click', onClick)
      document.removeEventListener('toggle', onToggle, true)
      document.removeEventListener('touchstart', onTouchStart)
      document.removeEventListener('touchend', onTouchEnd)
    }
  }, [slug])
  return null
}
