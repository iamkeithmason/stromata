'use client'

import { useEffect, useRef } from 'react'
import { OVERSHOOT, drawTimes, mergeLines, seeded, strokePath, type Box } from '@/lib/reader/quote-ink'

/**
 * Draws the gold underline on a text's approved passages as a pen would: one
 * line at a time as the passage scrolls into view, a little stronger while the
 * ink is wet, and from a fresh seed so no two visits look the same.
 *
 * The marks and their plain gold band are already in the cached page
 * (lib/markdown/rehype-quote-marks.ts). This only swaps the band for a stroke
 * painted behind the words, so without script the band stays. Nothing is added
 * inside the text. Under reduced motion the strokes are there from the start.
 */
type Quote = { marks: HTMLElement[]; seed: number; state: 'waiting' | 'drawing' | 'drawn'; strokes: SVGSVGElement[] }

const SVG = 'http://www.w3.org/2000/svg'

export default function QuoteInk({ bodyId }: { bodyId: string }) {
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    const body = document.getElementById(bodyId)
    if (!layer || !body || typeof IntersectionObserver === 'undefined' || typeof ResizeObserver === 'undefined') return

    const byNumber = new Map<string, Quote>()
    body.querySelectorAll<HTMLElement>('mark.quote-mark').forEach(mark => {
      const n = mark.dataset.quote ?? ''
      const quote = byNumber.get(n)
      if (quote) quote.marks.push(mark)
      else byNumber.set(n, { marks: [mark], seed: Math.floor(Math.random() * 2 ** 32), state: 'waiting', strokes: [] })
    })
    if (!byNumber.size) return
    const quotes = Array.from(byNumber.values())

    /** The stroke elements for one quote, where its words are now. Reads layout; writes nothing. */
    const build = (quote: Quote, origin: DOMRect): SVGSVGElement[] => {
      const boxes: Box[] = quote.marks.flatMap(m => Array.from(m.getClientRects()))
      const lines = mergeLines(boxes)
      const times = drawTimes(lines.map(l => l.width))
      return lines.map((line, i) => {
        // The lower two fifths of the letters, where the plain band sits.
        const height = line.height * 0.46
        const width = line.width + OVERSHOOT * 2
        const svg = document.createElementNS(SVG, 'svg')
        svg.setAttribute('class', 'quote-ink-stroke')
        svg.setAttribute('width', String(width))
        svg.setAttribute('height', String(height))
        svg.style.left = `${line.left - origin.left - OVERSHOOT}px`
        svg.style.top = `${line.top - origin.top + line.height * 0.56}px`
        svg.style.setProperty('--ink-delay', `${times[i].delay}ms`)
        svg.style.setProperty('--ink-time', `${times[i].duration}ms`)
        const path = document.createElementNS(SVG, 'path')
        path.setAttribute('d', strokePath(width, height, seeded(quote.seed + i)))
        svg.appendChild(path)
        return svg
      })
    }

    const draw = () => {
      const origin = layer.getBoundingClientRect()
      const built = quotes.map(q => build(q, origin))
      quotes.forEach((q, i) => {
        q.strokes = built[i]
        // A reflow mid-stroke finishes the stroke rather than starting it again.
        if (q.state === 'drawing') q.state = 'drawn'
        q.strokes.forEach(s => { s.dataset.ink = q.state })
      })
      layer.replaceChildren(...built.flat())
    }
    // Decoration must never take the text down with it: if drawing fails, the plain band comes back.
    const layout = () => {
      try {
        draw()
        body.dataset.quoteInk = 'on'
      } catch {
        delete body.dataset.quoteInk
        layer.replaceChildren()
      }
    }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // A passage already on screen, or above it, was there when the reader arrived: it is not drawn again.
    quotes.forEach(q => {
      if (still || q.marks[0].getBoundingClientRect().top < window.innerHeight) q.state = 'drawn'
    })
    layout()

    const seen = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const quote = quotes.find(q => q.marks.includes(entry.target as HTMLElement))
        if (!quote || quote.state !== 'waiting') continue
        quote.marks.forEach(m => seen.unobserve(m))
        // Coming back up the page, a passage whose opening is still off the top is simply there.
        quote.state = quote.marks[0].getBoundingClientRect().top < 0 ? 'drawn' : 'drawing'
        quote.strokes.forEach(s => { s.dataset.ink = quote.state })
      }
    }, { rootMargin: '0px 0px -20% 0px' })
    quotes.forEach(q => { if (q.state === 'waiting') q.marks.forEach(m => seen.observe(m)) })

    // Text size, rotation and late fonts all move the lines. The first call reports the size just measured.
    let size = `${body.offsetWidth}x${body.offsetHeight}`
    const resized = new ResizeObserver(() => {
      const now = `${body.offsetWidth}x${body.offsetHeight}`
      if (now === size) return
      size = now
      layout()
    })
    resized.observe(body)
    let live = true
    document.fonts?.ready.then(() => { if (live) layout() })

    return () => {
      live = false
      seen.disconnect()
      resized.disconnect()
      delete body.dataset.quoteInk
      layer.replaceChildren()
    }
  }, [bodyId])

  return <div ref={layerRef} className="quote-ink" aria-hidden="true" />
}
