fix

# AI translation label and chapter requests: QA review, 2 Jan 2027

The notice, the Latin toggle and the chapter list work. Three medium issues to fix, four low. Owner for all: main session.

Checked with Playwright on the local dev server at 390px and 1440px, analytics blocked: `/collections/libri-carolini`
(light) and `/texts/libri-carolini-iii-17` (light and the real reader dark theme). There is no `design/ux/`,
`design/ui/` or `design/evidence/`, so states were derived from the brief and the code. Not checked: a real screen
reader (accessibility tree only), the PDF, and the other two chapters in a browser.

## Issues, by impact

1. **Medium, pass with fixes. A request can be lost while the reader is thanked for it.**
   `app/components/ChapterRequests.tsx`, `request()`. With the tracker absent (`typeof window.umami` was `undefined`),
   pressing Request still showed "Requested", announced "We've noted your request" and saved `["i-2"]`, so that browser
   can never send it. This hits a tap made before the script loads, and every reader with a blocker. The count is the
   feature's whole purpose. Fix: send through `whenTrackerReady`, save to `localStorage` only once it has fired, and
   soften the message ("Thank you. You asked for ..."). Blocked readers can't be counted; say so where the number is read.
2. **Medium, fail (WCAG 2.5.3 Label in Name). A requested button's name omits its visible word.** Same file. It shows
   "Requested", but its name stays "Request Book I, chapter 2"; looking up a button named "Requested" found none. It is
   also `aria-pressed="true"` yet can't be unpressed, which promises a toggle that isn't there. Fix: drop
   `aria-pressed`, set the name to `Requested: Book I, chapter 2` when done, and add `aria-disabled="true"`. Keep it
   focusable, as now, so focus isn't lost.
3. **Medium, pass with fixes. On desktop a text's first screen doesn't say it is an AI translation.**
   `app/texts/[slug]/page.tsx`. At 1440x900 the notice starts at y=948. The only sign above it is the collection link
   "Libri Carolini (AI translation)" at the foot of the hero. The page title, description, `og:title` and JSON-LD say
   nothing either, so search results and shared links carry no label. CLAUDE.md asks that the page "says so first". At
   390px it is fine (y=561 of 844). Fix: a short "AI translation, not reviewed" line under the author in the hero,
   linked to the notice, and the same words in the page's meta description.
4. **Low, check before release. The corrections address is unproven.** `app/components/AiTranslationNotice.tsx:5`.
   `hello@thestromata.com` appears nowhere else in the repo. Fix: Keith confirms the mailbox receives mail; add a
   `Before release:` line to the PR.
5. **Low. The Latin can only be hidden from the top of the page.** `ShowOriginalToggle.tsx`. On a phone a reader partway
   through must scroll back to the notice. Fix: optional; a second control at the end of the text or in the Aa panel.
6. **Low. A request can't be undone.** A mis-tap is permanent and counted. Fix: accept it for the pilot.
7. **Low. "See the printed page" opens a new tab with only an arrow to say so.** Fix: add visually hidden
   "(opens in a new tab)".

## Passed

- **Keyboard:** the summary opens on Enter, the toggle works on Space, and both, like the Request button, show a 2px
  gold outline. Focus stays on the button after a request.
- **Requests:** a second press sends nothing; the payload was `from`, `collection`, `chapter` (`i-preface`). "Requested"
  survives a reload, though the books close again. The status message is announced.
- **Names:** each Request and Read control names its book and chapter. The three translated chapters show Read.
- **Latin:** nine paragraphs, each after its English, with `lang="la"`, in both themes.
- **Contrast:** notice 6.84 light, 9.96 dark; Latin 4.85 light, 7.13 dark; Request 12.34; "Requested" 4.85.
- **Tap targets and overflow:** every new control is at least 44px high; no sideways scroll with all four books open
  or with the Latin shown.
- **Checks:** lint, em-dash and motion checks are clean. An untranslated chapter URL returns 404. The scan link returns
  200. The Markdown download carries the label.
