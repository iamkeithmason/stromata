'use client'
import { useState } from 'react'

/**
 * Shows or hides the original-language paragraphs in an AI translation. They are in the cached page
 * already (lib/markdown/facing-original.ts) and hidden by CSS, so nothing is fetched.
 */
export function ShowOriginalToggle({ language, bodyId, className }: { language: string; bodyId: string; className?: string }) {
  const [on, setOn] = useState(false)
  return (
    <button
      type="button"
      aria-pressed={on}
      className={className}
      onClick={() => {
        document.getElementById(bodyId)?.toggleAttribute('data-show-original', !on)
        setOn(!on)
      }}
    >
      {/* One label with aria-pressed: a label that also changed would say the state twice. */}
      Show the {language}{on && <span aria-hidden>&nbsp;✓</span>}
    </button>
  )
}
