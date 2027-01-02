import { aiTranslationLabel, type AiTranslatedText, type AiTranslation } from '@/lib/ai-translations'
import { ShowOriginalToggle } from './ShowOriginalToggle'

/** Where a reader sends a correction: the library's own address. */
const CORRECTIONS = 'hello@thestromata.com'

const ACTION = 'inline-flex items-center min-h-[44px] underline underline-offset-2 hover:opacity-70 transition-opacity'

/**
 * The label every unreviewed AI translation carries, above the text and above a collection's list.
 * It is a statement about the whole page, so it comes before the introduction, in full-size type.
 */
export function AiTranslationNotice({ work, text, title }: {
  work: AiTranslation
  /** Set on a text page: adds the original, the scanned page and the corrections address. */
  text?: AiTranslatedText
  title?: string
}) {
  return (
    <aside
      id="ai-translation"
      aria-label="About this translation"
      className="font-serif mb-10 px-4 pt-3 scroll-mt-24"
      style={{
        background: 'var(--advisory-bg)',
        border: '1px solid var(--advisory-border)',
        color: 'var(--advisory-text)',
        fontSize: 'var(--text-base)',
        lineHeight: 1.5,
        paddingBottom: text ? '0.25rem' : '0.75rem',
      }}
    >
      <p>
        <strong>AI translation, not reviewed.</strong> {aiTranslationLabel(work)}
      </p>
      {text && (
        <div className="flex flex-wrap gap-x-5 print:hidden">
          <ShowOriginalToggle language={work.language} bodyId="text-body" className={ACTION} />
          <a href={text.scanPage} target="_blank" rel="noopener noreferrer" className={ACTION}>
            See the printed page <span aria-hidden>&nbsp;↗</span><span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a href={`mailto:${CORRECTIONS}?subject=${encodeURIComponent(`Correction: ${title ?? work.work}`)}`} className={ACTION}>
            Report a mistake
          </a>
        </div>
      )}
    </aside>
  )
}
