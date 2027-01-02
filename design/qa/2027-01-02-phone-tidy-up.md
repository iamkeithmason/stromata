# QA: phone tidy-up (STR-289), 2 Jan 2027

Fresh reviewer, local build with live data, 390px, 320px and 1440px, compared with the code before the change.

| # | Found | Done |
|---|---|---|
| 1 | Must fix: "Cite this text" took taps meant for the wrapped Ko-fi line above it | More space between the two (`mt-4`) |
| 2 | Must fix: at 320px the homepage hero's search ran off the right edge (an older fault) | Hero column set to `minmax(0, 1fr)` |
| 3 | Should fix: focus rings on `.tap-area` links crossed the next line | Ring drawn round the words |
| 4 | Should fix: location and Scripture lists grew on desktop too | Taller rows kept to below 768px |
| 5 | Should fix: changelog said nothing moves | Reworded |

Fine: the other targets in the card, link and analytics attributes, contrast (lowest 4.77:1), no sideways scroll at 320px on
15 pages, dark theme, desktop layout.

Recheck: all five resolved. It also found the focus ring at 2.5:1 on the navy text header (older fault); now gold.

Pictures: `2027-01-02-phone-tidy-up.jpg`.

Left for later: era links inside search results are 15px tall; the Ko-fi link at the end of a text is 15px a line;
`/locations` and `/scripture` still carry raw colours.

Not tested: a real phone, Safari, a screen reader, or a collection with several authors.
