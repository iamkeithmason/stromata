import type { PrintEdition } from '@/lib/print-editions/print-editions'

/**
 * "Also in print": the Stromata paperback that contains this text or
 * collection (migration 050). A quiet block at the end of the text and below a
 * collection's contents, never above the text: most readers arrive on a text
 * from search, and the text comes first (backlog card "Link print editions from
 * the texts and collections they contain").
 *
 * Rendered into the cached page; no client fetch. Plain Amazon UK and US links,
 * both always shown, so the page needs no location and stays static.
 *
 * Analytics: each store link fires `print-edition-click` with `from`
 * (`text-end` | `collection-page`), `store` (`uk` | `us`) and `edition` (slug).
 */
export function AlsoInPrint({
  editions,
  from,
}: {
  editions: PrintEdition[]
  from: 'text-end' | 'collection-page'
}) {
  if (editions.length === 0) return null
  return (
    <>
      {editions.map(edition => (
        <aside
          key={edition.slug}
          aria-label={`${edition.title}, also in print`}
          className="mb-12 pt-6 border-t print:hidden"
          style={{ borderColor: 'var(--rule)' }}
        >
          <p className="kicker-gold" style={{ marginBottom: '0.75rem' }}>
            Also in print
          </p>
          <div className="flex items-start gap-4">
            {edition.coverImagePath && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={edition.coverImagePath}
                alt=""
                width={72}
                height={108}
                loading="lazy"
                decoding="async"
                className="shrink-0 w-[72px] md:w-[88px] h-auto"
                style={{ boxShadow: 'var(--shadow-panel)', background: 'var(--cover-mid)' }}
              />
            )}
            <div className="min-w-0">
              <p
                className="font-serif italic"
                style={{ fontSize: 'var(--text-xl)', lineHeight: 1.2, color: 'var(--ink)' }}
              >
                {edition.title}
              </p>
              {edition.subtitle && (
                <p className="font-serif mt-1" style={{ color: 'var(--ink-soft)' }}>
                  {edition.subtitle}
                </p>
              )}
              <p className="text-sm mt-2" style={{ color: 'var(--ink-mute)' }}>
                {edition.format}
                {edition.priceLabel ? `, ${edition.priceLabel}` : ''}
                {' · '}an annotated Stromata edition
              </p>
              <ul className="flex flex-wrap gap-x-6 mt-1">
                {edition.stores.map(s => (
                  <li key={s.store}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center underline underline-offset-2 hover:opacity-70 transition-opacity"
                      style={{ minHeight: '44px', color: 'var(--ink)' }}
                      data-umami-event="print-edition-click"
                      data-umami-event-from={from}
                      data-umami-event-store={s.store}
                      data-umami-event-edition={edition.slug}
                    >
                      {s.label}
                      <span className="sr-only"> (opens in a new tab)</span>
                      <span aria-hidden="true">&nbsp;↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      ))}
    </>
  )
}
