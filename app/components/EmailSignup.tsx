import { KIT_EMAIL_FIELD, signupAction } from '@/lib/email/signup'

/**
 * "New texts by email": one field, posted straight to Kit (double opt-in), so a
 * reader who finished a text has a route back. Renders nothing until
 * KIT_FORM_ACTION is set in lib/email/signup.ts.
 *
 * A plain HTML form with no client JavaScript, so the text page stays fully
 * cacheable. It opens Kit's confirmation in a new tab, which keeps the reader's
 * place and lets the Umami click beacon leave before any navigation.
 *
 * The section (and its top rule) spans whatever column it sits in, so on the
 * homepage it lines up with the section rules around it; the words and the
 * form inside stop at the reading measure, so the field never stretches to
 * the full desktop width.
 *
 * `centered` (the homepage) centres the block and sizes the field to a typical
 * address (20rem, about 30 characters) rather than the measure; Keith, 7 Dec.
 *
 * `email-signup` fires on the button click with `from` naming the surface. It
 * counts attempts; Kit holds the true number of confirmed subscribers.
 */
export function EmailSignup({ from, centered = false }: { from: string; centered?: boolean }) {
  const action = signupAction()
  if (!action) return null
  return (
    <section aria-labelledby="email-signup-heading" className="mb-12 pt-6 border-t print:hidden" style={{ borderColor: 'var(--rule)' }}>
      <div className={centered ? 'mx-auto text-center' : undefined} style={{ maxWidth: 'var(--reading-measure)' }}>
        <h2 id="email-signup-heading" className="kicker-gold" style={{ marginBottom: '0.75rem' }}>New texts by email</h2>
        <p className="font-serif" style={{ color: 'var(--ink-soft)', lineHeight: 1.55 }}>
          An occasional email when new texts join the library, now and then with a letter from the editor.
        </p>
        <form action={action} method="post" target="_blank" className={`mt-4 flex flex-col sm:flex-row gap-3 ${centered ? 'sm:justify-center' : ''}`}>
          <label htmlFor="email-signup-address" className="sr-only">Email address</label>
          <input
            id="email-signup-address"
            type="email"
            name={KIT_EMAIL_FIELD}
            required
            autoComplete="email"
            placeholder="Your email address"
            className={`font-serif min-w-0 px-4 border placeholder:[color:var(--ink-mute)] ${centered ? 'w-full sm:w-[20rem] text-left' : 'flex-1'}`}
            style={{ minHeight: '44px', borderColor: 'var(--rule)', background: 'var(--paper)', color: 'var(--ink)', fontSize: '1rem' }}
          />
          <button
            type="submit"
            className="font-serif px-5 hover:opacity-80 transition-opacity"
            style={{ minHeight: '44px', background: 'var(--ink)', color: 'var(--paper)' }}
            data-umami-event="email-signup"
            data-umami-event-from={from}
          >
            Sign up
          </button>
        </form>
        <p className="mt-3" style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-sm)' }}>
          You&rsquo;ll get one email to confirm. Unsubscribe from any email. <a href="/about#email" className="underline underline-offset-2">How your address is used</a>.
        </p>
      </div>
    </section>
  )
}
