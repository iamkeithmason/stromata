ship

# Browse menu, /themes, /traditions, /eras (STR-213): QA review, 2 Jan 2027

Reviewed on a local dev server with live data at 320, 390, 700, 1024 and 1440px, by keyboard, and over a text page (light, dark, scrolled). The look, the flows and the counts hold up. Issue 1 should be fixed before merge. Issues 2 to 5 are small and worth doing in the same pass. Owner for all: main session.

## Issues, in order of severity

1. **Fail. The five Browse links are not in any page's HTML.** `BrowseMenu.tsx` and `MobileNav.tsx` render their links only after a click. `curl` of `/`, `/about` and the Pliny text finds 0 links to `/themes`, `/traditions`, `/eras`, `/locations` and `/scripture`. Before, `SiteHeader` on `origin/main` carried one plain `/locations` link on every page, so Locations has lost its site-wide link, and the three new pages have no plain inbound link (only the sitemap and `llms.txt`). Crawlers and readers without JavaScript cannot get to them. `design/questions.md` approves moving Locations into Browse, not dropping its link. Fix: always render the desktop panel and hide it with the `hidden` attribute when closed, which also makes `aria-controls` point at something real. Recount with `curl`.

2. **Pass with fixes. The phone menu loses or hides keyboard focus.** At 390px: (a) Escape with focus on a menu link drops focus to `<body>`; the desktop menu returns it to its button. (b) Tabbing past About leaves the menu open, and focus lands on "The Interior Life" at y=257, under a menu that reaches y=505 (WCAG 2.2 2.4.11, Focus Not Obscured). Both behaviours predate this change, but the menu is now about twice as tall. Fix: give `MobileNav` the focus return and close-on-leave that `BrowseMenu` has.

3. **Pass with fixes. Counts can go stale when an author is edited.** Tradition and era counts come from the author's record, but `authorPaths` in `lib/authors/revalidate.ts` refreshes `/`, `/authors`, the author page and their texts, not `/traditions` or `/eras`. Moving an author to another tradition or era leaves the indexes wrong for up to a week. Found by reading the code; no save was made. Fix: add both paths, with a test.

4. **Pass with fixes. The analytics sweep can go green on two new events without checking them.** `verify-analytics.mjs --only=tradition-click` runs nothing, prints "0 passed, 0 failed" and does not fail. The "navigation links" suite does not list `tradition-click` or `era-click`, though its checks include them. Fix: add both to the suite's event list, then run it. Seen on the wire in this review: `browse-open` from the desktop menu, and `theme-click` from `/themes`. For `tradition-click`, `era-click` and the phone `browse-open`, only the attributes on the clicked link were confirmed.

5. **Pass with fixes. "Choose a door, then a subject" is untrue on desktop.** From 1024px up the five doors are decoration and do nothing when clicked. Fix: drop the sentence at that width, or use words true at every width, such as "Five rooms of the library, and the subjects in each."

6. **Pass with fixes, for Keith's reading of the tradition lines.**
   - Roman Catholic reads "The Latin West, from Anselm to Chesterton." STR-268 adds a tradition called Latin West, so the two will collide on this page.
   - Eastern Orthodox promises "the Greek and Slavic East", but all 4 texts are by John of Damascus.
   - Oriental Orthodox names Coptic, Armenian and Ethiopian churches; its 4 texts are by Ephrem, Jacob of Serugh and Al Kindy.

7. **Pass, note only. Some tradition colours look the same.** Oriental Orthodox (#3A2E20) and Roman Catholic (#3D2E20) cannot be told apart, and Eastern Orthodox and Methodist are nearly as close. The name is always beside the colour, so nothing is lost, but the line "Each takes the colour its books wear" draws attention to it. The colours predate this work.

8. **Pass, note only. The work is not committed.** `git log origin/main..HEAD` is empty; all changes are in the working tree, and six paths (the new pages, components and `lib/browse/`) are untracked. Add them explicitly.

## What passed

- **Brief:** 47 themes, 12 traditions and 9 eras are listed, matching the sitemap exactly. With JavaScript, each is two page visits from any public page (the click that opens the menu is extra). The `/design` pages have no site header.
- **Counts:** the index matched the detail page on all five checked: Modern 68, Methodist 4, Patristic 335, Hospitality 4, Prayer 101.
- **Missing pages:** unknown theme, tradition and era addresses return 404. `/traditions/byzantine` redirects (308) to `/traditions/imperial`.
- **Layout:** no sideways scroll at any width tested. The panel stays on screen from 645 to 1440px. The phone menu fits at 390x844 and 320x568, and is capped to the screen held sideways. It reads correctly over the text page, scrolled and in dark theme.
- **Desktop keyboard:** logical order, visible focus, Enter opens, Escape closes and returns focus, and leaving or clicking outside closes.
- **Accessibility:** no link in the three pages' main content is under 44px at 390px; menu rows are 48 to 52px. Lowest text contrast measured in light theme 4.77:1. Dark theme was checked by eye only.
- **Checks:** lint, types, em dashes, motion, and 39 related tests pass. `next build` was not run, so the cached-route table still needs confirming for the PR.
- **Privacy:** there is no `design/evidence/`, and nothing quotes it.
- **Timing:** merge only after the 18 January retention review, as `design/questions.md` says.

# Re-check, 2 Jan 2027

Verdict: **ship** (the first line said `fix` before this re-check), held until after the 18 January retention review. Only the fixes were re-checked, on a production build with live data, at 390 and 1440px. No regressions found.

1. **Resolved.** `/`, `/about` and the Pliny text each carry one plain link to all five Browse pages in their HTML. The closed panel is `hidden`: not visible, and Tab goes from Browse straight to About. It opens as before.
2. **Resolved.** At 390px, Escape from a menu link returns focus to the menu button, and tabbing past About closes the menu, so the focused link is in view.
3. **Resolved.** `authorPaths` now includes `/traditions` and `/eras`, and its tests pass. Checked in code and tests; no author was saved.
4. **Resolved.** Both events are on the suite's list. `tradition-click` and `era-click` from the indexes were seen on the wire (sweep: 11 passed, 0 failed, 0 skipped). `browse-open` from the phone menu is still confirmed by its attributes only. Separately, `--only` with a name no suite lists would still run nothing and exit clean; that predates this work.
5. **Resolved.** The line now reads "The library in five rooms, with the number of texts on each subject.", which is true at every width.
6. **Resolved.** The Roman Catholic line no longer says "Latin West", Eastern Orthodox names John of Damascus, and Oriental Orthodox leads with the Syriac fathers. The wording is still Keith's to approve.
7. **Unchanged, note only.** The look-alike tradition colours predate this work.
8. **Still open.** The work is not committed, and the new files are still untracked.

The three index pages are served from the page cache (`x-nextjs-cache: HIT`, one week). Types, em dashes and motion checks pass; lint was not re-run.
