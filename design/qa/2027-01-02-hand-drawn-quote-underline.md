fix

# QA review: the hand-drawn gold underline on quotable passages (2 Jan 2027)

No must fixes. Five should fixes, the first two small changes in `app/components/QuoteInk.tsx`. Reviewer-only mode,
so every owner is "main session". The release hold until 18 Jan is already decided and is not reopened here.

**Scope:** the uncommitted change on top of `7263a94`: `app/components/QuoteInk.tsx`, `lib/reader/quote-ink.ts` and its
test, `app/globals.css`, `app/texts/[slug]/page.tsx`, `app/design/page.tsx`.

**What I ran:** the dev server in Chromium at 390 and 1440, on *Address to Young Men* (prose), *Psychomachia* (verse
and italics) and *Against Marcion* II (footnotes, Scripture references). For alignment I compared every stroke with
the boxes of the marked words. The unit tests (5 of 5), `tsc`, lint, `check:motion` and `check:em-dashes` all pass.

**Not checked:** Safari and Firefox, a real phone, a real screen reader, mymind's video itself, and the `next build`
route table. I did not find a live marked passage inside a blockquote, so I tested one by wrapping a marked paragraph
in a blockquote in the browser. I opened three of the 160 marked texts in the browser.

## Findings, by impact

### 1. A passage in the bottom fifth of the screen on arrival loses its underline. Verdict: should fix

The cached page shows the plain band. When the script starts, a passage whose first line is below 80% of the screen
is set to `waiting`, and the band is removed for the whole text at once. So a reader sees the gold, then sees it
vanish, and it only returns if they scroll.

Evidence, 390x707, with the page opened so the first passage sits at 597px (the 80% line is 566px): band visible at
2,591 to 2,638ms, then `no band`, stroke `waiting:hidden` at 2,951ms. Without scrolling it stays unmarked: at 390x844 a
passage at 740px was still hidden after 2.5 seconds. Reloads with a restored scroll position and links to a
section can land this way.

**Fix:** in the setup loop, treat anything already on screen as drawn: compare with `window.innerHeight`, not
`window.innerHeight * 0.8`. The observer's 20% margin can stay as it is for passages reached by scrolling.

### 2. A passage whose first line is off the top stays unmarked while its other lines are on screen. Verdict: should fix

Only `marks[0]` is observed. In verse, or wherever italics or a note split the passage, that is a single word or line.
A reader who jumps down and then comes back up sees the rest of the passage with no underline until its first
piece appears.

Evidence, Psychomachia at 390, passage 2, reached from the foot of the page: lines at 21px and 54px on screen, all
strokes `waiting` after 2.5 seconds.

**Fix:** observe every mark of a waiting quote and start on whichever arrives first, then unobserve them all. If the
first line is already above the screen, go straight to `drawn`.

### 3. In forced colours (Windows High Contrast) the mark is lost. Verdict: should fix

The browser paints a solid plate behind the words, which covers the stroke. What is left is a few gold slivers at the
line ends, which look like a rendering fault (1440 render with forced colours on). The plain band is covered too, so
the loss is not new, but the slivers are.

**Fix:** in `@media (forced-colors: active)`, hide `.quote-ink` and give `mark.quote-mark` a real
`text-decoration: underline`.

### 4. The tail of a long passage is drawn below the fold. Verdict: should fix, or accept it knowingly

The whole passage is drawn on one clock, at most 1.6 seconds, started by its first line at 80% of the screen. At
390x844 only about five lines fit below that point. The eight-line passage in *Address to Young Men* therefore
draws its last lines off screen, and they are dry when the reader gets there. 198 of the 778 passages are over 185
characters, roughly more than five lines on a phone. The brief says "line by line as the passage scrolls into view".

**Fix if wanted:** observe lines rather than passages, and let each line start when it is both on screen and its turn.
Accepting it is reasonable, since less movement is also quieter. Put the choice to Keith in one line.

### 5. The record is missing. Verdict: should fix

- `CHANGELOG.md` has no entry in the diff. CLAUDE.md asks for one in the same PR.
- `design/questions.md` has no entry for this build. The 22 Dec entry records a soft gold underline with no
  motion. Add Keith's 2 Jan request and the defaults taken (random per visit, drawn once, still under reduced motion).
- `--dur-ink` and `--dur-dry` are not on `/design`, where the other motion tokens are listed.

### 6. Alignment. Verdict: fine

Every marked line had a stroke under it, and no stroke was left over, in all of these:

| Case | Strokes / word boxes at 390 | at 1440 |
|---|---|---|
| Prose | 29 / 29 | 17 / 17 |
| Verse with italics and turned-over lines | 17 / 44 | 14 / 42 |
| Footnotes and Scripture references | 29 / 32 | 20 / 24 |

Strokes are fewer than boxes where pieces share a line, which is the intent. The join under an italic word or a note
number is unbroken. A blockquote wrapped in live also realigned (28 / 28).

### 7. Text size, width, rotation. Verdict: fine

S, M, L and XL (18 to 26px), narrow, normal and wide, and 390x844 to 844x390 and back mid-stroke all realigned with
none missing. A change mid-stroke finishes the stroke and does not replay it. Nothing scrolls sideways.

### 8. Dark theme and contrast. Verdict: fine

Measured on the wet ink, the worst case: body text is 10.3:1 in light and 6.2:1 in dark, against a 4.5:1 minimum. The
resting stroke matches the approved band. The stroke itself is faint against the page (1.5:1 wet in light). It is
decoration over text that reads the same without it, and the key for screen readers is unchanged.

### 9. Reduced motion, no script, print. Verdict: fine

- **Reduced motion:** all 29 strokes are present and still from the start.
- **No script:** the plain band stays.
- **Print:** no band and no ink. Back on screen, passages already seen are not redrawn.

### 10. Arriving at #quote-3. Verdict: fine

At both widths the passage lands 88px from the top, clear of the header, already underlined. Passages below it still
wait their turn.

### 11. Scripture tooltips and the isolated layer. Verdict: fine

At 1440 the five popovers I opened were fully on top at every point sampled, and two of two at 390 (the other three
references I picked there did not open from a scripted focus; I did not trace why). Nothing positioned and visible sits
just after the text to cover a popover. The footnote sheet still opens above the page.

### 12. Does the motion distract? Verdict: fine

It reads as quiet. Each passage draws once per visit, and the three texts I opened have five passages each. One line
moves at a time, and the wet tone settles within about 3 seconds in all. That is under the 5 second limit in WCAG
2.2.2. It stays an underline below the letters, not a highlighter block. In dense verse, two passages close together
can draw at the same moment. That is acceptable.

### 13. Safety of the text. Verdict: fine

The strokes sit in a separate `aria-hidden` layer outside the article, with no pointer events. No ink element is
inside the text, so selection, copying and the accessible text are unchanged. If drawing throws, the plain band returns.
