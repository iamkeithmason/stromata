'use client'
import { useEffect, useState } from 'react'

import { BACK_KEY, backLinkFor, type BackLink } from '@/lib/scripture/back-link'

/**
 * "Back to <text>": read from sessionStorage, which the scripture tooltip sets
 * when a reader follows it, so the cached chapter page stays the same for
 * everyone (no searchParams, no cookies). It shows only on the page the tooltip
 * sent them to, never on a later visit to another chapter.
 *
 * Also brings the verse the reader came for into view: a verse URL without a
 * #vN fragment (the /scripture index, /today, search) would otherwise open at
 * the top of the chapter, and the back link mounting late pushes a fragment
 * target down the page.
 */
export default function BackToText() {
  const [back, setBack] = useState<BackLink | null>(null)
  useEffect(() => {
    try {
      setBack(backLinkFor(sessionStorage.getItem(BACK_KEY), location.pathname))
    } catch {
      // Storage blocked: no back link.
    }
  }, [])
  useEffect(() => {
    const target = document.querySelector('.chapter-verse.is-target') ?? (location.hash ? document.querySelector(location.hash.replace(/[^#\w-]/g, '')) : null)
    target?.scrollIntoView({ block: 'start' })
  }, [back])
  if (!back) return null
  return (
    <a href={back.href} className="chapter-back">
      ← Back to {back.title}
    </a>
  )
}
