/**
 * A line from the day's text, shown on /today in place of the summary.
 *
 * quotes.json holds the approved quotable passages for every text the year's
 * picks use (Keith approved them on 22 Dec 2026): copied word for word from
 * each body, ranked best first, with polemical, dated and context-dependent
 * lines left out. A passage lifted from inside a sentence says so
 * (startsMid / endsMid), and the page adds an ellipsis rather than an
 * invented capital or full stop.
 *
 * When a text comes back on another day (the season's pick can run for a
 * week), each showing takes the next passage in rank order, so a returning
 * reader meets a new line. Pure, so it is tested without a database.
 */

import quotesFile from './quotes.json'

export type Quote = { text: string; rank: number; startsMid?: boolean; endsMid?: boolean }
export type DayQuote = Quote & { display: string }

const QUOTES = (quotesFile as { quotes: Record<string, Quote[]> }).quotes

/** The passage as the page shows it: an ellipsis wherever it was cut. */
export function displayQuote(q: Quote): string {
  return `${q.startsMid ? '…' : ''}${q.text}${q.endsMid ? '…' : ''}`
}

/**
 * The passage for `slug` on `date`. `showings` is every date the text is
 * picked in the year, in any order; the date's position among them chooses
 * the passage, wrapping round when there are more showings than passages.
 */
export function quoteFor(
  slug: string,
  date: string,
  showings: string[],
  quotes: Record<string, Quote[]> = QUOTES,
): DayQuote | null {
  const list = quotes[slug]
  if (!list?.length) return null
  const ranked = [...list].sort((a, b) => a.rank - b.rank)
  const earlier = showings.filter((d) => d < date).length
  const q = ranked[earlier % ranked.length]
  return { ...q, display: displayQuote(q) }
}
