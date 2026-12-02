'use client'
import { useEffect, useState } from 'react'
import { interestTestOpen, type InterestFeature } from '@/lib/interest-test/window'

// The interest test: two "fake door" buttons for features that are not built yet.
// A click fires `feature-interest` (from · feature · text) and shows an honest note.
// Hidden outside 21 Dec 2026 – 17 Jan 2027, decided in the browser so the page stays
// statically cached; see lib/interest-test/window.ts for why.

const LABELS: Record<InterestFeature, string> = {
  save: 'Save this text',
  'reading-plan': 'Follow a reading plan',
}

const SESSION_KEY = 'stromata:feature-interest'

export function InterestTest({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<InterestFeature | null>(null)

  useEffect(() => setOpen(interestTestOpen()), [])
  if (!open) return null

  const onClick = (feature: InterestFeature) => {
    setChosen(feature)
    // One event per feature per session, so repeat taps don't inflate the count.
    let seen: string[] = []
    try {
      seen = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '[]')
    } catch {}
    if (seen.includes(feature)) return
    window.umami?.track('feature-interest', { from: 'text-page', feature, text: slug })
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify([...seen, feature]))
    } catch {}
  }

  return (
    <div className="print:hidden">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(LABELS) as InterestFeature[]).map(feature => (
          <button
            key={feature}
            type="button"
            onClick={() => onClick(feature)}
            aria-pressed={chosen === feature}
            className="font-serif hover:opacity-70 transition-opacity"
            style={{
              minHeight: '44px',
              padding: '0 0.9rem',
              fontSize: 'var(--text-label)',
              color: 'var(--on-dark-body)',
              background: 'none',
              border: '1px solid var(--on-dark-border)',
              borderRadius: '2px',
              cursor: 'pointer',
            }}
          >
            {LABELS[feature]}
          </button>
        ))}
      </div>
      {chosen && (
        <p
          role="status"
          className="font-serif italic mt-2"
          style={{ fontSize: 'var(--text-label)', color: 'var(--on-dark-soft)', maxWidth: '30rem' }}
        >
          Thanks for your interest. We&rsquo;re gauging interest in possible future features, and this one
          isn&rsquo;t built yet.
        </p>
      )}
    </div>
  )
}
