import Link from 'next/link'
import { LAND_PATH, MAP_FRAME } from '@/lib/liturgical/bcp1662/map-land'
import { COUNTRY_NAMES, ROLE_WORDS, type Place } from '@/lib/liturgical/bcp1662/people-shared'
import type { TodaySurface } from './DayArticle'

/**
 * Where the person lived, worked and is remembered, as a plate drawn from
 * public-domain Natural Earth outlines: no map service, no tiles, nothing
 * fetched in the browser (Keith, 10 Dec). The view is cropped round the
 * places, numbered pins match the list below, and a place outside the frame
 * (Mylapore, for St Thomas) is listed as off the map.
 */

const { west, north, k, width: W, height: H } = MAP_FRAME
const scale = W / ((MAP_FRAME.east - west) * k)
const project = (lng: number, lat: number) => ({ x: (lng - west) * k * scale, y: (north - lat) * scale })
const inFrame = (p: Place) => p.lng >= west && p.lng <= MAP_FRAME.east && p.lat >= MAP_FRAME.south && p.lat <= north

/** A 4:3 window round the points, at least `minW` wide, kept inside the drawn land. */
export function viewWindow(points: { x: number; y: number }[], minW = 340) {
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y)
  const pad = 40
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad
  let w = Math.max(x1 - x0, (y1 - y0) * 4 / 3, minW)
  w = Math.min(w, W, H * 4 / 3)
  const h = w * 3 / 4
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const x = Math.min(Math.max(cx - w / 2, 0), W - w)
  const y = Math.min(Math.max(cy - h / 2, 0), H - h)
  return { x, y, w, h }
}

/**
 * Move a pin that would cover an earlier one out to the side, so two places
 * a few miles apart (Thagaste and Hippo) stay readable. The true spot keeps a
 * small dot with a line to its pin.
 */
export function spread(points: { x: number; y: number }[], r: number) {
  const placed: { x: number; y: number }[] = []
  for (const p of points) {
    let q = p
    for (let step = 1; placed.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 2.2 * r) && step <= 8; step++) {
      const a = (step * Math.PI) / 4
      q = { x: p.x + Math.cos(a) * 2.6 * r, y: p.y + Math.sin(a) * 2.6 * r }
    }
    placed.push(q)
  }
  return placed
}

export function MapPlate({ places, name, from }: { places: Place[]; name: string; from: TodaySurface }) {
  const numbered = places.map((p, i) => ({ ...p, n: i + 1, at: project(p.lng, p.lat), shown: inFrame(p) }))
  const shown = numbered.filter((p) => p.shown)
  const v = shown.length ? viewWindow(shown.map((p) => p.at)) : null
  const r = v ? v.w / 30 : 0
  const pins = v ? spread(shown.map((p) => p.at), r) : []

  return (
    <figure className="mt-6 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-x-8 md:items-start">
      {v && (
        <svg
          viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`}
          role="img"
          aria-label={`Map of the places linked with ${name}, numbered as in the list below`}
          className="block w-full h-auto"
          style={{ background: 'var(--map-sea)', border: '1px solid var(--rule)' }}
        >
          <path d={LAND_PATH} fill="var(--map-land)" stroke="var(--ink-mute)" strokeWidth={v.w / 900} />
          {shown.map((p, i) => (
            <g key={p.n}>
              {(pins[i].x !== p.at.x || pins[i].y !== p.at.y) && (
                <>
                  <line x1={p.at.x} y1={p.at.y} x2={pins[i].x} y2={pins[i].y} stroke="var(--season-feast)" strokeWidth={r / 6} />
                  <circle cx={p.at.x} cy={p.at.y} r={r / 4} fill="var(--season-feast)" />
                </>
              )}
              <circle cx={pins[i].x} cy={pins[i].y} r={r} fill="var(--season-feast)" stroke="var(--map-sea)" strokeWidth={r / 5} />
              <text
                x={pins[i].x} y={pins[i].y} textAnchor="middle" dominantBaseline="central"
                fontSize={r * 1.2} fill="var(--on-dark)" fontFamily="var(--serif)"
              >
                {p.n}
              </text>
            </g>
          ))}
        </svg>
      )}
      <figcaption>
        <ol className="mt-3 md:mt-0 font-serif text-sm list-none" style={{ color: 'var(--ink-soft)' }}>
          {numbered.map((p) => {
            const country = p.country ? COUNTRY_NAMES[p.country] : null
            return (
              <li key={p.n} className="flex flex-wrap items-center gap-x-2 min-h-[44px]">
                <span style={{ color: 'var(--season-feast)' }}>{p.n}</span>
                <span style={{ color: 'var(--ink)' }}>{p.name}</span>
                <span>· {ROLE_WORDS[p.role] ?? p.role}</span>
                {!p.shown && <span>· off the map</span>}
                {country && (
                  <Link prefetch={false}
                    href={`/locations/${p.country}`}
                    className="underline underline-offset-2 inline-flex items-center min-h-[44px]"
                    style={{ color: 'var(--accent)' }}
                    data-umami-event="location-country-click"
                    data-umami-event-from={from}
                    data-umami-event-country={country}
                  >
                    {country} in the library
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
      </figcaption>
    </figure>
  )
}
