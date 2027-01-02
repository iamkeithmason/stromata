'use client'
import { useEffect, useRef } from 'react'
import { KIT_EMAIL_FIELD, signupAction } from '@/lib/email/signup'
import type { Serial } from '@/lib/email/serial'
import { markSerialEnd, reachedEnd, serialEndSeen } from '@/lib/analytics/serial-end'
import { whenTrackerReady } from '@/lib/analytics/track-when-ready'

/**
 * The end of a serial's part: one field that asks for the next part, posted straight to that
 * serial's own Kit form (double opt-in). It stands where the story stops and replaces the
 * ordinary "New texts by email" form on that page. lib/email/serial.ts holds the words.
 *
 * Sends `serial-end` (text) once per session when the box comes on screen, and `email-signup`
 * with from=serial-part on the button. Kit holds the number of confirmed subscribers.
 */
export function SerialSignup({ serial }: { serial: Serial }) {
  const box = useRef<HTMLElement>(null)
  const action = signupAction(serial.formAction)
  const slug = serial.textSlug

  useEffect(() => {
    const el = box.current
    if (!el || serialEndSeen(sessionStorage, slug)) return
    let cancel = () => {}
    const observer = new IntersectionObserver(([entry]) => {
      if (!reachedEnd(entry.isIntersecting, window.scrollY)) return
      observer.disconnect()
      // Marked inside the callback, so a tracker that never loads uses nothing up.
      cancel = whenTrackerReady(tracker => {
        tracker.track('serial-end', { text: slug })
        markSerialEnd(sessionStorage, slug)
      })
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      cancel()
    }
  }, [slug])

  if (!action) return null
  return (
    <section ref={box} aria-labelledby="serial-signup-heading" className="mb-12 pt-6 border-t print:hidden" style={{ borderColor: 'var(--rule)' }}>
      <h2 id="serial-signup-heading" className="font-serif" style={{ fontSize: 'var(--text-prose)', color: 'var(--ink)', marginBottom: '0.5rem' }}>
        {serial.heading}
      </h2>
      <p className="font-serif" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>{serial.pitch}</p>
      <form action={action} method="post" target="_blank" className="mt-4 flex flex-col sm:flex-row gap-3">
        <label htmlFor="serial-signup-address" className="sr-only">Email address</label>
        <input
          id="serial-signup-address"
          type="email"
          name={KIT_EMAIL_FIELD}
          required
          autoComplete="email"
          placeholder="Your email address"
          className="font-serif min-w-0 sm:flex-1 px-4 border placeholder:[color:var(--ink-mute)]"
          style={{ minHeight: '44px', borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)', fontSize: '1rem' }}
        />
        <button
          type="submit"
          className="font-serif px-5 hover:opacity-80 transition-opacity"
          style={{ minHeight: '44px', background: 'var(--ink)', color: 'var(--paper)' }}
          data-umami-event="email-signup"
          data-umami-event-from="serial-part"
          data-umami-event-text={slug}
        >
          {serial.button}
        </button>
      </form>
      <p className="mt-3" style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-sm)' }}>
        You&rsquo;ll get one email to confirm. {serial.listNote}{' '}
        <a href="/about#email" className="underline underline-offset-2">How your address is used</a>.
      </p>
    </section>
  )
}
