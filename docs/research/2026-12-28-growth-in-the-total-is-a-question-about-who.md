# Growth in a total is a question about who arrived

*The Stromata · 28 December 2026 · from the four-week retention review
([#333](https://github.com/iamkeithmason/stromata/pull/333)) and card STR-287; written by the weekly review from the PR,
the code and the `weekly-traffic` table, not by the session that ran the review*

## In one line

Visits doubled in four weeks while readers did not, because a crawler that runs JavaScript had joined the count. The
total was wrong, and so was every ratio that divides by it.

## Where it came from

| Week starting | Umami visits | Reader visits | Matching the crawler's pattern | Returning readers |
|---|---|---|---|---|
| 23 Nov | 202 | 177 | 12% | 11 |
| 30 Nov | 247 | 195 | 21% | 16 |
| 7 Dec | 253 | 178 | 30% | 21 |
| 14 Dec | 359 | 209 | 42% | 12 |
| 21 Dec | 534 | 198 | 63% | 16 |

*Source: Hord `weekly-traffic`, read 28 Dec 2026. The share is (visits − reader visits) ÷ visits.*

Read from the total, the last week grew 49% and the share of people coming back was falling. Read from readers, the
last week fell 5% and the month was flat.

## What we did

1. **Looked at the visits behind the growth, not the trend line.** The new ones were alike: Chrome on Windows 10, no
   referring site, nothing done on the page, never seen before.
2. **Wrote the pattern as one small tested rule** (`lib/analytics/automated.ts`). Any sign of a reader keeps the visit:
   a referring site, a campaign tag, a click, a return from an earlier week.
3. **Printed both numbers.** Umami's totals stay beside the filtered ones, so the old series still means what it meant.
4. **Made the filter refuse when it can't be trusted.** If the event rows don't add up to Umami's total, the week is
   printed unfiltered, with a warning. All 29 weeks back to 1 June added up.

## What worked

- **Returning readers is the figure to trust here.** The crawler never comes back, so it could not inflate that one: 11 to
  21 a week throughout, while visits went from 202 to 534.
- **Running the rule over the weeks before the crawler.** It removes nothing from the week of 8 June and 14 of 264
  visits from the week of 9 November. A rule that also emptied the quiet weeks would have been measuring something else.
- **Calling it a judgement in the code.** It drops some real people who looked once and left, and misses crawlers that
  look different.

## What didn't, and why

- **"It runs JavaScript, so it's a person" had been an unstated assumption.** Script-based analytics used to leave most
  crawlers out for free.
- **The ratios looked like separate evidence.** Repeat share, views per visit, organic share and second-text rate all
  divide by visits or sessions, so one crawler moves all of them. Several bad signs can be one denominator.
- **The fix reached one surface.** The weekly table is filtered. The admin page and the weekly digest still show raw
  totals, and by the week of 21 December nearly two visits in three matched the pattern (STR-287).

## The principle, stated generally

A total that jumps is first a question about who is in it. Before explaining growth, split the new arrivals from the old
population and describe them. If they are all alike and none does what the product is for, the population has changed and
the behaviour may not have. And ratios that share a denominator are one witness, however many of them agree.

## Where else it fits

- Paideia's usage events, where a test harness or the builder's own phone can pass for the tutor.
- Sign-ups, downloads and email opens, where scanners and previews act like people.
- Any before-and-after reading that spans the date a new source arrived.

## Rules of thumb

- Keep one figure automation can't easily inflate, and read it first.
- When a total moves and that figure doesn't, look at the new arrivals before the trend.
- Try a filter on weeks from before the problem. It should remove almost nothing.
- Show filtered and raw side by side, and say the filter is a judgement.
- When a count turns out to be polluted, list every surface that divides by it.
