# Intake questions

## Approve a collection's drafts together (2 Jan 2027)

Brief: review a collection as one pattern, set exceptions aside, approve the rest in one press. Card "Review queue: collection-level batch approve with exceptions".

| Question | Proposed default | Keith's answer |
|---|---|---|
| What counts as an exception | The existing Hold, plus drafts the queue already warns about; no new state | (default) |
| Does it publish | No. Approve and Publish stay two presses | (default) |
| How much Publish covers | The whole collection's approved drafts, not only the 20 on the page | (default) |
| AI translations | Never covered; approved one at a time | (default) |
| Standalone texts | No batch approval, because they share no source or author | (default) |
| Must stay reachable | Every card, its edits, Approve and Hold | (default) |
| Collisions | No public page changes, so no running test is touched | (default) |
| Accessibility | WCAG 2.2 AA; phone first | (default) |

## Admin text record in tabs (2 Jan 2027)

Brief: reorganise the long text edit form into tabs over one canonical record, so a text can be reviewed without changing page. Card "Admin text record: tabbed canonical workspace".

| Question | Proposed default | Keith's answer |
|---|---|---|
| Tabs | Content, Metadata, Source, Related, History; "Relationships" shortened so five fit at 390px | (default, sent 2 Jan) |
| Saving | One save for all tabs, always in view with the Published box; saving stays on the text | (default, sent 2 Jan) |
| History | Read-only, from what the database already holds; no new edit log | (default, sent 2 Jan) |
| Must stay reachable | Every field the old form had, and the provenance panel | (default, sent 2 Jan) |
| Scope edge | The phone review queue and the new-text form do not change | (default, sent 2 Jan) |
| Collisions | No public page changes, so no running test is touched; the Authors tab in the review queue is a separate card | (default) |
| Accessibility | WCAG 2.2 AA | (default) |

## Collection navigation at the end of a text (28 Dec 2026)

Brief: guide readers from one part of a collection to the next. The links exist but are quieter than "Read next". Card "Collection navigation UI".

| Question | Proposed default | Keith's answer |
|---|---|---|
| What sits below the next part | One cover for the next part, then other works as a short list; the alternative keeps both covers | One cover, then a short list (Keith, 28 Dec) |
| Collisions | Fake doors and return poll run to 17 Jan on the same pages, so the default was to ship after they end | Merge now (Keith, 28 Dec) |
| Must stay reachable | Previous, next, the collection page, and every Read next pick | (default) |
| Scope edge | The end of the text only; the collection page and the phone sheet's layout stay as they are | (default) |
| Accessibility | WCAG 2.2 AA | (default) |

## Admin overview and navigation (22 Dec 2026)

Brief: make /admin a console rather than an index: alerts, funnel, next action, and navigation to three surfaces. Nothing on it grows with the corpus. Card "Admin: overview shell & primary navigation".

| Question | Proposed default | Keith's answer |
|---|---|---|
| Navigation | Overview, Acquire, Review, Steward, Analytics, from the card's outcome; its suggested six-item list would leave Audience, Growth and System nearly empty | (default, sent 22 Dec) |
| Home page | Alerts, next action and funnel replace the twelve count cards | (default, sent 22 Dec) |
| Must stay reachable | Every page the cards opened, plus the collections list, which moves to /admin/collections | (default, sent 22 Dec) |
| Scope edge | Other admin pages keep their content and only gain the navigation | (default, sent 22 Dec) |
| Collisions | PR #314 changes /admin/analytics; this leaves that page alone. No public page changes, so no running test is touched | (default) |
| Accessibility | WCAG 2.2 AA for the new parts | (default) |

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

## /today days, months and people, part 1: day and month pages (10 Dec 2026)

Brief: direction B2 from the wireframes (Figma "Stromata · Church calendar wireframes", page 3). Part 1 adds a page for every day, a week strip, and a page per month with the Kalendar, moveable feasts inline. Parts 2 to 4 (person cards, map plate, lessons reader) follow.

| Question | Proposed default | Keith's answer (10 Dec) |
|---|---|---|
| Month: own page or a sheet | Own page, /today/january | Own page |
| Moveable feasts in the month | Inline on the date they fall that year | Inline |
| Which year a month page shows | The coming month, this month, or the month just gone, kept inside the calendar's range | Default (not raised) |
| Range of day pages | Advent Sunday 2026 to 17 Jan 2028 (the end of the picks); anything else 404s so crawlers can't walk dates for ever | Default |
| Indexing | Day and month pages unlisted until launch on 18 Jan, like /today | Default |
| Collisions | Fake doors and return poll run 21 Dec–17 Jan on text pages; nothing here touches text pages; today-page-view and today-return stay on /today only, so the 15% return measure is unchanged | Default |
| Analytics | Day pages get their own surface (today-day), the month page today-month; the week strip and day links keep the page as surface and name the control in state | Default |
| Accessibility | WCAG 2.2 AA | Default |

## /today days, months and people, parts 2 and 3: who is remembered, and the map (10 Dec 2026)

Brief: direction B2. A card for each Kalendar name (picture, dates, why, where) before the library's text, and a map of the person's places on phone and desktop.

| Question | Proposed default | Keith's answer (10 Dec) |
|---|---|---|
| Order on the day | Person card first, then the library's text | Person first (Keith) |
| Card wording | 91 drafts for Keith's review (people-review.md); nothing merges until he approves | Approved as drafted |
| Portraits | Public-domain works from Wikimedia Commons, served from our own copies at display size, credited and linked to Commons | Default |
| Map | Our own plate from Natural Earth land (public domain); no map service, no tiles, nothing fetched by the browser | No third-party map (Keith) |
| A place off the map (Mylapore) | Listed as "off the map" | Default |
| Links out | Places link to the library's country page; a library author links to their page | Default |
| Analytics | Existing events reused: location-country-click and author-open, with from today-page or today-day | Default |
| Accessibility | WCAG 2.2 AA | Default |

## /today days, months and people, part 4: the lessons reader (10 Dec 2026)

Brief: direction B2. The day's psalms and lessons as text, in a reader worked through in order.

| Question | Proposed default | Keith's answer (10 Dec) |
|---|---|---|
| Translation | Revised Version (1881/1885/1895), public domain; the psalms in the RV too, with a note that the Prayer Book sings Coverdale | RV (Keith) |
| Where the reader lives | Its own page per day, /today/2027-01-25/lessons, linked from /today and each day page, so /today stays light | Default |
| Order | Morning psalms, first and second lessons, then the same for Evening Prayer | In order (Keith) |
| Progress | Ticks kept in this browser only (localStorage), the last fortnight of days | Default |
| Search | The lessons pages are noindex; the day page is the one to be found | Default |
| Analytics | lessons-open (from today-page or today-day, date), lessons-complete (threshold, date), today-open back to the day from today-lessons | Default |
| Accessibility | WCAG 2.2 AA; without script the page reads straight through | Default |

## Quotes on /today (22 Dec 2026)

Brief: show an approved, verbatim line from the day's text on /today, to tempt readers into the whole text.

| Question | Proposed default | Keith's answer (22 Dec) |
|---|---|---|
| Placement | In the day's panel, under the title, in place of the summary; a text with no quote keeps its summary | Default (not answered; draft for review) |
| Repeats | A text shown again takes the next quote in rank order | Default |
| Storage | A JSON file beside picks-2027, so pages stay cached and nothing public reads passage_reads | Default |
| Homepage strip | Unchanged | Default |
| Analytics | `quote` (rank) on text-open from today-page and today-day | Default |
| Length | At most 240 characters, so the panel fits a phone screen | Added after QA |
| Accessibility | WCAG 2.2 AA; screen readers hear "From the text:" before the quote | Added after QA |

## Quotes marked inside texts (22 Dec 2026)

| Question | Proposed default | Keith's answer (22 Dec) |
|---|---|---|
| How to mark | Soft gold underline, margin rule, pull quote, or a "Lines from this text" list | Soft gold underline (Keith) |
| Collides with | Fake-door and return-poll test on text pages, 21 Dec to 17 Jan | Hold until 18 Jan (Keith) |
| Which passages | Approved picks only, polemical ones left out | Default |
| Accessibility | WCAG 2.2 AA; a hidden key explains the highlights to screen readers | Added after QA |

## The quote underline, drawn by hand (2 Jan 2027)

Brief: make the gold underline behave like mymind's highlighter (Keith, 2 Jan).

| Question | Default taken | Keith's answer |
|---|---|---|
| Underline or full highlight | Stays an underline, as chosen on 22 Dec | Draft for his review |
| When it draws | Once per visit, as the passage scrolls into view | Draft for his review |
| Long passages | One clock of at most 1.6 seconds, so lines below the screen are already drawn on arrival | Default |
| Reduced motion, no script, high contrast | Strokes already there; the plain band; a real underline | Default |
| Ship date | Unchanged, with the 18 Jan release | Hold until 18 Jan (Keith, 22 Dec) |

## Author bios in the phone review queue (2 Jan 2027)

Brief: backlog card STR-202, approved 31 Dec 2026. An admin screen, no public layout change.

| Question | Proposed default | Keith's answer |
|---|---|---|
| One card per author on one long page, or a page each | A page each: a bio is 150 to 200 words, and 104 open editors would not be usable on a phone | Default (from the card's pattern) |
| Order | Most published texts first | Default |
| Who is in the queue | Live authors with a published text whose bio is missing, Wikipedia's or unsourced | From the card |
| A current bio that is already good | "Start from this bio", then Approve: the words stay and the source is recorded | Default |
| What Approve touches | bio and bio_source only; the old bio is kept for undo | From the card |
| Analytics | None: admin devices are opted out | Default |
| Accessibility | WCAG 2.2 AA, 44px targets | Standing |

## AI translation label and chapter requests (2 Jan 2027)

Brief: Keith's ask in chat: a labelled pilot, with the untranslated chapters listed and a request button as a gauge of interest.

| Question | Proposed default | Keith's answer |
|---|---|---|
| Where the label goes | Above the introduction and text, and above the collection's list | Default |
| The Latin | Under each paragraph, hidden until asked for; side by side is too narrow on a phone | Default |
| The chapter list | Grouped by book, closed at first: 124 rows | Default |
| What a request does | Counts once per chapter per browser; no form, no email | From the brief |
| Running tests | The Save, reading-plan and poll tests run to 17 Jan on text pages; this adds nothing to other texts | Default |
| Analytics | `translation-request` with from, collection, chapter | Default |
| Accessibility | WCAG 2.2 AA, 44px targets | Standing |
