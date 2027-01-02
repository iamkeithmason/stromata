import Link from 'next/link'
import { SiteHeader } from '@/app/components/SiteHeader'

// Where Kit's confirmation link lands for a serial's readers. Unlisted.
export const metadata = {
  title: 'You’re on the list | The Stromata',
  robots: { index: false, follow: false },
}

export default function SerialConfirmed() {
  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="content-shell py-12">
        <div style={{ maxWidth: 'var(--reading-measure)' }}>
          <p className="kicker-gold mb-3">Okeley&rsquo;s story</p>
          <h1 className="font-serif text-3xl mb-4" style={{ color: 'var(--ink)' }}>You&rsquo;re on the list</h1>
          <p className="font-serif" style={{ color: 'var(--ink-soft)', fontSize: 'var(--text-prose)', lineHeight: 1.55 }}>
            We&rsquo;ll write in March to tell you whether part two is coming.
          </p>
          <p className="font-serif mt-6" style={{ color: 'var(--ink-soft)', fontSize: 'var(--text-prose)', lineHeight: 1.55 }}>
            While you wait: another man carried off by raiders, sold as a slave, and home again by sea.
          </p>
          <Link prefetch={false}
            href="/texts/confession"
            className="inline-flex items-center font-serif italic underline underline-offset-4 hover:opacity-70 transition-opacity"
            style={{ minHeight: '44px', color: 'var(--ink)', fontSize: 'var(--text-prose)' }}
            data-umami-event="text-open"
            data-umami-event-from="serial-confirmed"
            data-umami-event-text="confession"
          >
            The Confession of Patrick of Ireland
          </Link>
        </div>
      </main>
    </div>
  )
}
