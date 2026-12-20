ship

# QA review: /today day pages, month pages, week strip and day nav (10 Dec 2026)

Reviewer-only mode: every fix is owned by the **main session**.

Scope: `lib/liturgical/bcp1662/month.ts` (+ test), `app/today/{DayArticle,TodayView,MonthView,PickPanel,load}.tsx|ts`,
`app/today/[slug]/page.tsx`, `app/today/page.tsx`, the `from-surfaces.mjs` and CLAUDE.md vocabulary rows. Checked against
the brief and `design/questions.md` (there is no `design/ux/`, so states were derived). Used the production build on
localhost:3000 at 390 and 1440 with Playwright (a11y snapshots, tap-target measurement, keyboard tab order, scroll
width), `curl` for status codes, and the builder's wire script re-run by me. Scratch scripts: `/tmp/qa1.cjs`,
`/tmp/qa2.cjs`, `/tmp/qa3.cjs`, `/tmp/contrast.cjs`, `/tmp/qa-wire.cjs`.

**Overall: fix.** The brief is met: day pages run 2026-11-29 to 2028-01-17 and everything outside is a real 404;
month pages show the Kalendar with moveable and transferred feasts inline; the week strip and previous/next links
appear on /today and on day pages. Nothing that was on /today was lost. Lint, motion check and `month.test.ts` (7/7)
pass, there are no em dashes in the rendered copy, no raw colours, and nothing scrolls sideways at 390. The wire
check passes for every new event. Before launch on 18 Jan, fix three things. Easter Day is not marked as a holy day.
The week strip fails two small WCAG checks (contrast, label in name), and screen readers lose the current day's name.
The "red letter" colour cannot be told apart from ordinary ink.

Passed, no action: status codes (`/today/2026-11-28`, `/2028-01-18`, `/2027-02-30`, `/2027-2-1`, `/January`, `/foo` all
404; both range ends 200); no horizontal scroll at 390 on day or month pages; week-strip, day-nav and month-nav links are all
at least 44px tall; focus outline is a 2px `--gold-ink` ring (4.95:1); `prefers-reduced-motion` is respected (`check:motion` clean); the
first screen at 390 shows the date, the day's name and the top of the pick; the pick links, lesson links, next holy day and
the homepage strip are all still reachable on /today; `today-open`, `today-month-open` and `text-open` (from `today-day`) carry
the expected payloads on the wire.

---

## 1. Easter Day, Whitsunday and Trinity Sunday get no holy-day mark
**Verdict: must fix** · Owner: main session

`markOf` (`lib/liturgical/bcp1662/month.ts`) marks a day `red` only when `holyDayOn` returns something. The moveable
feasts it knows (`MOVEABLE_KEYS`) are the weekdays around Easter and Whitsun. Easter Day itself falls through to
`mark: 'sunday'`. So on `/today/march` the reader sees ✠ beside *Monday before Easter*, *Tuesday before Easter* and
the rest of Holy Week, and beside *Monday in Easter Week*, but **not** beside *Easter Day* (28 March). The same happens to
*Whitsunday* (16 May) and *Trinity Sunday* (23 May) on `/today/may`. The legend says "✠ holy day", so the page tells a
cold reader that Easter Day is not one. The week strip has the same gap: a week holding Easter shows its cross on
Monday, not on Sunday.

Fix: in `markOf`, give Easter Day and Whitsunday (and Trinity Sunday, if the editor agrees) `mark: 'red'`, keeping the
Sunday's name. Add a test that 2027-03-28 and 2027-05-16 are `red`.

## 2. Week strip: the current day's name is lost to screen readers, and labels don't contain the visible text
**Verdict: must fix** (WCAG 4.1.2 / 2.5.3) · Owner: main session

- The current day and any out-of-range day are a `<span aria-label=… aria-current="date">`. A generic span cannot
  carry a name, so Chromium drops the label. The a11y tree reads `listitem: Mon 25`, without "The Conversion of Saint
  Paul", and nothing marks it as the current date (Playwright `ariaSnapshot` on `/today/2027-01-25`).
- The links' `aria-label`s replace the visible text. The visible label "Sun 24" is not inside the accessible name "Sunday 24, The
  Sunday called Septuagesima…", which fails 2.5.3 Label in Name, so "click Sun 24" fails for voice-control users. The month page's date
  links have the same problem: the visible "1 Fri" is not in the name "Friday 1 January".

Fix: drop `aria-label` and give screen readers the extra words as visually hidden text inside the element. For example,
render `Sun 24` visibly, then `<span className="sr-only"> January, Septuagesima</span>`, and on the current cell
`<span className="sr-only">, this day</span>`. Then the name starts with the visible text and works on a span too.

## 3. Week strip: two contrast failures
**Verdict: must fix** (1.4.3) for the first point, **should fix** for the second · Owner: main session

- In the current day's cell, the weekday caption ("Mon") is `--ink-mute` at `--text-sm` (12.8px) on `--paper-deep`:
  **4.43:1**, under 4.5. Use `--ink-soft` (7.16:1) in the current cell.
- Days outside the range (for example 18–22 Jan on `/today/2028-01-17`) are drawn at `opacity: 0.5`. That gives about
  **2.0:1** for the weekday and 2.4:1 for the number. They are dates, not disabled controls, so the WCAG exemption is weak.
  Keep them at full opacity in `--ink-mute` and just leave them unlinked, or say "No page for this day" in sr-only text.

## 4. The "red letter" colour doesn't read as red, or as different
**Verdict: should fix** · Owner: main session

Holy days use `--accent` (#2C4A6B, navy). In the week strip the other days are `--ink-soft` (#3D4B5C). Navy against
slate-navy has a 1.03:1 luminance difference and almost the same hue, so nobody can see it. In the month list the
comparison is navy against `--ink` (1.53:1), also navy. Only the ✠ tells a holy day apart. That meets 1.4.1, but the
design intent is missed, and the code comment ("in the rubric colour") is wrong. There is no rubric token. Either add
one, a red that keeps 4.5:1 on `--paper` and `--paper-deep`, or reuse `--season-feast` (#5A3020, 9.84:1 on paper,
clearly warm against navy). Put it on `/design`. Apply it to the date number, the ✠ and the holy-day name in both
the strip and the month.

## 5. The week strip's ✠ and • are unexplained on /today and day pages
**Verdict: should fix** · Owner: main session

Only the month page has a legend. On `/today` (10 Dec) the dot under Tue 8 (*Conception of the Blessed Virgin Mary*)
has no explanation, and a cold reader can't tell it is a remembrance. Either add a one-line key under the strip
("✠ holy day · • remembered"), or link the "All of December" kicker to the month's legend. The key is better.

## 6. Month page: tap targets, duplicate links and hidden affordance
**Verdict: should fix** · Owner: main session

At 390 on `/today/january`, the holy-day and Sunday name links are 25px tall and the author links are 21px. This
fails the project's 44px rule. WCAG 2.5.8 passes only on spacing: Basil and Gregory on 2 Jan are about 24px apart.
- A row with a named day has **two links to the same day page**: the number ("Friday 1 January") and the name ("The
  Circumcision of Christ"). Keyboard and screen-reader users meet about 50 stops before "Other months".
- On a plain weekday the only link is the number. It has no underline or colour change, so nothing shows that it can be tapped,
  while named days are underlined. A reader will think plain days have no page.

Fix: make the date and the day's name one block link per row, at least 44px tall, with the whole row as the target. Keep
the author links separate, each given `min-height: 44px` as in `ComingUp`. Give the date a visible cue, such as an
arrow or an underline on hover/focus.

## 7. Month intro promises "a text from the library for each day", which isn't true for the months readers will see first
**Verdict: should fix** · Owner: main session

Picks start on 2027-01-18. `/today/december` (December 2026, live today) has no "Read:" line at all, and January 2027
has none for days 1 to 17. At the other end, January 2028 has days 18 to 31 with no picks and **no links**, with no
explanation. Day pages before 18 Jan 2027 show no pick panel and say nothing either. Fix: make the intro conditional
("…and, from 18 January 2027, a text from the library for each day"). Add a line on the month page when some days
have no page ("Day pages run from 29 November 2026 to 17 January 2028."). Add a one-line note in `DayArticle`
when a day has no pick because picks haven't started.

## 8. Analytics: the week strip and day nav can't be split between /today and day pages
**Verdict: should fix** (before launch: it can't be backfilled) · Owner: main session

`today-open` from the strip and the nav sends `from: today-week-strip` / `today-day-nav` on **both** /today and day
pages. The strip's own "All of January" link sends `from: today-page` or `today-day`, which is the page, not the
component. So one component uses two attribution schemes. The thing /today exists to measure is whether readers
move from /today into the calendar, and that number can't be read: a strip click on /today looks the same as one on
a day page. Pick one scheme. The simplest is to keep `from` as the page surface (`today-page` / `today-day` /
`today-month`, as `today-month-open` already does) and add the component as `state` (`week-strip`, `day-nav`). That needs the CLAUDE.md
row and `from-surfaces.mjs` changed back. Also confirm `today-month-open` and the `date`/`month` properties have rows
in the Notion Events Register. I couldn't check that from here.

## 9. Pick panel says "Cites today's lessons" on day pages
**Verdict: should fix** · Owner: main session

The heading changes to "On this day the church remembers" on day pages, but the pick's reason comes from
`picks-2027.json` unchanged. So `/today/2027-01-25`, read on any other date, says *"Cites today's lessons
(Galatians 1)."* On a day page, swap "today's" for "the day's" (one `replace` in `PickPanel` when
`from !== 'today-page'`), or reword the source strings once.

## 10. Copy on day pages, for a reader arriving cold
**Verdict: consider** · Owner: main session

- "The week after" (the `ComingUp` heading on day pages) reads as "the following week". "The next seven days" is plainer.
- The centre link in the day nav is just "Today", between "← Sun 24" and "Tue 26 →", so it can read as a label for the
  current page. "Back to today" says where it goes.
- "Moves with Easter; falls here in 2027" repeats on eight rows in March. Put it in the legend once and mark the
  rows with a small symbol. "Moved here from 25 March under the 1928 rules" assumes the reader knows the 1928 rules. The
  footer explains them only partly.

## 11. Month page: "Read:" titles are not links
**Verdict: consider** · Owner: main session

The month is a ready-made index of the year's reading, but the picked titles are plain text. Linking each one to its text
(`text-open`, `from: today-month`) would add up to 31 ways into the library per month. It is the editor's call, because it
also adds tab stops (see 6).

## 12. Cache and indexing timing
**Verdict: consider** · Owner: main session

- Day and month pages cache for a week, and `unlisted()` runs at render. A day page first rendered between 11 and 17
  Jan keeps `noindex, nofollow` until it revalidates, up to a week after launch. Low impact, because the sitemap lists only
  `/today`. Once the release is live, a targeted `revalidatePath` on launch day would fix it.
- A month page picks its year at render, so for up to a week after a month turns it can show the year before. The page
  comment already says so. In December 2027 `/today/february` falls back to February 2027 (already past) because
  2028 is out of range. That's acceptable, but the "falls here in 2027" lines will then describe the past.
- The crawl is bounded: 415 day pages and 12 month pages, three small Supabase reads each, with no body. At worst
  a crawler pass is about 430 renders a week. That's fine, but say so in the PR's meter note.
- `/today/2026-12-10` and `/today` render the same day with different canonicals. That's harmless while `/today` moves daily.

## 13. Repeated picks show up on the month page
**Verdict: consider** (data, not this build) · Owner: main session

Laid out as a month, `picks-2027.json` repeats itself visibly. *A Sermon of the Paschal Lamb* is the pick on 28, 30
and 31 March and on 3 and 5 April. *Family Duty* and the Cyril lectures recur within weeks. On /today this was hidden,
because only one day showed. Worth a pass on the picks before launch, now that the month page makes them a list.

---

Not checked: the Notion Events Register (no access from here), and how the pages look on a real phone.

---

## Re-check (10 Dec 2026, fixes only)

**Overall: ship.** All nine fixes hold on the production build at 390 (Playwright a11y snapshots, measured boxes, computed
colours, the beacon intercepted and aborted). `month.test.ts` passes, and so do `npm run lint`, `check:motion` and the
`from-surfaces` test. No regression stops the launch. There are two small follow-ups below. Scratch script: `/tmp/qa-re/re.cjs`.

| # | Finding | Status | Evidence |
|---|---|---|---|
| 1 | Easter Day, Whitsunday, Trinity Sunday not holy days | **Resolved** | `GREAT_SUNDAYS` in `month.ts`, and the test asserts 2027-03-28 is `red`. `/today/march` row 28 and `/today/may` rows 16 and 23 render in `--season-feast` with ✠. On `/today/2027-03-28` the strip's Sun 28 is `rgb(90,48,32)` with its cross. |
| 2 | Strip names, current day lost, label in name | **Resolved** | The a11y tree on `/today/2027-01-25` reads `listitem: Mon 25 , The Conversion of Saint Paul , the day shown` and `link "Sun 24 , The Sunday called Septuagesima…"`. Every name starts with the visible text, and `aria-current="date"` is on the `<li>`. |
| 3a | Current-day caption contrast | **Resolved** | "Mon" in the current cell is `--ink-soft` on `--paper-deep`, 7.16:1. |
| 3b | Out-of-range days at 0.5 opacity | **Resolved** | On `/today/2028-01-17`, days 18–22 have opacity 1 and the number is `--ink-mute` (4.85:1 on paper). They are not linked, and their names are still read out. |
| 4 | Holy-day colour indistinct | **Resolved** | `--season-feast` #5A3020 gives 9.84:1 on `--paper` and 8.99:1 on `--paper-deep` (the current cell on a holy day), so it passes AA for text at every size used. Against `--ink` the luminance ratio is only 1.25, so the difference rests on hue (warm brown against navy) plus the ✠. That meets 1.4.1 because the cross carries the meaning. It is no longer invisible, but it is brown rather than red. Fine as the site's own colour, and the month footer says so. |
| 5 | Unexplained ✠ and • | **Resolved** | Key line under the strip: "✠ holy day · • remembered in the calendar". It is `aria-hidden`, which is right because the marks themselves are hidden and the names are spoken. |
| 6 | Month tap targets, duplicate links, hidden affordance | **Resolved** | 0 of 34–36 links under 44px on `/today/january`, `march`, `may` and `december` at 390. There is one link per day. Plain days now read "Psalms and lessons". Author links are separate, each with min-height 44. No sideways scroll (scrollWidth 390). Names are long but begin with the visible text, e.g. `link "28 Sun Easter Day Moves with Easter; falls here in 2027"`. That is acceptable. |
| 7 | Month intro over-promises | **Partial** | The intro drops the pick clause on `/today/december`, and January and December carry the "from 18 January 2027" footnote. **Not done:** the earlier review also asked for a line in `DayArticle` when a day has no pick yet. `/today/2026-12-10` still shows no pick panel and says nothing about it. Low impact. A one-line note, or leaving it as is, is the editor's call. |
| 8 | Analytics attribution | **Resolved** | On the wire: strip on a day page `today-open {from: today-day, state: week-strip, date: 2027-01-24}`. Strip on /today `{from: today-page, state: week-strip, date: 2026-12-06}`. Prev/next `{from: today-day, state: day-nav, date}`. "Today" `{from: today-day, state: day-nav}`. Month `{from: today-month, date}`. Pick `text-open {from: today-day, text}`. `window.umami` was an object in every run. CLAUDE.md (`from`, `date`, `month`, `state` rows) and `from-surfaces.mjs` agree. The Events Register in Notion is still unchecked from here. |
| 9 | "today's lessons" on day pages | **Resolved** | `/today/2027-01-25` reads "Cites the day's lessons (Galatians 1)". /today keeps the original wording. |

**Regressions (looked for three, found one minor):**
- *Should fix, low impact:* the new whole-row hover in the month and the strip fills `--paper-deep`. Under the hover, the `--ink-mute`
  weekday caption ("Sun", "Fri") at `--text-sm` falls to **4.43:1**. Pointer users only, and only while hovered. Swapping the
  caption to `--ink-soft` on hover, or using a lighter hover ground, clears it. Owner: main session.
- Contrast of `--season-feast` text on both grounds: passes (above).
- Link names on the month page now that a whole row is one link: pass. There is one stop per day, and each name contains the
  visible label (2.5.3).
- Tap targets: pass. Strip cells are 49×75 at 390, and month rows, author links and nav links are all at least 44px tall.
