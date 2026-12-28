ship (after the re-check below; first verdict: fix)

# Admin console and navigation: QA review, 22 Dec 2026

The brief is met. Three medium issues to fix, four low ones. Owner for all: main session.

Checked at 390px and 1440px on the local server with GET requests only. Empty, alert, long-title and failed-query states
were rendered from a separate copy of the code against a mock database. No `design/ux/`, `design/ui/spec.md` or
`design/evidence/` exists, so states were derived from the code. The production build was not run.

## Issues, by impact

1. **Fail, medium: a failed live-status check shows published works as drafts.** `resolveLiveStatuses`
   (`lib/pipeline/liveStatus.ts`) ignores the `error` on its three queries, so each work becomes `unknown`, and
   `lib/pipeline/lanes.ts` puts `unknown` in "In Drafts". Mocked with one published work: normally "0 In Drafts,
   1 Published"; with those queries failing, "1 In Drafts, 0 Published" and no warning. On live data that would move
   most of the 158 published works. The flaw predates this change, but the Overview now headlines these counts and the
   changelog says a failed count is never shown as zero. Fix: throw on a query error (the Overview already catches it),
   and check `/admin/pipeline` and `/admin/sourcer`, which call the same function without a catch.

2. **Fail, medium: "In Drafts" and "Published" in the funnel lead to closed lanes.** `/admin/pipeline#lane-drafts` and
   `#lane-published` scroll to a closed `<details>` (`open: false` at 390px, 512px and 596px down the screen), so
   nothing the link promised is visible. `OPEN_BY_DEFAULT` in `app/admin/pipeline/LaneView.tsx` leaves both out.
   Fix: open the lane named in the hash. Sending "In Drafts" to `/admin/review` would also save a step.

3. **Fail, medium: two "Skip to content" links, and the first goes nowhere.** `app/layout.tsx:33` already renders one to
   `#main-content`; the admin has no such id (0 matches). The new link in `app/admin/layout.tsx` is second, so the first
   Tab stop on every admin page is dead (WCAG 2.4.1 is met only by the second). Fix: name the admin wrapper
   `main-content` and remove the added link.

4. **Pass with fixes, low: weak focus ring in the dark header.** "Stromata Admin", "Disable" and "Sign out" get the gold
   ring, `rgb(138, 95, 30)` on stone-800, 2.7:1 against the 3:1 minimum (WCAG 1.4.11). The new tabs use white and pass.
   The fault is older, but the bar was edited here. Fix: the same white outline.

5. **Pass with fixes, low: the review queue contradicts itself when its queries fail.** It says "could not be counted" for
   the three proposal rows, then "Nothing to review – everything is published." `app/admin/review/page.tsx` drops the
   `error` on its main query. The drafts half is older; the honest half is new. Fix: show a load error.

6. **Pass with fixes, low: alert titles do not look like links.** In "Needs attention" the text title is plain bold until
   hover, which a phone never shows, beside an underlined "Open author". Fix: underline it, or make it plain text.

7. **Pass with fixes, low: the Overview has no page title.** Its tab reads "The Stromata", the same as the public site and
   most admin pages, while Collections and Review set their own. Fix: `metadata = { title: 'Overview' }`.

## Passed

- **Brief.** Alerts, funnel, next action and the three surfaces are present. Alerts stop at five rows each, then "and N
  more"; the rest is counts. The page is 861px tall at 390px on live data.
- **Two decisions or fewer.** Every index page is a section tab plus one item. On a phone's editing screens the second row
  is hidden, so a sibling page takes the tab first, then the item: still two.
- **Reachability.** All 12 old cards, the collections list, "Add collection" and "Add text" are reachable. The 17 admin
  URLs opened from the navigation and page links returned 200 at 390px with no sideways scroll.
- **States.** Empty, alerts with 12 rows, long titles, everything failed, and success messages all render without
  overflow at both widths. Failed counts are named, apart from issue 1.
- **Counts agree.** "Review 81 drafts" is the queue's 83 less 2 held; introductions (18) and "Begin with" picks (28) match
  their pages.
- **Keyboard and contrast.** Focus follows reading order; tabs and actions show a clear ring. New text measured 4.59:1 or
  better.
- **Targets.** New navigation, action, funnel and filter links are at least 44px high (the "All" filter is 42px wide).
  Older header controls are 16 to 20px high.
- **Intake answers.** All defaults followed. `/admin/analytics` files are untouched and no public page changed.
- **Checks.** `lib/admin` tests 30 of 30, lint, `tsc`, em dashes and motion all pass.

## Not checked

Submitting forms, so the return to `/admin/collections` after saving is read from code only. Screen readers. Behaviour on
Vercel, where the pipeline and Sourcer counts depend on files bundled with the deployment.

## Re-check, 22 Dec 2026

Verdict: ship. All seven fixed. Checked at 390px and 1440px with GET requests only; failure states (1, 5) and the alert
titles (6, no alerts on live data today) were judged from code, not rendered.

1. **Resolved.** All three queries in `resolveLiveStatuses` throw. The Overview shows its "could not be read" line; the
   pipeline and Sourcer pages catch and show a warning. The pipeline's lane counts are still wrong during a failure, but
   the warning above them says so.
2. **Resolved.** Both lanes open and scroll into view from a direct link, the funnel and the lane counts.
3. **Resolved.** One skip link; it moves focus to `#main-content`, and the next Tab lands in the page.
4. **Resolved.** "Stromata Admin", "Disable" and "Sign out" show a 2px white ring.
5. **Resolved.** A load error replaces both the "everything is published" line and the zero counts.
6. **Resolved.** Titles are underlined at rest.
7. **Resolved.** The tab reads "Overview".

The "All" filter is now 44px by 44px. No regressions found.
