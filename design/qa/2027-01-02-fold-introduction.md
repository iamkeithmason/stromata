fix

# QA: introduction folded on phones, 2 Jan 2027

Fresh reviewer, local production build, 320, 390, 767, 768, 820 and 1440px, four sample texts, clock set to 19 Jan 2027.

| # | Verdict | Found | Where | Fix (main session) |
|---|---|---|---|---|
| 1 | Fail, should fix | Without JavaScript the introduction and the editor's note stay cut and "Read more" does nothing. At 390px, 165px of the 726px introduction shows, with no way to the rest | `.phone-fold` in `app/globals.css`; `PhoneFold.tsx` | Under `@media (scripting: none)`, don't clamp, and hide the button |
| 2 | Pass with fixes, minor | After "Read more", focus lands on a plain `div` with no role or name, so a screen reader may announce little or nothing | `PhoneFold.tsx`, the box with `tabIndex={-1}` | `role="group"` and an `aria-label` from `label` |
| 3 | Pass with fixes, minor | It folds to save a single line. On the Harding letter at 320px it hides 33px behind a 44px button; opening it moves the text by 9px | `PhoneFold.tsx`, `measure()` | Fold only when about two or more lines are hidden |
| 4 | Pass with fixes, cosmetic | Once the editor's note is opened, "– the editor" sits tight under its last line | `app/texts/[slug]/page.tsx`, the phone note's `footer` | A small top margin when open |

**Content, not this change:** the Psychomachia introduction reads "the carriage is tipped goes over". The five-line fold ends
on exactly that sentence, so it is now the last thing phone readers see before "Read more". For Keith to correct.

## Passed

- **Target at 390 x 844:** the text starts at 634px (Pliny), 619 (Practical Life), 625 (Harding letter, no button) and 910
  (Psychomachia, 1.08 screens). At 320px: 634, 667, 781 and 977. At the larger type size tried: 683, 668, 731 and 959.
- **Tablet and desktop:** no clamp and no button from 768px; introduction spacing is still 48px and 40px; theme links and the
  note show once, in their old places. Checked from computed styles and the diff, not against a build of the old code.
- **Keyboard:** the button has a visible ring; Enter opens it, focus moves to the opened text with a ring, and Tab carries
  on from there. No ring after a tap.
- **Names:** "Read more of the introduction" and "Read more of the editor's note".
- **Targets and contrast:** button 83 x 44px; 4.95:1 light, 6.86:1 dark, 8.53:1 on the navy header.
- **Print, at phone and paper width:** the whole introduction, no button. The editor's note does not print, as before.
- **Turning the phone, and late fonts:** the button was right on every sample. Spacing of the opened introduction is even: 29px to the rule,
  24px to the text. No sideways scroll and no script errors.
- **Links:** theme links are all in the HTML, with the same event and source. Em-dash and motion checks pass.

Not tested: a real phone, Safari (line clamping over several paragraphs is worth a look there), and a screen reader. The
theme-click request from the phone copy was seen on the wire by the main session, not by this reviewer.


## Recheck, same day

Verdict: **fix**, for one new fault (5). No published introduction can trigger it today.

| # | Result | Evidence |
|---|---|---|
| 1 | Resolved | With JavaScript off, all four texts at 320 and 390px show everything and no button |
| 2 | Resolved | After Enter, focus is on a group named "Introduction" or "Editor's note". The button reads "Read more: Introduction" |
| 3 | Resolved | The Harding letter shows whole, no button, at 320px and at scale 1.3 at 390px, and stays so after turning the phone twice. At 320px and 1.3 together it folds (two lines hidden), the same each time |
| 4 | Resolved | 8px above "– the editor" |
| 5 | **New, fail, should fix** | Some short two-paragraph texts make the fold flicker without stopping, 60 changes a second |

**5, in detail.** `measure()` in `PhoneFold.tsx` relies on "scrollHeight is the full height whether or not the clamp is on".
That is not so when the cut falls in the last lines of one paragraph and a short one follows: clamped, the height reads a line
short. Folded says "not worth folding", unfolded says "fold", and the resize observer repeats it for ever. Reproduced with
placeholder text in the live component: an introduction of 6 lines then 1 at scale 1.3 (277px clamped, 320px whole), and an
editor's note of 4 lines then 1 (140px and 172px). The published introductions were queried: none under 600 characters has two
paragraphs, so this waits for the next short one. Fix: in `measure()`, set `data-folded` to "false", read `scrollHeight`, put it
back (nothing paints in between), and correct the comment.

Nothing else broke: print at both widths, 768 and 1440px, contrast, 44px button, staying open after turning the phone, lint,
em-dash and motion checks. At 390px the Psychomachia text now starts at 918px (1.09 screens); the other three are unchanged.

## After the recheck (main session)

Issue 5 is fixed: `measure()` now lifts the clamp while it reads the full height. The two cases above changed state on every
frame before the fix and hold steady after it. The text positions, no-JavaScript and theme-click checks were run again and
gave the same results. This last fix was checked by the builder, not by the reviewer.
