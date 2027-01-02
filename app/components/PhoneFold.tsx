'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Shows the first few lines of its content on phones, with "Read more" for the
 * rest (Keith, 2 Jan 2027: five lines of an introduction). Folding is by lines,
 * not paragraphs, because most introductions are one or two long paragraphs.
 *
 * The clamp is CSS (`.phone-fold` in globals.css) and applies on phone screens
 * only, so the whole content is always in the page's HTML, in print and from
 * `md` up, or with JavaScript off. Content that fits, or would hide only a line
 * or so, is shown whole with no button.
 */
export function PhoneFold({
  lines,
  linkColor = 'var(--gold-ink)',
  label,
  children,
}: {
  lines: number
  /** Colour of the "Read more" control: a token suited to the ground. */
  linkColor?: string
  /** What is folded, for screen readers: "Introduction". */
  label: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [worthFolding, setWorthFolding] = useState(true)
  const box = useRef<HTMLDivElement>(null)

  // Re-measured on resize: turning the phone or changing the reader's type size
  // can make the content fit, or stop it fitting.
  useEffect(() => {
    const el = box.current
    if (!el || open) return
    const measure = () => {
      const line = parseFloat(getComputedStyle(el.querySelector('p') ?? el).lineHeight)
      // Lift the clamp to read the full height: a clamped box under-reports it when
      // a later paragraph is hidden whole, and the answer would flip on every
      // measure. Put back before the browser paints.
      const was = el.dataset.folded
      el.dataset.folded = 'false'
      const full = el.scrollHeight
      el.dataset.folded = was
      setWorthFolding(!(full < (lines + 1.5) * line))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [open, lines])

  const folded = worthFolding && !open

  return (
    <>
      <div
        ref={box}
        className="phone-fold outline-none"
        data-folded={folded}
        role="group"
        aria-label={label}
        tabIndex={-1}
        style={{ '--fold-lines': lines } as React.CSSProperties}
        // A link in the folded part can still take keyboard focus: show it.
        onFocus={e => {
          if (e.target !== e.currentTarget && e.target.matches(':focus-visible')) setOpen(true)
        }}
      >
        {children}
      </div>
      {folded && (
        <button
          type="button"
          onClick={() => {
            setOpen(true)
            // The button goes, so focus moves to what it opened.
            box.current?.focus({ preventScroll: true })
          }}
          className="phone-fold-more md:hidden print:hidden kicker"
          style={{ color: linkColor, background: 'none', border: 0, padding: 0, minHeight: '44px', cursor: 'pointer' }}
        >
          Read more<span className="sr-only">: {label}</span>
        </button>
      )}
    </>
  )
}
