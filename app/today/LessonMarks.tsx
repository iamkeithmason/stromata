'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Where a reader has got to in a day's lessons, kept in this browser only
 * (localStorage, never sent anywhere): { "2027-01-25": ["mp-psalms", …] }.
 * The last fortnight of days is kept and older ones dropped.
 */
const KEY = 'stromata-lessons'
const EVENT = 'stromata-lessons-change'

type Marks = Record<string, string[]>

function read(): Marks {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') as Marks } catch { return {} }
}
function write(m: Marks, current: string) {
  // Keep the day being read and the 13 latest other dates (dates sort as strings).
  const keep = [current, ...Object.keys(m).filter((k) => k !== current && k !== '_sent').sort().slice(-13)]
  const out: Marks = Object.fromEntries(keep.map((k) => [k, m[k] ?? []]))
  if (m._sent) out._sent = m._sent.filter((d) => keep.includes(d))
  try { localStorage.setItem(KEY, JSON.stringify(out)) } catch { /* storage full or blocked: the tick lasts for this visit */ }
  window.dispatchEvent(new Event(EVENT))
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb) }
}
function useDone(date: string): string[] {
  const raw = useSyncExternalStore(subscribe, () => JSON.stringify(read()[date] ?? []), () => '[]')
  return JSON.parse(raw) as string[]
}

type StepInfo = { id: string; office: string; label: string; ref: string }

/** The line that explains the ticks, shown only where the buttons work. */
export function MarkHint() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted ? <> Mark each one as you finish it; this browser remembers where you are.</> : null
}

/** The list of steps, ticked as they are read, with a link to the first unread one. */
export function LessonMarks({ date, steps }: { date: string; steps: StepInfo[] }) {
  const done = useDone(date)
  const nextUp = steps.find((s) => !done.includes(s.id))
  return (
    <nav aria-label="The readings" className="mt-6 p-4" style={{ background: 'var(--paper-deep)', border: '1px solid var(--rule)' }}>
      <p className="font-serif text-sm mb-2" style={{ color: 'var(--ink-soft)' }} aria-live="polite">
        {done.length === 0 ? `${steps.length} readings` : done.length >= steps.length ? 'All six read. Thank you for reading with the Prayer Book.' : `${done.length} of ${steps.length} read`}
      </p>
      <ol className="font-serif">
        {steps.map((s) => {
          const isDone = done.includes(s.id)
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="flex items-center gap-3 min-h-[44px] no-underline"
                style={{ color: isDone ? 'var(--ink-soft)' : 'var(--ink)' }}
                aria-current={nextUp?.id === s.id ? 'step' : undefined}
              >
                <span aria-hidden="true" className="w-5 text-center" style={{ color: 'var(--gold-ink)' }}>{isDone ? '✓' : '○'}</span>
                <span>
                  <span className="sr-only">{isDone ? 'Read: ' : 'Not yet read: '}</span>
                  {s.office === 'Morning Prayer' ? 'Morning' : 'Evening'} · {s.label}, {s.ref}
                </span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** "Mark as read" under a reading: ticks it and moves the reader on to the next. */
export function StepDone({ date, id, next, total }: { date: string; id: string; next: { id: string; name: string } | null; total: string[] }) {
  const done = useDone(date)
  const isDone = done.includes(id)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null // without script the page simply reads straight through

  const toggle = () => {
    const m = read()
    const set = new Set(m[date] ?? [])
    if (set.has(id)) set.delete(id)
    else set.add(id)
    m[date] = total.filter((t) => set.has(t))
    // lessons-complete fires once per day per browser, not again after an untick.
    const first = !isDone && m[date].length === total.length && !(m._sent ?? []).includes(date)
    if (first) m._sent = [...(m._sent ?? []), date]
    write(m, date)
    if (first) window.umami?.track('lessons-complete', { date })
    if (!isDone && next) {
      const el = document.getElementById(next.id)
      el?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      el?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true })
    }
  }
  return (
    <div className="mt-8 flex flex-wrap items-center gap-4">
      <button
        type="button"
        onClick={toggle}
        className="font-serif min-h-[44px] px-5 border transition-[border-color] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)]"
        style={{
          borderColor: 'var(--gold-border-strong)',
          color: isDone ? 'var(--ink-soft)' : 'var(--ink)',
          background: isDone ? 'var(--paper-deep)' : 'transparent',
        }}
      >
        {isDone ? <><span aria-hidden="true">✓ </span>Read. Mark as unread</> : next ? `Mark as read, on to ${next.name}` : 'Mark as read'}
      </button>
    </div>
  )
}
