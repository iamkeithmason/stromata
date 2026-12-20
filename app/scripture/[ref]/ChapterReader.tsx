import Link from 'next/link'

import type { Chapter } from '@/lib/scripture/chapters'
import { glossLabel, shortGloss, type ChapterGloss, type GlossEntry } from '@/lib/scripture/gloss'
import BackToText from './BackToText'

function TextLink({ entry }: { entry: GlossEntry }) {
  return (
    <Link prefetch={false}
      href={`/texts/${entry.text.slug}`}
      className="chapter-gloss-link"
      data-umami-event="text-open"
      data-umami-event-from="scripture-page"
      data-umami-event-text={entry.text.slug}
    >
      {glossLabel(entry.text)}
      {entry.span && <span className="chapter-gloss-span"> (vv. {entry.span})</span>}
    </Link>
  )
}


/**
 * One chapter of the Revised Version, verse by verse, with a margin gloss of
 * the library texts that cite each verse. Direction C, "Text and gloss"
 * (Keith, 10 Dec 2026). Server-rendered and cached per chapter: the verse a
 * reader came for is marked by the URL (`targetVerse`, from a verse URL) or by
 * the #v15 fragment through CSS `:target`, so nothing here varies by visitor.
 */
export default function ChapterReader({
  chapter,
  label,
  gloss,
  targetVerse,
  prev,
  next,
}: {
  chapter: Chapter
  label: string
  gloss: ChapterGloss
  targetVerse: number | null
  prev: { label: string; href: string } | null
  next: { label: string; href: string } | null
}) {
  return (
    <article className="chapter-reader" aria-labelledby="chapter-title">
      <BackToText />
      <header className="chapter-head">
        <div className="smallcaps chapter-kicker">Revised Version</div>
        <h1 id="chapter-title" className="font-serif chapter-title">{label}</h1>
        {chapter.title && <p className="chapter-psalm-title">{chapter.title}</p>}
        <p className="chapter-count">
          {gloss.textCount === 0
            ? 'No text in the library cites this chapter yet.'
            : gloss.textCount === 1
              ? 'One text in the library cites this chapter.'
              : `${gloss.textCount} texts in the library cite this chapter.`}
        </p>
        {gloss.chapter.length > 0 && (
          <div className="chapter-whole">
            <span className="chapter-whole-label">The whole chapter is cited by </span>
            {gloss.chapter.map((t, i) => (
              <span key={t.slug}>
                <TextLink entry={{ text: t, span: null }} />
                {i < gloss.chapter.length - 1 ? ', ' : ''}
              </span>
            ))}
          </div>
        )}
      </header>

      <ol className="chapter-verses">
        {chapter.verses.map(v => {
          const starts = gloss.starts.get(v.n) ?? []
          const covers = gloss.covers.get(v.n) ?? []
          const isTarget = v.n === targetVerse
          const showGloss = starts.length > 0 || (isTarget && covers.length > 0)
          return (
            <li
              key={v.n}
              id={`v${v.n}`}
              className={`chapter-verse${v.para ? ' is-para' : ''}${isTarget ? ' is-target' : ''}`}
              aria-current={isTarget ? 'location' : undefined}
            >
              <p className={`chapter-verse-text${v.poetry ? ' is-poetry' : ''}`}>
                <span className="chapter-verse-num"><span className="sr-only">Verse </span>{v.n}</span>
                {isTarget && <span className="sr-only">(the verse you followed) </span>}
                {v.poetry
                  ? v.text.split('\n').map((line, i) => <span key={i} className="chapter-line">{line}</span>)
                  : v.text}
              </p>
              {showGloss && (
                <details className="chapter-gloss" open={isTarget || undefined}>
                  <summary>
                    <span className="chapter-gloss-cited">Cited by </span>
                    {shortGloss(covers)}
                  </summary>
                  <ul>
                    {covers.map(e => (
                      <li key={e.text.slug}><TextLink entry={e} /></li>
                    ))}
                  </ul>
                </details>
              )}
            </li>
          )
        })}
      </ol>

      <nav className="chapter-nav" aria-label="Chapters">
        {prev ? <Link prefetch={false} href={prev.href} rel="prev">← {prev.label}</Link> : <span />}
        {next ? <Link prefetch={false} href={next.href} rel="next">{next.label} →</Link> : <span />}
      </nav>
      <p className="chapter-source">
        The Revised Version (New Testament 1881, Old Testament 1885, Apocrypha 1895), public domain,
        from eBible.org.
      </p>
    </article>
  )
}
