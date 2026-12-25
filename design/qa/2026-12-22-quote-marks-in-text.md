fix

# QA review: the gold underline on quotable passages in text pages (22 Dec 2026)

Reviewer-only mode, so every owner below is "main session". The only file I wrote is this one. A scratch
render script was created under `scripts/` and deleted again before this review was written.

**Scope:** the uncommitted change to `app/components/MarkdownBody.tsx`, `app/texts/[slug]/page.tsx`,
`app/globals.css` and `app/design/page.tsx`; the new files `lib/markdown/rehype-quote-marks.{ts,test.ts}` and
`lib/reader/quote-marks.json`; and the two typo corrections in `lib/liturgical/bcp1662/quotes.json`.

**What I ran:**
- `tsx --test lib/markdown/rehype-quote-marks.test.ts`: 6 of 6 pass.
- `tsc --noEmit`: clean.
- `next lint` on the changed TS/TSX files: clean.
- `npm run check:em-dashes`: clean.
- `npm run check:motion`: clean.
- I rendered `MarkdownBody` to static HTML through the real plugin chain with seven synthetic cases: verse with
  hard breaks, a footnote inside a passage, a scripture reference inside a passage, word boundaries, overlapping
  quotes, a repeated phrase, and an opening quotation mark.
- I read the three light and dark screenshots.
- I computed contrast for the band in both themes.
- In Supabase I checked the two `quotes.json` corrections against `texts.body`, reading positions and short
  context only.

I did **not** run `next dev`, `next build` or a 390px screenshot pass myself. I did not re-check that all 778
quotes match. That claim is the builder's.

There is still no `design/ux/`, `design/ui/spec.md` or `design/evidence/`, and `design/questions.md` has no
entry for this build.

---

## Findings, by impact

### 1. It changes every text page during the interest test and return poll. Verdict: must fix (Keith's call)

`design/questions.md` records that the fake doors (`feature-interest`: "Save this text", "Follow a reading plan")
and the return poll (`answer: saving | …`) run on text pages **21 Dec 2026 to 17 Jan 2027**. Today is 22 Dec,
so both are running now. The next Monday release would put gold marks into the middle of that window.

A visible "someone marked the good lines" treatment is exactly the kind of change that can move both measures:
- clicks on "Save this text" and the `saving` poll answer;
- `passage-copy`, which the 2 Dec CHANGELOG entry calls "a signal for highlights and saved passages".

The /today build kept text pages untouched for the same reason ("Leave text pages alone", Keith, 4 Dec).

**Fix:** ask Keith before this reaches `release`. Either hold it until after 17 Jan, or log his explicit OK and
the ship date in `design/questions.md` so the test readout can split before and after. While you are in that
file, add the missing intake entry for this build. CLAUDE.md's "Design work: ask first" asks for one.

### 2. Nothing tells a reader what the gold marks mean. Verdict: should fix

No copy on the page explains the band. A sighted reader on a site with no highlight feature may take it for:
- another reader's highlights;
- a search hit;
- a rendering fault.

Screen readers expose `<mark>`, and NVDA and JAWS say "highlighted" or "mark" by default. They say it **once per
piece**: a passage through three verse lines, or around an italic word, is announced as three or four separate
highlights, still with no reason given.

`<mark>` is the right element (HTML: "relevance in another context"), and the meaning is not carried by colour
alone, so WCAG 1.4.1 passes. But 1.3.1 and 3.3.2 are only met in spirit if the meaning is written down somewhere.

**Fix:** when a text has quotes, add one short line near the top of the text, for example "Lines underlined
in gold are the editor's picks", in house style with no em dash. Point the marks at it with `aria-describedby`
(one shared id), or give it a visually hidden twin. Never put words inside the `<mark>`.

### 3. A translator's note inside a passage breaks the match, silently. Verdict: should fix

`skip()` in `rehype-quote-marks.ts` skips the note *marker* (`sup`, `dataNoteRef`). It does **not** skip the note
*body*, which `rehypeNotes` places inline straight after the marker as `span[dataNote]` (rehype-notes.ts
l.134–139). The note's words therefore sit inside the flat text between the passage's words.

I confirmed this with a render. Body `the word of God abideth[^1] for ever and is sure.` with that quote gave
**no mark at all**.

Today every quote matches, so nothing is broken yet. But `backfill-translator-notes.mjs` is waiting to put
NPNF/ANF notes back into published bodies, and the paragraph-break and chrome-strip tools also edit bodies. Any
of them can make a passage stop matching. Nothing would notice: the plugin skips a miss by design, and no test
compares `quote-marks.json` with the bodies.

The same blind spot means a quote's words could also be matched *inside* a note's text.

**Fix:**
- Add `p.dataNote !== undefined` to `skip()`, with a test.
- Add a cheap guard, such as a script or the existing review step, that reports any quote no longer found in its
  body. Run it after any body-editing script.

### 4. The same quotes are kept in two files. Verdict: should fix

`lib/reader/quote-marks.json` (778 quotes) and `lib/liturgical/bcp1662/quotes.json` (/today) hold the same
passages separately. This diff already had to make the same two typo fixes in both. The next correction will be
made in one file and not the other, and then the /today line and the marked line will differ.

**Fix:** generate one from the other, or keep one source with a `polemical`/`today` flag. At minimum, add a test
that every /today quote with a text in `quote-marks.json` is present there word for word.

### 5. Matches are not held to word boundaries. Verdict: should fix (cheap)

`findQuote` joins the quote's words with `[^\p{L}\p{N}]*` and has no anchor at either end. A passage can therefore
start inside a longer word, or end inside one. The render confirmed that the pattern also lets two words run
together with nothing between them.

With 778 long, verbatim quotes the real risk is small, and five quotes are under eight words: "Evil is
impatience of good." for example. But the fix costs one line.

**Fix:** wrap the pattern in `(?<![\p{L}\p{N}])` … `(?![\p{L}\p{N}])` and use `+` rather than `*` between words.
Where a separator really can be empty (a word split by a removed marker), handle that explicitly, or keep `*`
only there.

### 6. /today cannot link to the marked line. Verdict: should fix (or log as a follow-up)

The header comment says the marks are there "so a reader who meets a line on /today … can find it again". But a
mark has no `id`, and /today's link opens the top of the text. In a long text the reader still has to scroll
through the whole thing to find it.

`data-quote` is the index in this file's per-slug array, which is not the /today `rank` the `quote` analytics
property carries.

**Fix:**
- Put an `id` on the first piece of each passage, for example `quote-<rank>`, and link /today to it.
- Then `data-quote`, the /today rank and the anchor all mean the same thing.

Analytics are unaffected: a fragment does not change `text-open`'s properties.

### 7. The Keble screenshot shows the opening quotation mark outside the band. Verdict: fine (screenshot out of date)

In `the-christian-year-advent-phone.png` the band starts at "Hosanna", not at the “ before it. I rendered the real
body excerpt (hard-broken verse lines) through the current plugin chain, and the “ **is** inside the `<mark>`. So
the screenshot predates the fix. Re-shoot before it goes in a PR.

### 8. Contrast and look. Verdict: fine

Text over the band keeps far more than AA contrast:

| Ground | Text | Text on band | Text on page |
|---|---|---|---|
| light, `--paper` | `#1E2D3D`, α 0.26 | 10.0:1 | 12.3:1 |
| dark, `--paper` | `#E6E0D2`, α 0.24 | 9.4:1 | 14.1:1 |
| dark `--vellum` | | 8.5:1 | |

At the old 0.34 the dark band read 7.6:1, and it sat heavily on descenders, as `family-duty-phone-dark.png` shows.
Lowering it to 0.24 was right.

The band against the page is only 1.2:1 (light) and 1.5:1 (dark). That is acceptable for a non-essential cue
under 1.4.11, but it is another reason the meaning (finding 2) must not depend on seeing the band.

The token is used correctly:
- `--quote-mark` is in `:root` and in the reader-dark block, which is right because it sits on the page ground,
  not on its own dark ground.
- It is on `/design` as a live swatch.
- There are no raw colours in `style`.
- `color: inherit` overrides the UA's black `mark` text, so dark theme is safe.
- `box-decoration-break: clone` keeps wrapped lines tidy.

### 9. Footnotes, scripture refs, verse and overlap. Verdict: fine, with finding 3 aside

- **Scripture references:** a passage that runs through a scripture reference gets a `mark` *inside* the
  `scripture-ref` span and another after it. The popover, its `role="button"` and keyboard focus are untouched.
- **Verse:** verse lines get one `mark` each, inside `.verse-line`, so no line is split or reparented.
- **Footnote markers:** these stay outside the marks.
- **Overlap:** the first quote wins and a later overlapping one is dropped. A repeated phrase is marked only at
  its first occurrence. Both are sensible, but undocumented: add a sentence to the header comment.
- **The historical text:** across all seven render cases the concatenated text was unchanged. Only elements are
  added.

### 10. Caching, bundle and print. Verdict: fine

- **Caching:** `quote-marks.json` is imported by the server component `app/texts/[slug]/page.tsx`, and only the
  slug's array is passed down. `MarkdownBody` has no `'use client'`, and no client component imports it.
  `NoteSheet` and `ReaderSettings` only mention it in comments. Neither the JSON nor the plugin reaches the
  browser. No dynamic API was added, and the page keeps its `revalidate` and `generateStaticParams`.
- **Not checked:** I did not run `next build` to read the route table. Confirm ● for `/texts/[slug]` in the PR,
  as CLAUDE.md asks.
- **Print:** the `@media print` rule removes the band. That is fine.
- **Reduced motion:** nothing animates.
- **390px:** no layout change; the band is a background, so nothing reflows or scrolls sideways.

### 11. The two typo fixes in `bcp1662/quotes.json`. Verdict: fine

Both now match the published bodies:
- `de-ecclesia-the-church-hus-03-…`: the body has "threshing-floor as the dove" and no "fioor".
- `open-letter-christian-nobility-ch1-three-walls`: the body reads "no authority in the Church save for
  edification".

### 12. Housekeeping. Verdict: should fix

- **CHANGELOG:** there is no entry in the diff. A code change carries one in the same PR. Add one, with
  `Card: none` (or the card's exact title) on the PR's first line.
- **Before release:** add a `Before release:` line if Keith's decision on finding 1 is a date.
