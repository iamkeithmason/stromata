fix

# QA review: Scripture chapter reader with citation gloss (10 Dec 2026)

Card: "Scripture chapter reader with citation gloss", direction "Text and gloss". This review was done in
reviewer-only mode, so the **main session** owns every fix. I edited no source files.

**Scope:** the uncommitted diff (`app/scripture/[ref]/{page,ChapterReader,BackToText}.tsx`,
`app/components/ScriptureRef.tsx`, the "Scripture chapter reader" block in `app/globals.css`,
`lib/scripture/{chapters,gloss,usfm}.ts` plus the test, `scripts/build-rv-data.ts` and `lib/scripture/data/rv.json`).
There is no `design/ux/` and no intake entry in `design/questions.md` for this card, so I worked out the states
myself.

**What I ran:**
- `next dev` on :3100 against live data, with Playwright at 390 and 1440 (scripts and shots are in `/tmp/qa/`).
- A curl sweep of 13 URLs: Matthew 3:16, Matthew 5, Matthew 17, Matthew 29, Matthew 3:99, Psalm 3, Psalm 23,
  Psalm 119, Romans 13:11-14, Wisdom 3, Obadiah 1, Jude 1, Foo 3 and Genesis 0.
- A wire check: I clicked a gloss link and caught and aborted the Umami request.
- `next lint` (clean), `tsc --noEmit` (clean), `check:motion` (pass), `check:em-dashes` (pass),
  `chapters.test.ts` (14/14), and `lib/cache` + `lib/supabase` tests (32/32).
- I did **not** run `next build`, so the route table (● vs ƒ) is unconfirmed. The main session should read it
  before the PR, as CLAUDE.md requires.

**Overall:** the core works. The chapter renders, the target verse is marked, its gloss is open, and the canonical
for a verse URL points at the chapter (`/scripture/Matthew%203`). The tooltip records the text it came from, the
back link appears, and `text-open` reaches the wire as `{from: "scripture-page", text: <slug>}`. Nothing in the
code reads searchParams, cookies or headers. The phone width does not scroll sideways (scrollWidth 390).

Three things need fixing before this ships:
- an AA contrast failure on the highlighted verse;
- a summary that disagrees with the list under it;
- a back link that goes stale.

The rest are should-fix or fine.

---

## Must fix

### 1. Text on the `--highlight` ground fails AA contrast
**Verdict: must fix** · Owner: main session
**Where:** `app/globals.css:1697` (`.chapter-verse.is-target`) together with `:1708` (`.chapter-verse-num`, `--gold-ink`), `:1747` (`.chapter-gloss-cited`, `--ink-mute`) and `:1761` (`.chapter-gloss-span`, `--ink-mute`).

Contrast against `--highlight` #F4E4A9, measured:

| Token | On `--highlight` | On `--paper` |
|---|---|---|
| `--ink-mute` #61697A | **4.34:1** | 4.85:1 |
| `--gold-ink` #8A5F1E | **4.42:1** | 4.95:1 |
| `--ink-soft` | 7.00:1 | – |
| `--ink` | 11.03:1 | – |

The highlighted verse's numeral (0.8rem) fails 1.4.3. So do the "Cited by" label and the "(vv. 13–17)" span (0.875rem). You can see them in `/tmp/qa/landed-phone.png` and `/tmp/qa/m3-desktop.png`.

**Fix:** inside `.is-target` / `:target`, switch those three to `--ink-soft`, or use a darker gold. If a new token is
needed, add it to `:root` only.

### 2. The open gloss's summary names fewer texts than the list under it
**Verdict: must fix** · Owner: main session
**Where:** `app/scripture/[ref]/ChapterReader.tsx:94` builds the summary from `starts`. Line 97 builds the list from `covers`.

On Matthew 3:15 the summary reads "Cited by Ignatius of Antioch, John of Damascus", but the list also holds
Tertullian, *On Baptism* (vv. 13–17). Every closed gloss inside a range has the same mismatch: on Matthew 3:17 the
summary says "Cyril of Jerusalem" and the list adds Tertullian. A reader who trusts the summary misses texts, and
the "and N more" count is wrong.

**Fix:** build the summary and the list from the same set. Either summarise `covers`, or list only `starts` in a
closed gloss and `covers` only in the target's open one.

### 3. "Back to <text>" goes stale and shows on pages the reader did not reach from that text
**Verdict: must fix** · Owner: main session
**Where:** `app/scripture/[ref]/BackToText.tsx:19-21` and `app/components/ScriptureRef.tsx:24-34`.

The key is never cleared and never matched to the page it was set for. In the run, I followed a tooltip from
*On Baptism* to Acts 8:26. I then loaded `/scripture/Psalm%2023` directly, and it still offered "← Back to On
Baptism". Any later arrival in the same tab gets the same wrong link: from /scripture, from search, from /today,
or from the prev/next links.

**Fix:** store the destination path with the text (for example `{href, title, to: '/scripture/…'}`) and show the
link only when `location.pathname` matches `to`. Keep it on prev/next only if you choose to, on purpose.

---

## Should fix

### 4. A verse range in the URL highlights only its first verse
**Verdict: should fix** · Owner: main session
**Where:** `lib/scripture/parse.ts:103` drops the range end. `ChapterReader.tsx` (`isTarget = v.n === targetVerse`) and `page.tsx:252` follow from that.

Tooltip references are often ranges. In the run, `/scripture/Acts%208%3A26-40#v26` highlights v26 alone.
`/scripture/Romans%2013%3A11-14` highlights v11 alone, and its foot heading reads "Every text citing Romans 13:11"
when the reader asked for 11–14.

**Fix:** carry `verseEnd` through, mark every verse in the span, and label the foot list with the range.

### 5. A verse URL without `#vN` lands at the top of the chapter, not at the verse
**Verdict: should fix** · Owner: main session

The /scripture index has 12 links, all verse URLs without a fragment (`app/scripture/page.tsx:82`), unchanged
from before. /today's lesson links, the search box and outside links also arrive without one.

Take the index link for Matthew 11:27: the highlighted verse is about 27 verses down, and the first screen on a
phone shows the heading and verse 1. That fails the mobile-first rule "the first screen shows what the reader came
for".

**Fix:** use `chapterHref()` on the index links. For arrivals with no fragment, either have a small client effect
scroll `.is-target` into view, or put a "Go to verse 27" skip link in the header.

### 6. The back link is out of view on arrival, and it shifts the page after hydration
**Verdict: should fix** · Owner: main session
**Where:** `ChapterReader.tsx:47`.

The browser scrolls to `#v26` first. `BackToText` then mounts at the top of the article (44px plus 0.75rem),
which pushes the target verse down about 56px after the scroll. That is a layout shift, and the target came to
rest at y=184 rather than about 96. The back link also sits above the fold, so a reader who came for one verse
never sees it.

**Fix:** reserve its height, or render it as a slim sticky bar or beside the target verse.

### 7. The poetry layout puts a gap after the verse number and wraps lines under the number
**Verdict: should fix** · Owner: main session
**Where:** `app/globals.css:1716-1717`.

The first `.chapter-line` is set `display: inline` but keeps `padding-left: 1.5em` and `text-indent: -1.5em`. The
result is a 1.5em gap after the number, and wrapped text that returns to the left edge under the numeral.
Psalm 23:3–6 at 1440 shows it (`/tmp/qa/ps23-desktop.png`). Prose verses do not have the problem.

**Fix:** reset `padding-left` on the inline first line, and give the `<p>` the hanging indent so wrapped poetry
clears the numeral.

### 8. The verse number's `aria-label` sits on a plain `<span>`
**Verdict: should fix** · Owner: main session
**Where:** `ChapterReader.tsx:85`.

ARIA 1.2 prohibits `aria-label` on the generic role, and screen readers ignore it or apply it unevenly, so most
will just read "16".

**Fix:** use visually hidden text, for example `<span className="sr-only">Verse </span>16`, and drop the
`aria-label`.

Two related points, both fine but worth knowing:
- `<ol>` with `list-style: none` loses list semantics in Safari/VoiceOver. Add `role="list"` to `<ol>` at line 72
  if you want the "list, 17 items" announcement.
- `<p>` plus `<details>` inside `<li>` is valid. `<summary>` with `display: block` keeps its button and expanded
  semantics.

### 9. The highlighted verse is marked by colour alone
**Verdict: should fix** · Owner: main session

`.is-target` is a pale fill (1.12:1 against paper) plus a 2px `--gold` bar (2.38:1). Neither reaches 3:1, and
nothing in the DOM says "this is the verse you followed".

**Fix:** add `aria-current="true"` to the target `li`, and a visually hidden or small visible cue such as "The
verse you followed". Optionally use `--gold-ink` for the bar.

### 10. Tap targets on phone gloss links are under the house 44px
**Verdict: should fix** · Owner: main session
**Where:** `.chapter-gloss-link`, `app/globals.css:1750`.

Measured at 390:
- a one-line gloss link is **32px** tall (two-line links are 53px);
- the summary is 45px, nav links 44px and the back link 44px, all fine;
- the whole-chapter links are 40px, but they are inline in a sentence, so the exemption covers them.

32px passes WCAG 2.5.8 (24px) but misses CLAUDE.md's 44px phone checklist.

**Fix:** set `min-height: 44px` with flex centring, or pad to 44px.

### 11. "Psalms 23" as the heading
**Verdict: should fix (copy)** · Owner: main session

The h1, the prev/next links ("← Psalms 22") and the foot heading all say "Psalms N". A single psalm is "Psalm 23".
The label comes from the existing `bookName`, but the chapter reader now makes it the page's headline.

**Fix:** use a singular form for Ps in `referenceLabel` for chapter labels.

### 12. The gloss and the foot list send the same `from` value
**Verdict: should fix (Keith's call)** · Owner: main session

Both send `text-open` with `from=scripture-page`, as the brief asked, so Umami cannot tell a margin-gloss click
from a foot-list click. That is the one question this layout raises. Under the vocabulary rule a new surface (for
example `scripture-gloss`) needs a row in CLAUDE.md, in `scripts/lib/from-surfaces.mjs` and in the Events
Register, so ask Keith before changing it.

On the wire, verified locally: `text-open {from: "scripture-page", text: "catechetical-lecture-xvii"}` and
`scripture-lookup-view {from: "scripture-lookup", osis: "Matt.3.16"}`. Production sweeps are run from Keith's
laptop.

### 13. Search moved from the top to the very foot of chapter pages
**Verdict: should fix** · Owner: main session
**Where:** `page.tsx:330`.

The search is still reachable. But on Matthew 5 at 390 it now sits below about 10,700px of chapter and list.
Previously it was under the heading.

**Fix:** put a compact search or "Go to a reference" link in the header, or say why it moved. Per CLAUDE.md,
moving a way in deserves a line to Keith.

---

## Fine, with notes

### 14. Matthew 5 (43 texts): long, but it holds up
**Verdict: fine** · Owner: main session

Matthew 5 has 48 verses, 37 glosses (all closed), 123 gloss links and 166 `text-open` links on the page.

- **Phone:** 10,715px tall. The chapter ends at about 8,190px, and the 37 closed summaries add about 1,650px of
  it. The verse text stays readable.
- **Desktop:** 5,454px. The margin keeps it tidy (`/tmp/shots/matt5-desktop.png`).
- **HTML:** 77 KB without scripts.

The foot list then repeats all 43 texts in about 2,500px of phone height. Consider collapsing the foot list
behind a `<details>` on chapter pages where the gloss is present. This is optional.

### 15. Caching
**Verdict: fine** · Owner: main session

- The page reads only `params`.
- `generateStaticParams` returns `[]`, with `revalidate = 86400` matching `CACHE_SECONDS`.
- `BackToText` reads sessionStorage in an effect, and there is no `/api` fetch.
- The cache tests pass.

One extra Supabase query per render (chapter refs), with narrow columns and no `body`.

Not checked: the `next build` route table. Confirm ● before the PR.

### 16. The 5.5 MB RV bundle is "server-only" by comment, not by guard
**Verdict: should fix (low)** · Owner: main session
**Where:** `lib/scripture/chapters.ts:1`.

Today only server files import it (`page.tsx`, plus a type-only import in `ChapterReader.tsx`). But nothing stops
a future client import from shipping 5.5 MB to the browser.

`import 'server-only'` would guard it. The package is installed, but it would break `tsx --test`, which is likely
why `verses.ts` does not use it either. A cheap alternative is a source-scan test that refuses
`lib/scripture/chapters` in any `'use client'` file's import graph.

The JSON is also bundled into the scripture route's function, so every cold start parses it. That is acceptable,
but worth knowing for the CPU budget.

### 17. `ScriptureRef` imports a constant from a route folder
**Verdict: should fix (low)** · Owner: main session
**Where:** `app/components/ScriptureRef.tsx:3`.

`import { BACK_KEY } from '@/app/scripture/[ref]/BackToText'` couples a shared reader component to a route's
client file.

**Fix:** move `BACK_KEY` and its shape to `lib/scripture/back.ts`. Fix this together with finding 3.

### 18. Edge cases that work
**Verdict: fine**

- **Chapter or verse past the end** (Matthew 29, Matthew 3:99, Genesis 0): the parser rejects them and the page
  shows the existing "We couldn't read a verse reference" state.
  - That state is still HTTP 200, self-canonical and has no `noindex`, so it is a soft 404. This is not a
    regression, but it is worth a `notFound()` or `robots: noindex` some time.
- **Psalm titles:** these render ("A Psalm of David.", and Psalm 3's full title), and the verse numbering stays
  English.
  - Psalm 119's acrostic headings (ALEPH and so on) are not in the bundle. That is fine.
- **Verses the RV omits:** Matthew 17:21 and 18:11 are skipped cleanly (26 verses). No empty verses anywhere in
  the bundle.
- **Target covered only by a range:** the gloss shows for the target (`showGloss` uses `covers`). Matthew 3:16
  with Tertullian 13–17 is correct, apart from finding 2.
- **Single-chapter books** (Obadiah, Jude): the nav renders two empty spans under a rule. Harmless.
- **Head count vs foot count:** they agree (Matthew 5: 43 and 43).
- **Copy:** no em dashes in strings (check passes), and "Read in context →" is clearer than "Cited elsewhere →".
  - Some chapter openings keep the source's capitals ("I MADE a covenant", Job 31:1; Proverbs 13:1). Optional:
    lower-case the first word in `build-rv-data.ts`.
- **Tokens and motion:**
  - The new CSS uses tokens only, and hovers are inside `(hover: hover) and (pointer: fine)`.
  - Transitions are colour and transform at `--dur-state`. The global reduced-motion rule drops the chevron
    rotation and keeps the background fade.
  - Links use the browser's default focus ring (visible). The summary has its own `--gold-ink` outline (4.4:1 on
    highlight, above the 3:1 non-text threshold).
- **Reachability:** the /scripture index has 12 links, the same before and after. Verse URLs still resolve
  (200), now canonical to the chapter. The sitemap lists only `/scripture`, so it does not conflict with the new
  canonicals.
- **Intake:** there is no entry for this card in `design/questions.md`. CLAUDE.md asks for intake questions to be
  logged before a substantial UI build, so add the answers Keith gave on 10 Dec ("Text and gloss", RV) there.
