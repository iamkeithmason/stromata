fix

# QA review: /today lessons reader (part 4), 10 Dec 2026

Reviewer-only mode. I checked the production build at localhost:3000 with curl and Playwright (390 and 1440 wide, keyboard, script off), and read the source. Files: `app/today/[slug]/lessons/page.tsx`, `app/today/LessonsReader.tsx`, `app/today/LessonMarks.tsx`, `lib/liturgical/bcp1662/passages.ts`, `app/today/DayArticle.tsx`.

The build does what the brief and the part 4 answers in `design/questions.md` ask for: RV text, the readings in office order, ticks kept in localStorage, noindex, its own page per day, and the three events. Five fixes are needed before ship. None of them is structural.

## Issues, by impact

### 1. Ticked readings in the step list fail text contrast. Verdict: fail
- `LessonMarks.tsx` sets a read item to `color: var(--ink-mute)` (#61697A) on the list panel's `var(--paper-deep)` (#EDE6D6). That gives **4.43:1**. The text is body-size serif, so it needs 4.5:1 (WCAG 1.4.3). The same token on `--paper` passes (4.85), so the panel ground is what causes the failure.
- Fix: use `var(--ink-soft)` (7.16:1). The ✓ already marks the item as read, so the colour change doesn't need to carry that.
- Owner: main session.

### 2. Long lessons come out as one unbroken paragraph. Verdict: pass with fixes (follow-up acceptable)
- `rv.json` has 1,954 `paras` entries, which is only the first verse of each chapter (Isa.49.1, Acts.26.1, Gal.1.1, Ps.119.1). So every prose lesson renders as one `<p>`. Longest blocks: Easter (2027-03-28) has 878 words, 2027-06-10 has 884, 2026-11-29 has 749, and 25 Jan has 562 (Acts 26:1–20). Keith's own threshold for a wall of text is 800 words (CLAUDE.md, paragraph breaks). The RV was printed in paragraphs, so the bundle has lost them. They were not absent in the original.
- Psalm 119 also loses its stanza divisions (Aleph, Beth…), so 40 verses run on as one block.
- The `/scripture` chapter reader reads the same data, so this is a data issue (`lib/scripture/usfm.ts` / the eBible source), not a bug in this page. Either re-derive the paragraph marks, or ship and log a card. Say which in the PR.
- Owner: main session.

### 3. The "Mark as read" button changes its name and its pressed state at the same time. Verdict: pass with fixes
- `StepDone` toggles `aria-pressed` while its label changes from "Mark as read, on to the first lesson" to "✓ Read". A screen reader then hears "check mark Read, toggle button, pressed": the state is given twice, and the name no longer says what pressing does. ARIA guidance for toggle buttons is a stable name with `aria-pressed`, or no `aria-pressed` and a name that changes (for example "Mark as unread").
- Pick one. The simplest fix: when done, drop `aria-pressed` and use `aria-label="Read. Mark as unread"`, keeping the ✓ visible with `aria-hidden`.
- Everything else in the flow works. Pressing Enter on the button moves focus to the next reading's `<h2 tabindex=-1>`, which shows a visible ring when reached by keyboard. Tab from there goes to that reading's button. The live region reads "1 of 6 read" through to "All read…". `aria-current="step"` moves to the first unread reading and is removed once all six are read. Reduced motion switches the scroll to `auto`.
- Owner: main session.

### 4. `lessons-complete` fires again on every unmark and re-mark. Verdict: pass with fixes
- In Playwright I marked all six (1 event), then unmarked and re-marked the last reading. That sent a **second** `lessons-complete {date:"2027-01-25"}`. The analytics section of CLAUDE.md says it "fires once when a reader marks the last of a day's six readings". Repeats will inflate completions, and the event can't be cleaned up after it has been sent.
- Fix: keep a sent flag per date in the same localStorage record (or in sessionStorage), and only track the first time.
- Owner: main session.

### 5. The focus ring on "Mark as read" is too faint. Verdict: pass with fixes
- The button uses `focus-visible:outline-[color:var(--gold)]`. `--gold` on `--paper` is **2.38:1**, below the 3:1 that non-text contrast asks of a focus indicator (1.4.11). Two other files use the same pattern, so this is a house issue, but this page adds a new instance.
- Fix: use `--gold-ink` or `--accent` for the outline here.
- Owner: main session.

### 6. Copy. Verdict: pass with fixes (small)
- "All read. Thank you for reading with the Prayer Book today." Any day's page can be read on another day: 28 Aug's page read in December still says "today". Fix: "All six read. Thank you for reading with the Prayer Book."
- "The table also allows Exodus 14 in its place." Readers won't know what "the table" is, and the alternative can't be read on the page. Fix: "The Prayer Book also allows Exodus 14 instead." If it's cheap, link it to `/scripture/...`.
- With script off, the intro still says "Mark each one as you finish it; this browser remembers where you are", but no buttons render. Either render that sentence inside the client component, or word it so it holds either way.
- No em dashes: `check:em-dashes` is clean, and the ranges use en dashes.
- Owner: main session.

### 7. Smaller robustness points. Verdict: pass (fix if convenient)
- `write()` in `LessonMarks.tsx` isn't wrapped in try/catch. If `localStorage.setItem` throws (quota, or storage blocked), the click throws an error and nothing changes. `read()` is already guarded; guard `write()` the same way.
- `write()` keeps the 14 latest date *keys*, not the last fortnight. If a reader has 14 later days stored and then marks an earlier day, that mark is dropped as soon as it's made, and the tick never sticks. This is a rare edge case. Fix by keeping the 14 most recently *written* days, or days within 14 days of now.

### 8. Reading experience. Verdict: pass
- The body is `--text-prose` (20px) on `--reading-measure` (808px). That matches text pages, with line-height 1.6 and no sideways scroll at 390 (scrollWidth 390).
- Psalms set one verse per line, and chapter heads (h3) appear only when a step spans chapters or is psalms. On 2027-08-28, Mark 2:23–3:12 gets "Mark 2" and "Mark 3", and Ezekiel 2 gets no h3. The heading order is h1 > h2 > h3 throughout.
- Verse numbers are 11px `--ink-mute` on `--paper` (4.85:1). They pass but are small; 0.6–0.65em would read better on a phone. Each one carries a hidden "verse N" for screen readers, which makes continuous listening noisy. That's defensible for a lectionary, but worth a deliberate choice.
- "LORD" renders in full capitals, where the RV prints it in small capitals. `font-variant: small-caps` on that word would be closer to the book. Polish only.
- Tap targets: the step links and buttons are at least 44px tall, and "✓ Read" is 92×44.

### 9. Caching, no-script, hydration and page weight. Verdict: pass
- The route is prerendered and cached: `x-nextjs-cache: HIT`, `s-maxage=604800`, and `generateStaticParams` returns `[]`. There's no cookies, headers, searchParams or `/api` fetch. Out-of-range or invalid dates return 404 (2025-01-01, 2027-02-30, `foo`, 2028-01-18), and the edges 2026-11-29 and 2028-01-17 return 200. The page carries `noindex, follow` and a canonical, and the sitemap lists no lessons pages.
- With script off, the page reads straight through: all six readings, no buttons, status "6 readings".
- No hydration warnings in the console (only Hotjar's headless notice). Reloading restores ticks and status from storage.
- Weight: 118–153 KB HTML, 20–27 KB gzipped. About two thirds of that is the RSC payload repeating the verse markup, which is normal for a server component. Acceptable. The RV bundle is not in the client chunk (the lessons page chunk is 4.9 KB and contains no verse text).
- Tests: `passages.test.ts` and the `lib/cache` tests pass under `tsx --test` (19/19). Lint and `check:motion` are clean. Colours in `style` are all tokens.

### 10. Reachability and analytics. Verdict: pass
- A new link was added to /today and to every day page, and nothing was removed. `today-lessons` is in `from-surfaces.mjs` and in the CLAUDE.md vocabulary. A wire check has already confirmed all three events. The Events Register rows in Notion still need adding by the main session; I can't check that from here.

## Re-check, 10 Dec 2026

Overall: **ship**

I checked only the fixes, against the fresh build at localhost:3000: curl on 2027-01-25, 2027-03-28, 2027-06-10 and 2026-11-29, the compiled CSS, the source, and the new 390/1440 screenshots.

1. **Step list contrast: resolved.** Read items use `--ink-soft` (#3D4B5C) on `--paper-deep`, about 7.2:1. The done screenshot confirms it.
2. **Walls of text: resolved.** Each verse is now its own `<p>`. The longest `<p>` on the four worst days is 72 words (2027-06-10). Before the fix, the longest block was 884.
3. **Button name and pressed state: resolved.** `aria-pressed` appears nowhere in the HTML. The name is "Mark as read, on to …", or "Read. Mark as unread" once read, with the ✓ in an `aria-hidden` span.
4. **Repeated lessons-complete: resolved (code read).** `first` requires the date to be missing from `_sent`, and the date is recorded before `track` runs. CLAUDE.md says "once per day per browser". I relied on your Playwright run for the wire check and did not repeat it.
5. **Focus ring: resolved.** The compiled CSS has `outline-color:var(--accent)` on `:focus-visible`. `--accent` (#2C4A6B) on `--paper` is about 8.6:1.
6. **Copy: resolved.** The status reads "All six read. Thank you for reading with the Prayer Book." The alternative line reads "The Prayer Book also allows … instead." (seen on 03-28 and 11-29). The "Mark each one…" sentence is missing from the server HTML and appears after mount. `check:em-dashes` is clean.
7. **Robustness: partial, not blocking.** `write()` now has a try/catch, and the current day is always kept, so a tick on an older day sticks. Two leftovers. First, the comment says "most recently touched", but the others are picked by date order (`.sort().slice(-13)`), not by when they were written. Second, when a completed day is evicted, its `_sent` entry goes too, so if that day is redone later it would fire `lessons-complete` again. That is rare and only happens after the data is already gone. Fix the comment wording if convenient.
8. **Verse numbers: resolved.** They use `--text-sm` with lining numerals and `aria-hidden`, so screen readers no longer announce "verse N". Keeping LORD as it comes in the RV data is an accepted choice.

No regressions seen in the screenshots: no sideways scroll at 390, and the button and step rows are still at least 44px tall.
