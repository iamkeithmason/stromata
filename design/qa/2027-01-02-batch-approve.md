fix

# QA: Approve together in the review queue (2 Jan 2027)

## Re-check (same day, findings below only)

Same build and limits, at 390px, writes mocked. One regression blocks; two findings are partial.

| # | Finding | Status | Evidence |
|---|---|---|---|
| 1 | Errors off screen | **Partial** | Approve: error 84px below the button. Publish: in the bar. But a failed Hold from the open list puts its error at y 14,437, far below the press, while the draft quietly returns. Show it by the row, or at the top of the panel and move focus there |
| 2 | Unsaved words count as ready | **Resolved** | Stays at 36 while typing and after a failed save, 37 once saved. See the regression for the reverse case |
| 3 | Skipped drafts mislead | **Resolved** | "None were approved", a true reason, and "Reload to see them" |
| 4 | Held drafts not findable | **Resolved** | "Held (3)" lists each title with a link |
| 5 | Keyboard focus lost | **Partial** | Hold goes to the next row, Approve to the result, Undo to the heading, Publish to its result. A failed Approve still drops focus to the page body, because the button is disabled while saving |
| 6 | Raw publish error | **Resolved** | Plain words for a 504 on the first or second group, and says some may be live |
| 7 | 404 after publishing everything | **Resolved** (by code) | "Review queue" is always offered; Reload is hidden when every draft was published |
| 8 | Minor items | **Resolved** | Card link lands on its card (198px). Progress wording, AI copy, AI matching and Undo's skipped list checked in code or on screen |

**Regression (fail): an edit that cannot be saved is now swept.** On a ready draft, type a summary over 160 characters. It
is never saved, and its own Approve is disabled, but "Approve 36 of 43" still covers it: the request included it and the
card turned to "Approved". The older saved summary would be published in place of the words on screen. Readiness should
need both the saved and the on-screen words to pass, and leave out a draft with unsaved changes. Owner: main session.

No other regressions found.

Reviewed on a local build with writes mocked, at 390px and once at 1440px. True Christianity used made-up summaries.
Owner of every item: main session.

## First review: issues, by impact

1. **Fail. Errors appear off screen.** When "Approve 36 of 43" or Publish fails, the message renders at the top of the
   page (`ReviewClient.tsx:114`), about 1,000px above the view at 390px. The button just returns to normal. Show the
   error beside the button that failed.
2. **Fail. Unsaved words count as ready.** `onEdit` counts a typed summary at once, before its 0.9s autosave. Two results:
   pressing Approve straight after typing sends the approval before the save, so the server would skip that draft; and
   when the save failed, the button still rose from 36 to 37. Count an edit only once it is saved.
3. **Fail. Skipped drafts mislead.** With every draft skipped, the panel said "Approved 0 together", gave "they changed
   since this page loaded" (untrue in case 2), and still offered "Approve 36 of 43". It never says to reload.
4. **Fail. Held drafts cannot be found from the panel.** Hold removes a draft from the list and only raises "2 held".
   There is no title or link, so undoing a mistaken Hold means paging through the cards. List held drafts like "Left out".
5. **Fail (WCAG 2.4.3). Keyboard focus is lost.** After Hold, Approve and Undo, focus falls to the page body, because the
   pressed control disappears. Hold repeated down a list restarts from the top each time. Move focus to the next row, the
   result message, or the heading. The publish result loses focus too.
6. **Pass with fixes. Raw error on a publish timeout.** A 504 page shows "Unexpected token '<' ... is not valid JSON Reload,
   then publish again". Use plain words and a full stop. If the first group times out, some texts may already be live,
   so that message should also say to reload.
7. **Pass with fixes. "Reload the queue" after publishing everything should reach a 404.** From the code, not run: the
   page calls `notFound()` at zero drafts. It predates this change, but publishing a whole collection makes it the normal
   ending. Link to `/admin/review` instead.
8. **Minor.**
   - A card link opened in a new tab or reloaded (`?page=1#card-...`) is overridden by the resume scroll where no batch is
     offered (Libri Carolini: target 2,038px down).
   - "Published 20 of 36..." counts refused texts as published.
   - Undo drops the server's skipped list without saying so.
   - "None can be approved together yet" is wrong for AI translations, which never can be.
   - `isAiTranslation` matches only "AI model", "AI translation" and "machine translat". It catches all three live AI
     drafts today; a note worded "translated with Claude" would pass.

## First review: passes

- One press covers 36 of 43, St Francis 19 of 20, Libri Carolini none; standalone texts have no panel.
- The server re-runs the same plan, and is stricter than a single approve, whose route checks no content.
- Hold after approve, Undo and paging keep correct counts; page 2 shows its approved cards.
- A partial publish reports what landed. `publish-text.ts` is unchanged.
- No sideways scroll at 390px. Left-out links reach the right card across pages. No em dashes in the new copy.
- No evidence is quoted, and no public page or analytics event changes.

Not proven live: no collection has 100 drafts now (the largest is 43), and 100 of 125 drafts have no summary
(94 in collections, 6 standalone; the first version of this review said 97, which was wrong). Real writes
were not tested.

## After the re-check (main session, not the reviewer)

The three open points were fixed and run in a browser at 390px with writes mocked: a draft with unsaved or over-long
words leaves the sweep ("Has changes that are not saved yet") and returns once the words are saved or put back; a
failed Hold and a failed Approve both move focus to the error, in view.
