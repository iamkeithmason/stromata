import type { Ribbon } from '@/lib/liturgical/bcp1662/ribbon'
import type { Season } from '@/lib/liturgical/year'

/** The site's season colours, as the seasonal panel uses them. */
const FILL: Record<Season, string> = {
  advent: 'var(--season-advent-lent)',
  christmas: 'var(--season-feast)',
  epiphany: 'var(--season-feast)',
  lent: 'var(--season-advent-lent)',
  eastertide: 'var(--season-eastertide)',
  trinitytide: 'var(--season-trinitytide)',
}

/** The phone key: four colours, six seasons. */
const KEY: { fill: string; label: string }[] = [
  { fill: FILL.advent, label: 'Advent, Lent' },
  { fill: FILL.christmas, label: 'Christmas, Epiphany' },
  { fill: FILL.eastertide, label: 'Easter, Whitsun' },
  { fill: FILL.trinitytide, label: 'Trinity' },
]

const W = 1000
const BAR_Y = 14
const BAR_H = 14
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * The church year from Advent Sunday to Advent Sunday, drawn as one band:
 * season blocks in the site's season colours, a hairline tick for each holy
 * day (the next one gold), and a needle at today. The sentence above carries
 * the meaning and the drawing is a picture of it, so the SVG is one labelled
 * image rather than a set of controls. Strokes do not scale, so ticks and
 * gaps stay visible at phone width.
 */
export function YearRibbon({ ribbon }: { ribbon: Ribbon }) {
  const x = (i: number) => (i / ribbon.length) * W
  const day = ribbon.at + 1
  const next = ribbon.ticks.find((t) => t.next)
  const label =
    `The church year: ${ribbon.season}, day ${day} of ${ribbon.length}.` +
    (ribbon.nextSeason ? ` ${ribbon.nextSeason.label} begins in ${plural(ribbon.nextSeason.inDays, 'day')}.` : '')

  return (
    <figure className="mt-10 mb-2 pt-6" style={{ borderTop: '1px solid var(--rule)' }}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2 font-serif text-sm" style={{ color: 'var(--ink-soft)' }}>
        <span>
          <span className="kicker mr-2">{ribbon.season}</span>
          day {day} of {ribbon.length} in the church year
        </span>
        {ribbon.nextSeason && (
          <span style={{ color: 'var(--ink-mute)' }}>
            {ribbon.nextSeason.label} in {plural(ribbon.nextSeason.inDays, 'day')}
          </span>
        )}
      </figcaption>

      <svg viewBox={`0 0 ${W} 40`} width="100%" height="40" preserveAspectRatio="none" role="img" aria-label={label}>
        {ribbon.segments.map((s) => (
          <rect
            key={s.from}
            x={x(s.from)}
            y={BAR_Y}
            width={x(s.to + 1) - x(s.from)}
            height={BAR_H}
            vectorEffect="non-scaling-stroke"
            style={{ fill: FILL[s.season], opacity: s.to < ribbon.at ? 0.45 : 1, stroke: 'var(--paper)', strokeWidth: 2 }}
          />
        ))}
        {ribbon.ticks.map((t) => (
          <line
            key={t.at}
            x1={x(t.at + 0.5)}
            x2={x(t.at + 0.5)}
            y1={t.next ? 1 : 6}
            y2={BAR_Y - 1}
            vectorEffect="non-scaling-stroke"
            style={{ stroke: t.next ? 'var(--gold-ink)' : 'var(--ink-faint)', strokeWidth: t.next ? 3 : 1 }}
          />
        ))}
        <line
          x1={x(ribbon.at + 0.5)}
          x2={x(ribbon.at + 0.5)}
          y1={BAR_Y - 6}
          y2={BAR_Y + BAR_H + 6}
          vectorEffect="non-scaling-stroke"
          style={{ stroke: 'var(--ink)', strokeWidth: 3 }}
        />
      </svg>

      <div aria-hidden className="relative hidden md:block h-5 font-serif" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-mute)' }}>
        {ribbon.segments.filter((s) => s.to - s.from > 14).map((s) => (
          <span key={s.from} className="absolute" style={{ left: `${(x(s.from) / W) * 100}%`, top: 2 }}>{s.label}</span>
        ))}
      </div>
      <ul aria-hidden className="md:hidden flex flex-wrap gap-x-4 gap-y-1 mt-1 font-serif" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-mute)' }}>
        {KEY.map((k) => (
          <li key={k.label} className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3" style={{ background: k.fill }} />
            {k.label}
          </li>
        ))}
      </ul>

      <p className="font-serif mt-2" style={{ fontSize: 'var(--text-sm)', color: 'var(--ink-mute)' }}>
        Ticks mark the red-letter days, Ash Wednesday, Good Friday and Ascension Day
        {next ? <>; the <span style={{ color: 'var(--gold-ink)' }}>gold</span> tick is the next of them</> : null}.
        The colours are this site&rsquo;s; the Prayer Book names none.
      </p>
    </figure>
  )
}
