fix

# QA review: /today person card and map plate (10 Dec 2026)

Reviewer-only mode, so every owner is the main session. What I checked: the brief as relayed, `design/questions.md` (it has no `design/ux/` and no `ui/spec.md`), the code, the six supplied shots, and the running production build at localhost:3000. I probed it with Playwright at 390 px on 2027-08-28 (Augustine), 2027-12-21 (Thomas), 2026-12-25 (Christmas, kind `event`), 2026-12-28 (Innocents), 2027-04-25 (Mark) and 2027-06-11 (Barnabas, no portrait). I also ran a keyboard tab pass on 2027-08-28, checked contrast against the tokens' values, and ran the lint, em-dash, motion and people tests.

Overall: the core works. There's no third-party map, the portraits are self-hosted public domain and credited, the copy has no em dashes, colours are tokens, caching is unchanged, and nothing scrolls sideways at 390. Five things need fixing before release. The worst is how the card and a feast-day pick repeat each other.

## Issues, by impact

### 1. On a feast-day pick, the person is named twice in a row. Verdict: pass with fixes
On 2027-08-28 at both widths, the card's H2 reads "Augustine of Hippo". The pick panel comes straight after it and its H2 is also "Augustine of Hippo", with "Feast day · 1662 Prayer Book, Common Worship and Roman". The page's heading list reads `H1 Saturday after…, H2 Augustine of Hippo, H2 Augustine of Hippo`. Swapping the label to "From the library" (`afterPerson`) only renamed the kicker. The panel still leads with the person, not the text.
- **Fix:** when `afterPerson` is set and the pick is a feast-day pick, make the panel's heading the text's title ("Reply to Faustus, Book II") and drop the "Feast day" line. Say that on the card instead.
- **Related:** `Person.library_author` is filled in for six cards (03-12, 04-04, 08-28, 09-26, 09-30, 11-23) but nothing reads it (`grep library_author app lib`). If the card linked "Augustine in the library" to `/authors/augustine-of-hippo`, the card and panel would split the job cleanly: the card covers the person and the panel covers the text.
- **Owner:** main session.

### 2. The portrait has `alt=""`, but its credit is still read out. Verdict: pass with fixes
In `PersonCard.tsx` the image has an empty alt, yet the `<figure>` gives it a caption. A screen reader skips the picture and then hears "Philippe de Champaigne, c. 1645–1650. Public domain." with no sign of what was pictured. Fifteen credits read "Unknown" or "Unknown (German school)", so the link text alone is "Unknown, 10th century". The link also goes to commons.wikimedia.org without saying so.
- **Fix:** either give the image a short alt such as "Portrait of Augustine of Hippo", or keep the empty alt and start the caption with what it is, for example "Picture: Philippe de Champaigne, c. 1645–1650, Wikimedia Commons. Public domain."
- **Owner:** main session.

### 3. Cards without a portrait keep an empty picture column. Verdict: fail (layout)
Sixteen cards have no portrait, including the red-letter day of Barnabas (11 June). In those cards the grid still reserves `6.5rem` (`9rem` from `sm`). On 2027-06-11 at 390 px, the summary is squeezed into about 215 px beside blank space (shot: `/tmp/qa/2027-06-11.png`).
- **Fix:** use a single column when `person.portrait` is null.
- **Owner:** main session.

### 4. The location link tap targets overlap. Verdict: pass with fixes
In the map list, each link has `min-h-[44px] -my-3`, but the rows are only 24 px apart. Measured on 2027-08-28 at 390 px, the targets sit at y 1194, 1218 and 1262, each 44 px tall, so neighbouring links overlap by 20 px. A tap in the overlap goes to the later link.
- WCAG 2.5.8 (24 px) still just holds, because each link keeps a 24 px band of its own. The house 44 px rule is not truly met.
- **Fix:** drop the negative margin and give each `li` a real min-height of 44 px, or put the "in the library" link on its own line.
- **Owner:** main session.

### 5. The card repeats the page heading and subheading. Verdict: pass with fixes (copy)
- On black-letter days, the italic subheading "The calendar remembers Saint Augustine, Bishop" sits directly above the kicker "On this day the church remembers", so "remembers" appears twice in a row.
- On red-letter days, the H1 "Saint Thomas the Apostle" is followed one rule later by "Thomas the Apostle" (also 2027-04-25 Mark and 2026-12-28 Innocents).
- The subheading is the calendar's own wording, so keep it. Change the card's kicker to something that says what the card adds, such as "Who he was", "Who they were", "About the feast", or "The person" / "The event".
- **Owner:** main session.

### 6. Screen readers hear the place list twice. Verdict: pass (minor)
The SVG's `aria-label` lists every place ("Map of places linked with Augustine of Hippo: 1, Thagaste (Souk Ahras); 2, Milan; 3, …"). The `figcaption` list right after it repeats them, with the visible numbers `aria-hidden`.
- For Thomas, the label says "2, Edessa (Urfa)" and the list announces no numbers at all, so a listener hears a lone "2".
- **Suggestion:** a shorter label, for example "Map: 2 of 3 places, numbered as in the list below", with the numbers left visible to assistive technology in the list.
- **Owner:** main session.

### 7. The map has no labels to orient a cold reader. Verdict: pass (consider)
The plate is an unlabelled coastline with numbered pins. On single-place days (Christmas and Innocents: Bethlehem; Thomas: Edessa, with Mylapore off the map), most of the plate is empty land and sea.
- Pins and numerals have strong contrast (pin on land 7.5:1, numeral on pin about 8.7:1, coastline stroke on sea 4.9:1).
- Consider naming the pins on the map at `md` and up, or shrinking the plate when only one place is shown.
- **Owner:** main session.

### 8. Gap above the summary at desktop. Verdict: pass (polish)
At 1440, `row-span-2` on the portrait stretches the first row, leaving about 40 px of air between the dates and the summary (Augustine and Conversion shots).
- **Fix:** align the grid to the start, or put the name and summary in one column.
- **Owner:** main session.

## Checked and passing
- **Brief:** the card shows a picture, dates, why the person is kept, and where, with a map at both widths. It comes before the pick on /today and on day pages, and red-letter moves follow the 1928 rules (tests). The map is drawn from inline Natural Earth paths (`map-land.ts`) with no tiles and no fetch.
- **Portraits:** all 75 are public domain (licence strings checked) and served from `/public/people/`. Every file exists, each credit links to its Commons page, and the browser never calls Wikimedia.
- **Copy:** `check:em-dashes` is clean. `people.test.ts` guards em dashes and summary length, and all 4 tests pass. Summaries run 53–65 words. The wording is still under the editor's review, as stated.
- **Tokens and design system:** ESLint (raw colour rule) is clean on all changed files and `check:motion` is clean. `--map-land` and `--map-sea` are in `:root` and on `/design`.
- **Contrast:** credit text (`--ink-mute` on `--paper`) is 4.85:1, the list (`--ink-soft`) is 7.8:1, links (`--accent`) are 8.0:1, and the kicker is `--gold-ink`.
- **Keyboard:** the order runs from the week strip to the credit link, the three location links, then the pick panel, with a 2 px focus outline on every stop. No new motion was added.
- **390 px:** `scrollWidth` is 390 on every probed date and the first screen still opens on the day.
- **Caching:** there's no `cookies`, `headers`, `searchParams`, `fetch` or `noStore` in the new code. The day page keeps `revalidate = 604800` and `generateStaticParams`. `people.json` stays on the server; only the day's card travels in `TodayEntry`. `LAND_PATH` (18 KB) ships in the `/today` client chunk (43 KB total), which is acceptable. An invalid date (`/today/2027-13-01`) still returns 404.
- **Analytics:** `location-country-click` carries `from` (`today-day`/`today-page`, both in the vocabulary) and `country` (a display name). The wire check was confirmed by the main session.

## Process notes for the main session
- `design/questions.md` logs intake only for part 1 (day and month pages). The person card and map (part 2) have no intake row of their own, including the brief's "map on phone and desktop", "no third-party map service" and "portraits public domain and credited". Add the row so the next review can check against it.
- `location-country-click` now fires from two new surfaces. Add those `from` values to that event's row in the Events Register. A CHANGELOG entry for this build isn't written yet.

## Re-check (10 Dec 2026)

Overall: **ship**

I checked the source, the build running at localhost:3000 (`/today/2027-08-28` probed with curl), and the four new shots. Lint and `check:em-dashes` are clean on `app/today`.

1. **Name given twice on a feast pick: resolved.** The headings now read `H2 Augustine of Hippo`, then `H2 Reply to Faustus, Book II`. With `afterPerson` set, `feast` is false, so the CTA is "Begin reading" and the author's name appears under it. The source has "Chosen for the feast day." in place of the "Feast day ·" line. The running build predates that change and still shows "Today the church remembers…", so it was confirmed in source only. The card's library link is in the HTML with `author-open`, `from="today-day"` and `author="Augustine of Hippo"`, and it is 44 px tall.
2. **Portrait alt and credit: resolved.** The alt is "A picture of Augustine of Hippo". The caption ends with "Wikimedia Commons, public domain.", and the link sits on "Wikimedia Commons".
3. **Empty portrait column: resolved.** The grid class only applies when there is a portrait. In the Barnabas 390 shot the summary runs the full width.
4. **Overlapping tap targets: resolved.** Each `li` is at least 44 px tall and the `-my-3` is gone. Rows sit 44 px apart in the Barnabas, Thomas and Conversion shots. Where Augustine's row 3 wraps, its link moves onto its own line, and nothing overlaps.
5. **Repeated heading wording: partial, accepted.** The kicker now says what the card is. Two small echoes remain:
   - On black-letter days, "The calendar remembers…" sits directly above "Who is remembered".
   - On red-letter days, the H1 "Saint Thomas the Apostle" is followed by the H2 "Thomas the Apostle".
   
   Keeping the Prayer Book's line is a fair call, and neither echo blocks release.
6. **Place list read twice: resolved.** The map label no longer lists the places, and the list numbers are no longer `aria-hidden`.
7. **Map has no labels: not changed, agreed.** Leaving single-place maps as they are is acceptable.
8. **Gap above the summary at desktop: resolved.** In the Thomas and Conversion 1440 shots the summary sits right under the dates. The portrait no longer stretches the first row.

Regressions: none found. In the place list at 390, the "in the library" link wraps onto a second line for long place names (Augustine, row 3). It reads fine.
