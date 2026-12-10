'use client'
import { useState, useId, useCallback, useEffect, useLayoutEffect, useRef } from 'react'

// How long the popover waits after the pointer leaves before it closes, so a
// reader can travel from the reference into the popover (and its link) without
// it vanishing on the way.
const CLOSE_DELAY_MS = 180

/**
 * An inline scripture reference in the reader. Shows the KJV verse text in a
 * small popover on hover / keyboard focus (desktop) or tap (touch). The verse
 * text is resolved server-side and passed in as a prop: this component never
 * touches the KJV data or the parser.
 *
 * The popover holds a link ("Cited elsewhere"), so it has to stay open while
 * the reader reaches for it: leaving the reference closes it only after a short
 * delay, moving focus from the reference into the link keeps it open, and a
 * click inside the popover is left alone so the link can navigate.
 */
export default function ScriptureRef({
  reference,
  verse,
  children,
}: {
  reference: string
  verse: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const anchorRef = useRef<HTMLSpanElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Whether the popover was already open when this press began. A tap fires
  // focus (which opens it) before click, so the click must toggle from the
  // state before the tap, not after, or a tap would open and shut it at once.
  const wasOpen = useRef(false)

  const cancelClose = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current)
      closeTimer.current = null
    }
  }, [])
  const close = useCallback(() => {
    cancelClose()
    setOpen(false)
  }, [cancelClose])
  const show = useCallback(() => {
    cancelClose()
    setOpen(true)
  }, [cancelClose])
  const closeSoon = useCallback(() => {
    cancelClose()
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS)
  }, [cancelClose])

  useEffect(() => cancelClose, [cancelClose])

  // The popover hangs from the reference's left edge. A reference near the
  // right of a phone screen would push it off the side, so nudge it back in.
  const popoverRef = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = popoverRef.current
    if (!open || !el) return
    el.style.translate = ''
    const margin = 12
    const rect = el.getBoundingClientRect()
    const overflow = rect.right - (document.documentElement.clientWidth - margin)
    if (overflow > 0) el.style.translate = `${-Math.min(overflow, rect.left - margin)}px 0`
  }, [open])

  // On touch there is no mouseleave: close when the reader taps anywhere else.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) close()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, close])

  return (
    <span
      ref={anchorRef}
      className="scripture-anchor"
      tabIndex={0}
      role="button"
      aria-expanded={open}
      aria-describedby={open ? id : undefined}
      onPointerEnter={e => {
        if (e.pointerType === 'mouse') show()
      }}
      onPointerLeave={e => {
        if (e.pointerType === 'mouse') closeSoon()
      }}
      onPointerDown={() => {
        wasOpen.current = open
      }}
      onFocus={show}
      onBlur={e => {
        // Tabbing from the reference into its own link is not leaving it.
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
        close()
      }}
      onClick={e => {
        // A click inside the popover (on the link, or on the verse text) must
        // not toggle it shut, and must never cancel the link's navigation.
        if ((e.target as HTMLElement).closest('.scripture-popover')) return
        if (wasOpen.current) close()
        else show()
      }}
      onKeyDown={e => {
        if (e.target !== e.currentTarget) {
          if (e.key === 'Escape') {
            // Focus first (focusing opens it), then close.
            anchorRef.current?.focus()
            close()
          }
          return
        }
        if (e.key === 'Escape') {
          close()
          ;(e.currentTarget as HTMLElement).blur()
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          setOpen(o => !o)
        }
      }}
    >
      <span className="scripture-ref">{children}</span>
      {open && (
        <span ref={popoverRef} className="scripture-popover" role="tooltip" id={id}>
          <span className="scripture-popover-ref">{reference}</span>
          <span className="scripture-popover-text">{verse}</span>
          <a
            href={`/scripture/${encodeURIComponent(reference)}`}
            className="scripture-popover-link"
            data-umami-event="scripture-lookup"
            data-umami-event-from="text-reader"
          >
            Cited elsewhere →
          </a>
        </span>
      )}
    </span>
  )
}
