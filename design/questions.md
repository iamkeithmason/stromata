# Intake questions

## Scripture chapter reader (10 Dec 2026)

Brief: following a scripture reference from a text should open the passage in an immersive layout, with the library texts that cite it beside it (inspired by Tidings, lab.mektxt.com/tidings). Card "Scripture chapter reader with citation gloss".

| Question | Proposed default | Keith's answer (10 Dec) |
|---|---|---|
| Layout | Three wireframes: A open book, B three columns, C text and gloss (recommended) | C, text and gloss |
| Translation | A public-domain translation, not the KJV (Crown patent in the UK) | The 1885 Revised Version |
| Collisions | Fake doors and return poll run 21 Dec–17 Jan on text pages; this changes only the tooltip's link there, not the tested surfaces | (default) |
| Where traffic lands | Readers reach it from the tooltip in texts, the /scripture index, /today lessons and search; one cached page per chapter serves all of them | (default) |
| Must stay reachable | The list of texts citing a reference, and the reference search | (default) |
| Accessibility | WCAG 2.2 AA | (default) |

## Homepage email signup (7 Dec 2026, PR #292)

Brief: put the existing "New texts by email" form (Kit, free plan) on the homepage, from the jury review. Goal: a way back for first-time visitors, who see no Reading history yet.

| Question | Proposed default | Keith's answer (7 Dec) |
|---|---|---|
| Placement | Below Recently added, where the promise of new texts is easiest to believe; first screen unchanged | Below Recently added |
| Collisions | Next-reads test closes 20 Dec, fake doors and poll run 21 Dec–17 Jan, all on text pages; the homepage signup has its own `from` (`homepage-signup`), so it stays separable | (default) |
| Accessibility | WCAG 2.2 AA; the form's title becomes an h2 so heading navigation finds it | (default) |

## /today redesign (4 Dec 2026, PR #287)

Brief: make /today (the day in the 1662 Prayer Book) more visual, with a view of progress through the church year, and link each lesson to /scripture. Goal: a reason to come back daily. Launch 18 Jan 2027.

| Question | Proposed default | Keith's answer (4 Dec) |
|---|---|---|
| Mode | Reviewer: one session builds, fresh qa agent reviews | Agreed |
| Collisions | Fake doors and return poll run 21 Dec–17 Jan on text pages; /today launches 18 Jan, so go ahead | Timing is good |
| Visual | A ribbon of the church year, marker for today, ticks for holy days, next feast highlighted; borrows from /design/liturgical-wheel; colours are the site's season tokens (1662 names none) and the page says so | Agreed; a wheel is familiar from a family-worship calendar book, a ribbon is good too |
| Scripture links | Link each lesson to its /scripture chapter page, only where at least one library text cites that chapter | Agreed |
| Where traffic lands | Most readers land on texts from search; leave text pages alone so the 15% return test measures /today cleanly | Leave text pages alone. Raised: seasonal landing pages for search (later) |
| Accessibility | WCAG 2.2 AA; tokens in app/globals.css, /design reference | Agreed |
| Must stay reachable | Everything on /today today (pick link, lessons, next holy day, homepage strip) | Default |

Later, not this build: more season-fitting texts (e.g. Athanasius's Life of Antony in Lent; Advent by week), slotting new texts in as they arrive; seasonal landing pages.
