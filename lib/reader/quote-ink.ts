/**
 * The hand-drawn gold stroke under a quotable passage: the geometry half of
 * app/components/QuoteInk.tsx, pure so it can be tested without a browser.
 *
 * Inspired by mymind's highlighter (Keith, 2 Jan 2027): every stroke comes from
 * a fresh random seed, so no two are alike, and it is drawn a line at a time.
 */
export type Box = { left: number; top: number; width: number; height: number }

/** How far the pen overshoots the words, and the room the stroke's wobble needs, in px. */
export const OVERSHOOT = 4

/** mulberry32: a small seeded generator, so a stroke keeps its shape when the page reflows. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * One box per printed line. A passage arrives in pieces (a word in italics, a
 * verse line, a wrap), and pieces that sit on the same line take one stroke.
 */
export function mergeLines(boxes: Box[]): Box[] {
  const lines: Box[] = []
  for (const b of boxes) {
    if (b.width < 1 || b.height < 1) continue
    const last = lines[lines.length - 1]
    const mid = b.top + b.height / 2
    if (last && mid > last.top && mid < last.top + last.height) {
      const left = Math.min(last.left, b.left)
      const top = Math.min(last.top, b.top)
      last.width = Math.max(last.left + last.width, b.left + b.width) - left
      last.height = Math.max(last.top + last.height, b.top + b.height) - top
      last.left = left
      last.top = top
    } else {
      // Copied field by field: a browser's DOMRect keeps these on its prototype, so a spread is empty.
      lines.push({ left: b.left, top: b.top, width: b.width, height: b.height })
    }
  }
  return lines
}

/**
 * A closed path for one stroke, `width` by `height`: long, slightly bowed edges
 * with a gentle wobble, and slanted, softened ends like a chisel nib's.
 */
export function strokePath(width: number, height: number, rand: () => number): string {
  const jitter = (n: number) => (rand() - 0.5) * 2 * n
  const wobble = height * 0.1
  const slant = Math.min(height * 0.35, width / 6)
  const tilt = jitter(height * 0.07)
  const steps = Math.max(2, Math.round(width / 70))
  const edge = (base: number, from: number, to: number): [number, number][] =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      return [from + (to - from) * t, base + tilt * (t - 0.5) * 2 + jitter(wobble)]
    })
  const f = (n: number) => n.toFixed(1)
  // Smooth each edge through the midpoints of its points.
  const through = (pts: [number, number][]) => pts.slice(1).map(([x, y], i) => {
    const [px, py] = pts[i]
    return i === pts.length - 2 ? `Q${f(px)} ${f(py)} ${f(x)} ${f(y)}` : `Q${f(px)} ${f(py)} ${f((px + x) / 2)} ${f((py + y) / 2)}`
  }).join('')
  const top = edge(height * 0.2, slant + jitter(1), width - Math.abs(jitter(2)))
  const bottom = edge(height * 0.8, width - slant - jitter(1), Math.abs(jitter(2)))
  const end = `Q${f(width)} ${f(height * 0.55)} ${f(bottom[0][0])} ${f(bottom[0][1])}`
  const start = `Q${f(0)} ${f(height * 0.45)} ${f(top[0][0])} ${f(top[0][1])}`
  return `M${f(top[0][0])} ${f(top[0][1])}${through(top)}${end}${through(bottom)}${start}Z`
}

/** When each line starts and how long it takes, in ms: steady pen speed, and never a long wait. */
export function drawTimes(widths: number[]): { delay: number; duration: number }[] {
  const total = widths.reduce((a, b) => a + b, 0)
  if (!total) return widths.map(() => ({ delay: 0, duration: 0 }))
  const all = Math.min(1600, Math.max(500, total * 1.3))
  let at = 0
  return widths.map(w => {
    const duration = Math.round((all * w) / total)
    const t = { delay: Math.round(at), duration }
    at += duration
    return t
  })
}
