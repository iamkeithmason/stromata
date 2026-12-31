import { RETURN_LANDINGS, RETURN_LANDING_SINCE, type ReturnLanding, type ReturnSplitWeek } from '@/lib/analytics/return-landing'

// What returning readers came back to, week by week. Counts sit in the row
// beside the bar, so nothing depends on telling four shades apart.

const LABEL: Record<ReturnLanding, string> = {
  'read-before': 'A text they had read',
  'new-text': 'A new text',
  'not-recent': 'Not one of their last four',
  'other-page': 'Another page',
}
const FILL: Record<ReturnLanding, string> = {
  'read-before': 'bg-stone-800',
  'new-text': 'bg-amber-500',
  'not-recent': 'bg-amber-200',
  'other-page': 'bg-stone-300',
}

const shortDay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export function ReturnSplit({ weeks }: { weeks: ReturnSplitWeek[] | null }) {
  return (
    <figure className="mt-8">
      <figcaption className="mb-3">
        <h3 className="text-xs text-stone-400 uppercase tracking-wide mb-1">What returning readers came back to</h3>
        {weeks === null ? (
          <p className="text-sm text-stone-700">Unavailable: Umami refused this breakdown.</p>
        ) : weeks.length === 0 ? (
          <p className="text-sm text-stone-700">
            Recording starts with the week of {shortDay(RETURN_LANDING_SINCE)}. That week appears here once it is complete.
          </p>
        ) : null}
      </figcaption>

      {weeks && weeks.length > 0 && (
        <>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-stone-500 mb-3">
            {RETURN_LANDINGS.map((k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className={`inline-block w-2.5 h-2.5 rounded-sm ${FILL[k]}`} aria-hidden />
                {LABEL[k]}
              </li>
            ))}
          </ul>
          <ol className="space-y-3">
            {[...weeks].reverse().map((w) => (
              <li key={w.start}>
                <div className="flex justify-between gap-3 text-xs text-stone-700">
                  <span>Week of {shortDay(w.start)}</span>
                  <span className="tabular-nums">{w.total} returning</span>
                </div>
                <div className="flex gap-px h-3 my-1 bg-stone-100 rounded-sm overflow-hidden" aria-hidden>
                  {RETURN_LANDINGS.filter((k) => w.counts[k] > 0).map((k) => (
                    <span key={k} className={FILL[k]} style={{ width: `${(w.counts[k] / w.total) * 100}%` }} />
                  ))}
                </div>
                <p className="text-[11px] text-stone-500 tabular-nums">
                  {[
                    ...RETURN_LANDINGS.map((k) => `${LABEL[k]}: ${w.counts[k]}`),
                    ...(w.unrecorded > 0 ? [`Not recorded: ${w.unrecorded}`] : []),
                  ].join(' · ')}
                </p>
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-stone-400 mt-3">
            Worked out on the reader’s own device, which remembers its last four texts. Once it holds four, a text
            outside them may be new or may have been read longer ago, so it is counted separately. “Not recorded” is a
            return from before this was added.
          </p>
        </>
      )}
    </figure>
  )
}
