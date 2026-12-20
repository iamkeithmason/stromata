import Link from 'next/link'
import type { Chapter } from '@/lib/scripture/chapters'
import type { LessonStep } from '@/lib/liturgical/bcp1662/passages'
import { displayBookName } from '@/lib/scripture/books'
import { LessonMarks, MarkHint, StepDone } from './LessonMarks'

/**
 * The day's six readings as one page, worked through in order: a list of
 * the steps at the top (ticked as a reader finishes each), then each reading
 * in turn with a button that marks it read and moves on. Everything but the
 * ticks is server-rendered, so without script the page still reads straight
 * through.
 */
export function LessonsReader({ date, dateLabel, heading, steps }: {
  date: string; dateLabel: string; heading: string; steps: LessonStep[]
}) {
  return (
    <article style={{ maxWidth: 'var(--reading-measure)' }} className="mx-auto">
      <p className="kicker mb-3">The lessons for the day</p>
      <p className="font-serif mb-2" style={{ color: 'var(--ink-soft)' }}>{dateLabel}</p>
      <h1 className="font-serif text-3xl md:text-4xl leading-tight mb-4" style={{ color: 'var(--ink)' }}>{heading}</h1>
      <p className="font-serif leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
        The psalms and lessons the Prayer Book appoints for this day, in the order Morning and Evening
        Prayer read them.<MarkHint />
      </p>

      <LessonMarks date={date} steps={steps.map(({ id, office, label, ref }) => ({ id, office, label, ref }))} />

      {steps.map((s, i) => (
        <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="mt-12 pt-6 scroll-mt-20" style={{ borderTop: '1px solid var(--rule)' }}>
          <p className="kicker-gold mb-2">{s.office} · {i + 1} of {steps.length}</p>
          <h2 id={`${s.id}-h`} tabIndex={-1} className="font-serif text-2xl leading-tight" style={{ color: 'var(--ink)' }}>
            {s.label}: {s.ref}
          </h2>
          {s.alternative && (
            <p className="font-serif text-sm mt-1" style={{ color: 'var(--ink-mute)' }}>
              The Prayer Book also allows {s.alternative} instead.
            </p>
          )}
          {s.passages.map((c) => <Passage key={`${c.book}.${c.chapter}`} chapter={c} showHead={s.passages.length > 1 || s.id.endsWith('psalms')} />)}
          <StepDone date={date} id={s.id} next={steps[i + 1] ? { id: steps[i + 1].id, name: steps[i + 1].office !== s.office ? steps[i + 1].office : steps[i + 1].label.replace(/^The /, 'the ').replace(/^(First|Second)/, (w) => `the ${w.toLowerCase()}`) } : null} total={steps.map((t) => t.id)} />
        </section>
      ))}

      <nav className="mt-12 font-serif flex flex-wrap gap-x-6" aria-label="This day">
        <Link prefetch={false}
          href={`/today/${date}`}
          className="inline-flex items-center min-h-[44px] underline underline-offset-2"
          style={{ color: 'var(--accent)' }}
          data-umami-event="today-open"
          data-umami-event-from="today-lessons"
          data-umami-event-date={date}
        >
          ← Back to {dateLabel}
        </Link>
      </nav>

      <p className="font-serif text-sm mt-8 leading-relaxed" style={{ color: 'var(--ink-mute)' }}>
        The Revised Version (New Testament 1881, Old Testament 1885, Apocrypha 1895), which is in the public
        domain. The Prayer Book sings the psalms in Miles Coverdale&rsquo;s version; they are given here in the
        Revised Version too. References from the 1871 Table of Lessons.
      </p>
    </article>
  )
}

/**
 * One chapter (or part of one), a verse to a line with its number before it.
 * The RV bundle marks paragraphs only at chapter starts, so running prose
 * would set a long lesson as one wall of text.
 */
function Passage({ chapter, showHead }: { chapter: Chapter; showHead: boolean }) {
  // Group verses into paragraphs: a verse marked `para` opens a new one.
  const paras: Chapter['verses'][] = []
  for (const v of chapter.verses) {
    if (!paras.length || v.para) paras.push([])
    paras[paras.length - 1].push(v)
  }
  const name = chapter.book === 'Ps' ? `Psalm ${chapter.chapter}` : `${displayBookName(chapter.book)} ${chapter.chapter}`
  return (
    <div className="mt-6">
      {showHead && <h3 className="font-serif italic text-lg" style={{ color: 'var(--ink)' }}>{name}</h3>}
      {chapter.title && <p className="font-serif italic text-sm mt-1" style={{ color: 'var(--ink-mute)' }}>{chapter.title}</p>}
      {paras.map((p) => (
        <div key={p[0].n} className="mt-4">
          {p.map((v) => (
            <p
              key={v.n}
              className="font-serif mt-1"
              style={{ color: 'var(--ink)', fontSize: 'var(--text-prose)', lineHeight: 1.6 }}
            >
              <span aria-hidden="true" className="mr-1.5 align-baseline" style={{ color: 'var(--ink-mute)', fontSize: 'var(--text-sm)', fontVariantNumeric: 'lining-nums' }}>{v.n}</span>
              {v.poetry
                ? v.text.split('\n').map((line, i, all) => (
                    <span key={i}>{line}{i < all.length - 1 && <br />}</span>
                  ))
                : v.text}
            </p>
          ))}
        </div>
      ))}
    </div>
  )
}
