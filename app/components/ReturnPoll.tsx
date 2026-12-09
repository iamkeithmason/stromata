'use client'
import { useEffect, useState } from 'react'
import { interestTestOpen } from '@/lib/interest-test/window'
import { RETURN_POLL_ANSWERS, shuffled, type ReturnPollAnswer } from '@/lib/interest-test/poll'

// One-question poll at the end of each text: fires `return-poll` (from · answer · text),
// once per visitor. Shown only 21 Dec 2026 – 17 Jan 2027 and only to visitors who haven't
// voted; decided in the browser so the page stays statically cached. Answers are shuffled
// per visitor so their order can't tilt the result.

const VOTED_KEY = 'stromata:return-poll'

type Answer = (typeof RETURN_POLL_ANSWERS)[number]

export function ReturnPoll({ slug }: { slug: string }) {
  const [answers, setAnswers] = useState<Answer[] | null>(null)
  const [thanked, setThanked] = useState(false)

  useEffect(() => {
    if (!interestTestOpen()) return
    try {
      if (localStorage.getItem(VOTED_KEY)) return
    } catch {}
    setAnswers(shuffled(RETURN_POLL_ANSWERS))
  }, [])

  if (!answers) return null

  const vote = (answer: ReturnPollAnswer) => {
    window.umami?.track('return-poll', { from: 'text-page', answer, text: slug })
    try {
      localStorage.setItem(VOTED_KEY, answer)
    } catch {}
    setThanked(true)
  }

  return (
    <section aria-labelledby="return-poll-heading" className="mb-12 pt-6 border-t print:hidden" style={{ borderColor: 'var(--rule)' }}>
      <p id="return-poll-heading" className="kicker-gold" style={{ marginBottom: '0.75rem' }}>One question</p>
      {thanked ? (
        <p role="status" className="font-serif" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
          Thank you. That helps decide what the library builds next.
        </p>
      ) : (
        <>
          <p className="font-serif" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
            What would bring you back to the Stromata most often?
          </p>
          <div className="mt-4 flex flex-col gap-2">
            {answers.map(a => (
              <button
                key={a.value}
                type="button"
                onClick={() => vote(a.value)}
                className="font-serif text-left px-4 border hover:opacity-70 transition-opacity"
                style={{ minHeight: '44px', borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer' }}
              >
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
