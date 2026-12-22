fix

# QA review: quotes in the /today "From the library" panel (22 Dec 2026)

Reviewer-only mode: every owner below is "main session". Nothing was edited.

**Scope:** the uncommitted change in `app/today/{PickPanel,DayArticle,load}.tsx|ts`, the new
`lib/liturgical/bcp1662/quotes.{json,ts,test.ts}`, and the CLAUDE.md and CHANGELOG rows that go with it.

**What I ran:** `tsx --test lib/liturgical/bcp1662/quotes.test.ts` (4/4 pass), `tsc --noEmit` (clean),
`next lint` on the changed files (clean), `npm run check:em-dashes` (clean). I read the two draft screenshots
(`/mnt/project-files/quotes/today-draft/today-{phone,desktop}.png`). I profiled all 613 quotes in
`quotes.json` with a script and checked them against `picks-2027.json`. I spot-checked 15 quotes against
`texts.body` in Supabase, choosing the suspect ones: whitespace, markdown and footnote markers were
normalised in SQL, and only booleans and 12-character context came back. All 15 were found verbatim, and
all 15 texts are published. I did **not** run a local `next dev` build or watch the Umami beacon myself. The
wire claim in the CHANGELOG is the builder's.

There is no `design/ux/`, no `design/ui/spec.md` and no `design/evidence/`, so I derived the states myself.

---

## Findings, by impact

### 1. Some quotes end mid-sentence with no ellipsis. Verdict: should fix

The brief says an ellipsis marks every cut, and `displayQuote` only adds one when `endsMid` is set. Three
quotes stop inside a sentence without `endsMid`. I confirmed each against the body:

| slug | rank | body continues with |
|---|---|---|
| `a-manual-of-prayers-for-the-use-of-the-scholars-of-winchester-college` | 2 | `; for if the…` |
| `on-the-resurrection-martyr` | 4 | `; and second…` |
| `pastoral-rule-gregory-part-2` | 4 | ` .` (the sentence does end, but the quote drops its full stop) |

The first two need `endsMid: true`. The third needs its full stop back, or `endsMid`. A test could catch
this whole class: a quote with no terminal punctuation must have `endsMid`, and one that starts in lower
case must have `startsMid`. Today that test would fail on exactly these three.

### 2. Keble's verse loses its line breaks, and one quote doubles its quotation marks. Verdict: should fix

All five `the-christian-year-advent` quotes are verse run together on one line. The capitals stranded in
mid-line show it: "…to-morrow “Crucify,” The changeful burden…", "…draws not nigh For all our gazing; but
the soul, That upward looks…". The panel then shows them as prose.

Rank 1 also starts and ends with the source's own curly quotes, so the page renders
`““Hosanna” now, …cry.”`, with two opening marks side by side. That is the first quote this text shows,
on 14 Jul 2027.

Fix: keep line breaks in verse quotes (`\n` in the JSON, rendered with `<br>` or `white-space: pre-line`) or
mark them with " / ". Skip the decorative marks when a quote already starts with a quotation mark, or pick
another rank-1. Lesser cases with inner straight quotes inside the curly marks: `confession` rank 1 and
`salvation-by-faith` rank 3. They read fine, but they are not consistent. Other verse texts in the year's
picks should get the same check. I found only Keble by this heuristic.

### 3. Gaps in the rank numbers distort the `quote` analytics value. Verdict: should fix

Eight texts have gaps in their ranks, because quotes were removed without renumbering. Examples:
`revelations-of-divine-love-prologue` [2,3,4,5], `catechetical-oration` [1,2,3,5],
`open-letter-christian-nobility-ch3-proposals` [1,3,4,5], and four `de-ecclesia-the-church-hus-*` chapters.
`quoteFor` rotates by sorted position, which is right. But `data-umami-event-quote` sends the stored
`rank`, so:

- the first showing of Julian's prologue reports `quote: "2"`
- the vocabulary row in CLAUDE.md says "integer rank, `1` first"
- "rank 1 against the rest" stops meaning "first showing against later ones" for these texts

Renumber the ranks 1..n in the JSON (simplest), or send the position. Add a test that ranks run 1..n with
no gaps.

### 4. The longest quotes swamp the panel on a phone. Verdict: should fix

At 390px the quote is set in `--text-prose` italic at 1.55 leading, about 35 characters a line. The draft
quote (`family-duty` rank 1, 238 characters) already takes 7 lines, roughly 220 CSS px (phone screenshot).
Measured across the file: median 134 characters, 90th percentile 235, maximum 381
(`catechetical-lecture-vi` rank 3, three rhetorical questions). That is about 11 lines (~340px) beneath the
label, title, why line and 120px portrait row, so the panel runs well past one 844px screen. Several rank-1s
are long too, which matters most because rank 1 is what 55 single-showing texts ever show:
`commentary-matthew-book-11-origen` 363 and `an-exact-exposition…-book-iv` 350.

Recommend a ceiling of about 240 characters. Drop or trim longer quotes with an ellipsis, as the rules
already allow, or skip them in rotation. Enforce the ceiling in the "well formed" test. Desktop holds even
the longest comfortably (46ch measure, `--text-xl`).

### 5. Screen readers can't tell the quote from editorial copy. Verdict: should fix (low)

The whole plaque is one `<Link>` (by design, so there is one `text-open`). Its accessible name is therefore
the label, title, why line, the whole quote and "Read for the day Begin reading →". Screen readers flatten
a `<blockquote>` inside a link, so its role isn't announced. Then the curly marks are `aria-hidden`
(right: they are decorative), and with them goes the only cue that these are the author's words and not the
site's. Add visually hidden text before the quote, such as "From the text:".

- **`cite`/attribution:** none is needed. The title, and the author's name beside the portrait, sit in the
  same link, and a `cite` attribute has no URL to give that the link doesn't already.
- **Link length:** the quote makes the link name longer (up to about 380 extra characters). This was already
  true of the summary, so I am not marking it as a regression.

### 6. The analytics change isn't fully recorded. Verdict: should fix

- **What's right:** `from` stays unconditional. `quote` is attached only when a quote exists, and React drops
  an `undefined` attribute. CLAUDE.md gains the vocabulary row.
- **Events Register:** CLAUDE.md requires a row in the Notion Events Register for a new property. I can't
  confirm one was added (subagents have no Notion access).
- **Sweep:** `scripts/verify-analytics.mjs` has no row for the /today panel at all, so the `quote` property
  is protected by nothing. Consider adding a `today-day` `text-open` row that expects `from`, `text` and
  `quote`.
- **Unverified:** I did not watch the beacon myself.

### 7. The intake answers aren't logged. Verdict: should fix (process)

`design/questions.md` has no entry for this build. The CHANGELOG cites Keith's ask (10 Dec) and approval
(22 Dec), but the CLAUDE.md "ask first" rule wants the build-changing answers logged:

- quotes in place of summaries rather than beside them
- rotation per text, not per reader
- the `quote` property
- no collision with the 21 Dec–17 Jan tests, since /today is unlisted until 18 Jan

### 8. Contrast. Verdict: fine (improves on the summary)

Computed with `--on-dark` (paper at 0.95 alpha) over each season ground:

| ground | ratio |
|---|---|
| advent/lent `#4A3F6B` | 7.72 |
| feast `#5A3020` | 9.05 |
| trinitytide `#3F5A43` | 6.25 |
| eastertide `#7A6020` | 4.92 |

All pass AA for normal text. The summary it replaces used `--on-dark-body`, which is **4.48 on Eastertide**:
just under AA. So the quote is a small gain in that season.

The decorative marks in `--on-dark-gold` are aria-hidden and exempt. They are 3.63 on Eastertide.

*Pre-existing, outside this change:* the "Begin reading" CTA in `--on-dark-gold` is also 3.63 on
Eastertide. It passes only where it counts as large text (desktop `--text-xl`). On the phone it uses
`--text-prose`, so check whether that counts as large.

### 9. Reading order and layout. Verdict: fine

- **DOM order:** label, title, why line, portrait plus the phone CTA, then the quote, then the desktop-only
  CTA. The visual order at both widths matches the DOM.
- **Focus:** there is one focus stop, so no focus-order issue.
- **Phone:** "Begin reading" before the quote is acceptable, because the whole panel is the link, so
  tapping the quote opens the text too.
- **Hidden copies:** the CTA that is hidden at each width is `display: none`, so it is not read twice.
- **Overflow:** quotes have no URLs or long unbroken tokens, so nothing scrolls sideways.
- **Tap target:** the whole plaque.
- **Motion:** no new motion.
- **Markup:** `<hr>` and `<blockquote>` inside `<a>` are valid (transparent content model, nothing
  interactive inside).

### 10. Rotation logic. Verdict: fine

- **Date comparison:** `quoteFor` counts earlier showings by string comparison, which is safe for
  `YYYY-MM-DD`.
- **Rank order:** it sorts by rank, so the JSON's order doesn't matter, and it wraps with modulo.
- **Coverage:** `picks-2027.json` has 365 dates and no duplicates. 16 texts are shown more often than they
  have quotes and wrap: `a-short-rule-of-life` 20 showings for 5 quotes, `family-duty` 10 for 5. Each line
  then recurs every 5th showing, which is acceptable.
- **Days before launch:** day pages before 18 Jan 2027 have no pick, so `quoteFor` is never called.
- **Fallback:** `SHOWINGS.get(slug) ?? [d.date]` covers a slug missing from the map.
- **Caching:** the result is deterministic per date, so pages stay cacheable.

Not a bug, but a reader who visits every day during a run of one text sees a new line each day. That seems
to be the intent.

### 11. Caching and data flow. Verdict: fine

- **No dynamic data:** `quotes.json` (123 KB) is imported only by server code (`load.ts`, `quotes.ts`).
  `DayArticle` imports the type only. No `cookies`, `headers`, `searchParams` or `/api` fetch was added, and
  `revalidate` is unchanged.
- **Client payload:** /today's client `TodayView` gets only the four window days' quotes. Each `DayQuote`
  carries `text` and `display`, nearly the same string twice. This is trivial; you could pass `display`
  alone.

### 12. Tokens, copy, house style. Verdict: fine

- **Colours:** all colours are `var(--…)` tokens, and lint is clean.
- **Em dashes:** the em-dash check is clean. Em dashes inside quotes (16 of them) belong to the source texts,
  so they are out of scope.
- **Brackets:** square-bracket insertions such as `[a Christian]` and `[petition]` are the translators' and
  are fine.
- **Comment:** the PickPanel comment above the grid still says "then the summary". That is cosmetic.

### 13. The test file. Verdict: pass with fixes

- **What it covers:** the ellipsis rule, the rotation with unsorted ranks and showings and the wrap, the null
  case, and the file's shape. All are sound.
- **The coverage check:** `deepEqual(missing, ['the-stromata-book-iii'])` is deliberately brittle. That is
  good: a change to the picks forces a decision.
- **Missing checks, each tied to a finding above:**
  - ranks run 1..n (#3)
  - `endsMid`/`startsMid` agree with the quote's punctuation and capitals (#1)
  - a length ceiling (#4)
  - no leading or trailing quotation mark when the page adds its own (#2)
- **Verbatim claim:** nothing in the repo re-checks the "word for word" claim if a body is later edited (for
  example by paragraph breaks or translator notes). A small script against bodies, run before a release,
  would guard it. My 15-quote spot check passed.

---

## Summary

The feature does what the brief asks. Rotation, caching, tokens, contrast and the analytics attribute are
sound. The problems are in the data and the rules around it: three missing ellipses, Keble's verse flattened
with doubled quotation marks, gaps in the ranks that skew the `quote` property, and a 381-character
maximum that swamps the phone panel. Small changes cover them: add an sr-only "From the text:", log the
answers in `design/questions.md`, and add a Register row and a sweep row. Fix the data before launch on
18 Jan; none of it blocks merging to `main`.
