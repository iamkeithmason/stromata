/**
 * The day's psalms and lessons as text, for the lessons reader
 * (/today/<date>/lessons). The references come from the 1871 table
 * (lessons.ts); the words from the Revised Version bundle
 * (lib/scripture/chapters.ts), which is public domain (Keith, 10 Dec 2026).
 * The Prayer Book sings Coverdale's psalter; the reader gives the psalms in
 * the RV too, and says so.
 *
 * Server-only: chapters.ts carries the whole RV.
 */

import { getPassage, type Chapter } from '@/lib/scripture/chapters'
import { readingsFor, type Slot } from './lessons'
import { displayRef } from './today'

export type Span = { book: string; fromCh: number; fromV: number | null; toCh: number; toV: number | null }

/** "Isa 49:1-12", "Ezek 2", "Mark 2:23-3:12", "Sir 38:1-end", "Isa 1; Isa 2:1-5" → spans. */
export function parseRef(ref: string): Span[] {
  const out: Span[] = []
  for (const part of ref.split('; ')) {
    const m = part.match(/^(\S+) (\d+)(?::(\d+))?(?:-(?:(\d+):)?(\d+|end))?$/)
    if (!m) throw new Error(`unreadable reference: ${part}`)
    const [, book, ch, v, toChS, toVS] = m
    const fromCh = Number(ch)
    const fromV = v ? Number(v) : null
    let toCh = fromCh, toV: number | null = null
    if (toVS != null) {
      if (toChS) { toCh = Number(toChS); toV = toVS === 'end' ? null : Number(toVS) }
      else if (fromV != null) toV = toVS === 'end' ? null : Number(toVS)
      else { toCh = Number(toVS) } // "Ezek 2-3": whole chapters
    } else if (fromV != null) toV = fromV
    out.push({ book, fromCh, fromV, toCh, toV })
  }
  return out
}

/** The psalter's day as spans: "119:33-72", "132-135", "2, 57, 111", "105". */
export function parsePsalms(s: string): Span[] {
  return s.split(/,\s*/).map((p) => {
    let m = p.match(/^(\d+):(\d+)-(\d+)$/)
    if (m) return { book: 'Ps', fromCh: +m[1], fromV: +m[2], toCh: +m[1], toV: +m[3] }
    m = p.match(/^(\d+)-(\d+)$/)
    if (m) return { book: 'Ps', fromCh: +m[1], fromV: null, toCh: +m[2], toV: null }
    m = p.match(/^(\d+)$/)
    if (m) return { book: 'Ps', fromCh: +m[1], fromV: null, toCh: +m[1], toV: null }
    throw new Error(`unreadable psalms: ${s}`)
  })
}

const textOf = (spans: Span[]): Chapter[] =>
  spans.flatMap((s) => getPassage(s.book, s.fromCh, s.fromV, s.toCh, s.toV))

export type LessonStep = {
  id: string               // 'mp-psalms', 'mp-1', 'mp-2', 'ep-psalms', 'ep-1', 'ep-2'
  office: 'Morning Prayer' | 'Evening Prayer'
  label: string            // 'The psalms', 'First lesson', 'Second lesson'
  ref: string              // as printed: 'Psalms 132–135', 'Isaiah 49:1–12'
  alternative: string | null
  passages: Chapter[]
}

const psalmsLabel = (s: string) => `${/[,-]/.test(s.replace(/^\d+:\d+-\d+$/, '')) ? 'Psalms' : 'Psalm'} ${s.replace(/-/g, '–')}`

/** The day's six readings in the order the offices say them. */
export function lessonSteps(date: Date): LessonStep[] {
  const r = readingsFor(date)
  const steps: LessonStep[] = []
  for (const [key, office, ps, slots] of [
    ['mp', 'Morning Prayer', r.psalms.morning, ['M1', 'M2']],
    ['ep', 'Evening Prayer', r.psalms.evening, ['E1', 'E2']],
  ] as const) {
    steps.push({ id: `${key}-psalms`, office, label: r.psalms.proper ? 'The proper psalms' : 'The psalms', ref: psalmsLabel(ps), alternative: null, passages: textOf(parsePsalms(ps)) })
    slots.forEach((slot: Slot, i) => {
      const l = r.lessons[slot]
      if (!l) return
      steps.push({
        id: `${key}-${i + 1}`, office, label: i === 0 ? 'First lesson' : 'Second lesson',
        ref: displayRef(l.ref), alternative: l.alternative ? displayRef(l.alternative) : null,
        passages: textOf(parseRef(l.ref)),
      })
    })
  }
  return steps
}
