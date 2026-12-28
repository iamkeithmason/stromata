Overall verdict: `fix`

# Collection navigation at the end of a text, 28 Dec 2026

Reviewer-only mode, so every owner is the main session. **What was reviewed:** the uncommitted working tree on `claude/project-thread-uqbcgg` at 00:00 to 00:05 UTC (`CollectionNext.tsx`, `lib/collections/place.ts`, and the edits to `ContinueExploring.tsx` and `app/texts/[slug]/page.tsx`). HEAD was `aaff695`, the merge of PR #334, which is a different change. The top entries of `design/questions.md` and `CHANGELOG.md` were also about other work, so the brief was taken from the review request and code comments.

How: the running dev server, Playwright, eight texts at 390 and 1440 in light and dark (32 loads), plus keyboard, sheet and longest-title passes.

## Introduced by this change

1. **Fail: the main link is nearly unreadable in the dark theme.** `--accent` (#2C4A6B) has no dark value, so on #16130F it measures 2.03:1 against the 4.5:1 needed (WCAG 1.4.3). It affects "Read on →", "All N parts →" and "Return to Treatises →" at both widths, on all seven collection texts tested. `CollectionNext.tsx`, every `color: 'var(--accent)'`. The links this replaces used `--ink` and `--ink-mute`, which flip. Fix: a token that flips, or a dark value for `--accent` in `globals.css`, which also fixes finding 4.
2. **Fail: the record is missing.** No `design/questions.md` entry, no CHANGELOG entry, and no commit. The questions entry must cover collisions: the return poll and the interest test run on text pages from 21 Dec to 17 Jan, and this changes what sits directly above the poll. Either hold the release until after 17 Jan or record that the overlap is accepted.
3. **Pass with fixes: `text-end` is documented for one event only.** `CLAUDE.md` describes it as the "Also in print" block on `print-edition-click`. It is now also `collection-open`, and `collection-nav` gains a `text` property. Update the vocabulary row; the Events Register in Notion was not checked.

## Predates this change

4. **Fail: the same colour in the phone sheet.** "All N parts →", Home and Library (`ReaderNav.tsx:491`, `:511`, `:512`) use `--accent` on dark `--vellum`: 1.85:1, calculated from the tokens.
5. **Pass, note:** one-line "Read next" picks are 43px tall at 390, 1px under the house 44px and well over the AA minimum of 24px. This change improved them by making the links block-level.

## Checked and passing

- **States:** first, middle, last, one-part, no collection and also-in-print all render the right block. The lead is full size only when there is no next part.
- **Hero and sheet:** "Part 1 of 6 ▾" and "Part 20 of 36 ▾" are right; the sheet's next, previous and "Part N of M" match the page; Escape returns focus to the trigger.
- **Layout:** no sideways scroll in any load. The longest published title (204 characters) wraps cleanly as both next and previous at 390.
- **Tap targets:** every link in the new block is at least 44px tall.
- **Keyboard:** order is next, previous, all parts, then picks. The focus ring shows, at 3.29:1 in dark (3:1 needed). The cover is hidden from screen readers, so the title is read once.
- **Light contrast:** nothing under 4.5:1 in the block or the picks.
- **Labels:** across the 59 published collections, first-to-second shortened titles all read as titles. None has more than one author, so dropping the neighbour's author name loses nothing today.
- **Ways in:** previous, next and collection links all remain, and the collection is now linked from every part, not only the last. An unknown slug returns 404.
- **Copy:** plain, and no em dashes seen in the new strings.

## Not settled

- One hydration error on the Great Didactic chapter XVII page (1440, dark), once in six desktop loads across two runs; four repeat loads were clean. Cause not found, and not tested on the old code.
- A text in both a collection and a Reading was not tested; two gold-kicker leads could stack there.
- Failed database reads were checked in code only: they fall back to no cover, or to the one-part link.

## After the review (main session)

- 1 and 4: `--accent` and `--accent-hover` now have dark values in `globals.css`.
- 2 and 3: questions, CHANGELOG and vocabulary entries added; the release was to be held until after 17 Jan; Keith chose on 28 Dec to merge at once.
- Hydration error: not seen in 12 dark desktop page loads of a production build, 4 of them this chapter.
- Re-check of the fixes only (28 Dec): 1 to 4 resolved, dark accent 9.05:1 on `--paper` and 8.26:1 on `--vellum`. Its two record gaps (the hold in CHANGELOG, the last-part event in CLAUDE.md) are filled.
