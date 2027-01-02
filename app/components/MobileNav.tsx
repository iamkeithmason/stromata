'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BROWSE } from '@/lib/browse/destinations'

const BEFORE = [
  { href: '/authors', label: 'Authors' },
  { href: '/texts', label: 'Library' },
]
const AFTER = [{ href: '/about', label: 'About' }]
const ROW = 'flex items-center px-8 hover:opacity-70 transition-opacity'

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function handleKeydown(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [open])

  return (
    <div
      ref={root}
      className="sm:hidden"
      // Focus moving on closes the menu, so it never sits over the focused link.
      onBlur={e => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget as Node)) setOpen(false) }}
    >
      <button
        ref={button}
        type="button"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        onClick={() => setOpen(o => !o)}
        className="flex flex-col justify-center items-end gap-1.5 w-11 h-11 pr-2 -mr-2"
      >
        {/* The lines sit 7px apart (gap-1.5 + 1px), so the outer two move 7px to meet the
            middle before rotating; at 3.5px the strokes crossed off-centre and the X looked cropped. */}
        <span style={{ width: 20, height: 1, background: 'var(--ink-mute)', transition: 'transform var(--dur-state) var(--ease-state)', transform: open ? 'translateY(7px) rotate(45deg)' : 'none' }} />
        <span style={{ width: 20, height: 1, background: 'var(--ink-mute)', opacity: open ? 0 : 1, transition: 'opacity var(--dur-state) var(--ease-state)' }} />
        <span style={{ width: 20, height: 1, background: 'var(--ink-mute)', transition: 'transform var(--dur-state) var(--ease-state)', transform: open ? 'translateY(-7px) rotate(-45deg)' : 'none' }} />
      </button>

      {open && (
        <nav
          id="mobile-nav-menu"
          className="fixed left-0 right-0 flex flex-col text-sm font-serif"
          style={{
            top: '4rem',
            background: 'var(--paper)',
            borderBottom: '1px solid var(--rule)',
            color: 'var(--ink-soft)',
            zIndex: 50,
            // Taller than a small phone held sideways: scroll inside, not behind.
            maxHeight: 'calc(100dvh - 4rem)',
            overflowY: 'auto',
          }}
        >
          {BEFORE.map(l => <MenuLink key={l.href} {...l} close={() => setOpen(false)} />)}
          <div className="pt-4 pb-2" style={{ background: 'var(--vellum)', borderBottom: '1px solid var(--rule)' }}>
            <p id="browse-heading" className="kicker-gold px-8">Browse by</p>
            <ul aria-labelledby="browse-heading">
              {BROWSE.map(d => (
                <li key={d.key}>
                  <Link prefetch={false}
                    href={d.href}
                    onClick={() => setOpen(false)}
                    className={`${ROW} justify-between gap-4`}
                    style={{ minHeight: 48 }}
                    data-umami-event="browse-open"
                    data-umami-event-from="site-menu"
                    data-umami-event-index={d.key}
                  >
                    <span style={{ color: 'var(--ink)', fontSize: 'var(--text-base)' }}>{d.label}</span>
                    <span className="italic text-right" style={{ color: 'var(--ink-mute)' }}>{d.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          {AFTER.map(l => <MenuLink key={l.href} {...l} close={() => setOpen(false)} />)}
        </nav>
      )}
    </div>
  )
}

function MenuLink({ href, label, close }: { href: string; label: string; close: () => void }) {
  return (
    <Link prefetch={false}
      href={href}
      onClick={close}
      className={ROW}
      style={{ minHeight: 52, borderBottom: '1px solid var(--rule)', fontSize: 'var(--text-base)' }}
    >
      {label}
    </Link>
  )
}
