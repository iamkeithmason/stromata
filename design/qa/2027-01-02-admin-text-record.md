fix

# Admin text record in five tabs: QA review, 2 Jan 2027

Saving is sound: every old field is present and the whole record is sent. Three medium issues to fix first, five low.
Owner for all: main session.

Checked at 390px on the local server against live data, with every write stubbed and analytics blocked; 320px briefly;
1440px from the existing screenshots. No `design/ux/` or `design/evidence/` exists, so states were derived from the code.

Paths: `EditTextForm.tsx`, `HistoryPanel.tsx` are in `app/admin/texts/[id]/edit/`.

## Issues, by impact

1. **Fail, medium: Back and Sign out drop unsaved work with no warning.** `EditTextForm.tsx:111-128` guards links and
   page unload only. Opened a text from the Library, changed its title, went Back: returned to `/admin/texts`, no
   prompt. Sign out: same, landed on the login page. Back is the usual way out on a phone, and one exit now loses work
   in all five tabs. Fix: guard `popstate` (push a history entry while dirty, confirm, then go back or restore it), and
   have `app/admin/LogoutButton.tsx` ask too.

2. **Fail, medium: keyboard focus hides behind the save bar (WCAG 2.4.11).** Tabbing at 390px, 11 theme checkboxes, the
   read-next sentence and the body editor's four toolbar buttons took focus wholly under the bar (for example, a
   control at 788-832px, clear area ending at 783px), still hidden 0.7s later. `scroll-my-24` (line 19) is not on
   checkboxes, buttons or the Markdown editor, and did not help the read-next box, which has it. Fix:
   `scroll-padding-bottom: 6rem` on `html` for this page. Injected in the browser, it cleared all 16 cases. Allow more
   when an error makes the bar taller.

3. **Fail, medium: saving loses keyboard focus.** After a save, focus was on `<body>`, because Save is disabled while
   saving and when nothing has changed (line 574). A keyboard user who saves and stays starts again from the top of the
   page. Fix: use `aria-disabled` and return early in `handleSubmit`, keeping the button focusable.

4. **Pass with fixes, low: false "Leave without saving?" prompts.** With unsaved changes, the skip link and a footnote
   link in the body preview both prompt, though neither leaves the page (line 115). Fix: ignore links to a hash on the
   same page.

5. **Pass with fixes, low: an empty body in Preview is not caught.** The required textarea is not rendered in Preview
   (`app/components/MarkdownEditor.tsx:150`), so the save is sent and the server answers only "Required fields
   missing.", with no tab opened. Fix: check `v.body` in `showFirstProblem`, open Content and show Write.

6. **Pass with fixes, low: the History panel cannot be reached by Tab when it has no links.** It held no focusable
   element and has no `tabindex`. Fix: `tabIndex={0}` on that panel.

7. **Pass with fixes, low: size and contrast.** The theme count "(4/6)" is stone-400 on stone-50, about 2.4:1 (line 372);
   use `hint`. Against the 44px house rule at 390px: inputs are 42px, selects 40px, the editor's Write, Preview, note
   and guide buttons 16 to 33px (the editor buttons are older). WCAG's own 24px minimum is missed in height only by the
   16px guide button. Fix: `min-h-11` on `input` and on the editor buttons below `sm`.

8. **Pass with fixes, low: the tabs overflow at 320px (WCAG 1.4.10).** The tab row is 347px wide with no
   markers and 373px with them, so the whole page scrolls sideways and History is cut off. At 390px it fits with the markers
   shown. Fix: `overflow-x-auto` on the tab row, `shrink-0 whitespace-nowrap` on the tabs.

Older fault, worth fixing while here: if "Generate summary" loses its connection, the button stays on "Generating…"
until reload (lines 145-171 have no `catch`). Confirmed with the request aborted; "Generate draft" has the same code.

## Passed

- **Fields.** All 21 fields in the old payload are in the new one, with the same null rules. Changing only the title sent
  a record that differed from the stored row in the title alone, among the fields that could be compared directly
  (genre, themes and the read-next slug were checked in code).
- **Saving.** Text typed during a save stays unsaved (code). A failed connection shows an alert and keeps the work.
- **Tabs.** Roles, selected state, panel names and arrow, Home and End keys are right (code); markers have spoken text.
- **Reachability.** Nothing in the form is lost. "Back to dashboard" is now "Library" or "Drafts"; the dashboard is still
  in the header.
- **Checks.** `text-record` tests 8 of 8, `tsc`, lint, em dashes and motion pass.

## Not checked

A real save, a real screen reader, iOS Safari, a production build, and the failed-query messages (read in code only).

## Re-check, 2 Jan 2027

Verdict: fix, for one small thing (issue 4). Seven of the eight are resolved, and so are the stuck Generate buttons.
Checked by code and in the browser at 390px and 320px, with every write stubbed.

1. **Resolved.** Back asks, twice running if asked twice, and keeps the edits and the open tab. Sign out asks too. After a
   save, one Back leaves with no prompt.
2. **Resolved.** No control was covered in Metadata, Content or Related, tabbing forwards or backwards, at either width.
3. **Resolved.** Focus stays on Save after a save, and pressing it again with nothing changed sends nothing.
4. **Partial.** The click guard now ignores `#` links, but following one also fires `popstate`, which the new Back guard
   takes for Back (`onBack` in `EditTextForm.tsx`). With unsaved work, the skip link and a footnote link in the preview
   still prompt. After a save there is no prompt, but the skip link's jump is undone at once (the hash vanished from the
   address). Fix: mark the spare entry in its `history.state`, and have `onBack` return when the entry landed on carries
   the mark or the address has a hash. `openTab` calls `replaceState(null, …)`, which would wipe the mark, so pass
   `window.history.state` there.
5. **Resolved.** Content opens with "The text body is empty." and nothing is sent.
6. **Resolved.** The History panel takes focus.
7. **Resolved.** The count uses `hint`; no form button, input or select is under 44px at 390px.
8. **Resolved.** The tabs wrap to two rows at 320px. The 1px left over was attributed to the existing admin navigation by
   the main session, which ruled it out of scope.

Generate summary recovers with a message when the connection drops. Generate draft shares the code.

Two regressions from the spare entry, both low and acceptable:

- After an edit and save, going to the Library and then pressing Back needs one extra press: the text page appears twice.
- After Back and "stay", the address can name an older tab than the one shown (Source open, `tab=metadata`), so a reload
  opens the wrong tab. Fix: set `tab` in the address when pushing the entry again.

Not checked: the phone's own Back gesture. Browsers may skip a history entry the page added without a fresh tap, so a
second Back straight after "stay" could leave without asking. Try it once on a real phone.

**Afterwards (2 Jan):** issue 4 and the stale tab in the address are fixed: `onBack` ignores `#` links, and the entry put back names the open tab. Leaving steps past the extra entry by itself. One thing stays open: the Back gesture on a real phone.
