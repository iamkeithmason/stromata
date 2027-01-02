import { SiteHeader } from '@/app/components/SiteHeader'

// Where Kit sends a reader after the signup box on a serial's part. Opens in a new tab, so the
// text they were reading is still open behind it. Unlisted.
export const metadata = {
  title: 'Check your inbox | The Stromata',
  robots: { index: false, follow: false },
}

export default function CheckInbox() {
  return (
    <div style={{ background: 'var(--paper)', paddingTop: '4rem' }} className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="content-shell py-12">
        <div style={{ maxWidth: 'var(--reading-measure)' }}>
          <p className="kicker-gold mb-3">Okeley&rsquo;s story</p>
          <h1 className="font-serif text-3xl mb-4" style={{ color: 'var(--ink)' }}>Check your inbox</h1>
          <p className="font-serif" style={{ color: 'var(--ink-soft)', fontSize: 'var(--text-prose)', lineHeight: 1.55 }}>
            We&rsquo;ve sent you an email. Press the link in it to confirm your address. If it hasn&rsquo;t
            arrived in a few minutes, look in your spam folder.
          </p>
        </div>
      </main>
    </div>
  )
}
