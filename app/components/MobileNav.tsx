'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'

const LINKS = [
  { href: '/authors', label: 'Authors' },
  { href: '/locations', label: 'Locations' },
  { href: '/texts', label: 'Library' },
  { href: '/about', label: 'About' },
]

export function MobileNav() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function handleKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [open])

  return (
    <div className="sm:hidden">
      <button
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
          }}
        >
          {LINKS.map(link => (
            <Link prefetch={false}
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="px-8 py-4 hover:opacity-70 transition-opacity"
              style={{ borderBottom: '1px solid var(--rule)' }}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  )
}
