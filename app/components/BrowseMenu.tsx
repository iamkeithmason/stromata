'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BROWSE } from '@/lib/browse/destinations'

/**
 * Browse, in the desktop header: a button that opens a short panel of links.
 * A disclosure, not an ARIA menu: the links stay ordinary links, in tab order.
 * Closes on Escape (focus returns to the button), a click outside, or focus
 * moving on. Phones get the same list inside MobileNav.
 */
export function BrowseMenu() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div
      ref={root}
      className="relative"
      onBlur={e => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false) }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="browse-panel"
        onClick={() => setOpen(o => !o)}
        className="tap-area inline-block hover:opacity-70 transition-opacity"
      >
        Browse <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {/* Always in the HTML, so crawlers and the button's aria-controls find the links. */}
      <ul
        id="browse-panel"
        hidden={!open}
        className="absolute right-0 py-2"
          style={{
            top: 'calc(50% + 2rem)', width: '19rem', zIndex: 51,
            background: 'var(--vellum)', border: '1px solid var(--gold-rule)', boxShadow: 'var(--shadow-panel)',
          }}
        >
          {BROWSE.map(d => (
            <li key={d.key}>
              <Link
                prefetch={false}
                href={d.href}
                onClick={() => setOpen(false)}
                className="block px-5 py-2.5 hover:opacity-70 transition-opacity"
                data-umami-event="browse-open"
                data-umami-event-from="site-menu"
                data-umami-event-index={d.key}
              >
                <span className="block font-serif" style={{ color: 'var(--ink)', fontSize: 'var(--text-base)' }}>{d.label}</span>
                <span className="block font-serif italic" style={{ color: 'var(--ink-mute)', fontSize: 'var(--text-label)' }}>{d.note}</span>
              </Link>
            </li>
          ))}
      </ul>
    </div>
  )
}
