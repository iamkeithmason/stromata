# Reader-situation walkthroughs: where a newcomer gets stuck

Backlog card: *Reader-situation walkthrough audit*. Research only: no code, schema or data changed.
Walked on 7 Dec 2026 at 390px (phone first, per the mobile-first rule) against a local `next dev` build of
`main` at `53c2db9`, reading the live database with the public anon key. Every route below was loaded in
Playwright; what the reader sees on the first screen and in the page's headings was recorded, and the
search queries were typed as a reader would type them. Supabase reads were metadata only (theme
descriptions, counts); no `texts.body` was selected.

## In one paragraph

A reader who knows a name (Augustine, Luther, "Confessions") gets what they came for in one step. A reader
who arrives with a *question* or a *feeling* in plain words does not: the site's own map of the library
(themes) is hard to find, unexplained when found, and not reachable from the words such a reader types.
Search answers everything with "20 results", ranks a 100-minute work beside a 15-minute one, and sometimes
matches inside a word. The five barriers below recur across most situations; each is narrow enough to be
one backlog card.

## The situations

Each line: who, where they start, what they type or tap, where they end, and what got in the way.

| # | Reader | Start | Path | Outcome | Barrier(s) |
|---|---|---|---|---|---|
| 1 | Curious newcomer, no background | `/` | Reads hero; "Start with" offers *Augustine · Comenius · Cyril of Jerusalem · Jan Hus · John Cassian* | Five names, no hint what any of them wrote or why to start there. The seasonal panel (Advent, Keble) is the first thing with a reason attached | B4 |
| 2 | Question-led ("why does God allow suffering") | `/` search | Search | "20 results"; top is Hooper's plague homily (35 min), then Cyprian. Reasonable, but no link to the *Suffering* or *Providence* theme, whose subtitle says exactly "including in suffering and uncertainty" | B1, B2 |
| 3 | Time-constrained, ten minutes | `/` | Scrolls to *Short reads* (≈3 screens down), taps through to `/ten-minutes` | Works well: filter chips, time on every card, summary under each. The best newcomer path on the site, but only reachable from that homepage band | B5 (reachability) |
| 4 | Student, essay on early Christians | `/` search | "early christians"; "gospel of john" | Gets Athenagoras and Origen — good matches — but every card carries "Early Church (pre-Nicene) · Ante-Nicene" twice over, unglossed | B4 |
| 5 | Devotional, wants to pray | `/` search | "how to pray", "prayer", "lord's prayer" | Jeremy Taylor's 15-min *Form of Prayer* first (good), Ken's 100-min *Manual* second. All three queries say "20 results" | B2 |
| 6 | Grieving / anxious | `/` search | "grief", "anxiety" | *Shepherd of Hermas* Book II (45 min, via a commandment on grief) and Chrysostom's *On the Priesthood* III (the anxieties of a bishop). Body-word matches with no sense of register; no route to *Suffering* or *Death* | B1, B2 |
| 7 | Seasonal (Lent coming, Christmas) | `/` search | "lent", "christmas" | "lent" puts Comenius's *Man is … the Most Excellent* first: a title substring match inside "Excel**lent**". "christmas" works (Keble) | B2 |
| 8 | Expects a modern name | `/` search | "c.s. lewis" | "No results", then *From the library*: the four newest texts (three Gregory of Nazianzus orations). Nothing says the library is out-of-copyright writing before 1900, or offers a theme to try | B5 |
| 9 | Doctrine in plain words | `/` search | "holy spirit", "eucharist", "heaven" | "holy spirit" → Jeremy Taylor on sickness first. The *Pneumatology* theme (41 texts) never appears, though its subtitle is "Writings about the Holy Spirit". "eucharist" never reaches *Sacraments* | B1 |
| 10 | Search arrival on a text, wants more | `/texts/letters-109697-…` | Reads, then looks for where to go | The text is on the first screen (good). Onward paths exist at the end of the text; the menu offers Authors · Locations · Library · About only | B3, B5 |

Two more paths were tried to check the barriers rather than as situations: typing the obvious index
addresses (`/themes`, `/eras`, `/traditions`, `/collections` all answer 404; `/readings` and `/locations`
exist) and opening an author page (Augustine's *Short reads* leads with *Reply to Faustus, Book I*, an
anti-Manichaean polemic, as the first thing to read).

## The five recurring barriers

**B1. A reader's plain words don't reach the library's own map.** Search matches the query against theme
*names* only (`labelMatches` over `themes.name` in `app/search/page.tsx`). Five themes carry a
`plain_language_subtitle` written for exactly this reader (Christology, Providence, Trinity, Eschatology,
Pneumatology), but search never reads it, so "holy spirit", "end times", "who was Jesus" or "suffering and
God" cannot find the theme built for them. Results pages also never show a theme link, even when the query
*is* a theme name ("prayer" lists texts, not `/themes/prayer`). Seen in situations 2, 6, 9.

**B2. Search results don't tell a reader what they're looking at.** The count is capped: `mergeResults`
slices to 20 and the page prints `${total} results`, so almost every query says "20 results" with no "more"
and no hint the list was cut. Title matching is `ilike '%q%'`, so short words match inside longer ones
("lent" → "Excel*lent*"). Ranking takes title, genre, theme and author matches before body matches, by
title alphabetically within each, with no regard for length, so a 100-minute manual sits beside a 15-minute
prayer. Seen in 2, 5, 6, 7.

**B3. The themes are hard to reach and, once reached, unexplained.** There is no `/themes` index (404); the
only way in is the homepage's *Browse by theme* band, about 5,900px down a 7,800px page on a phone (seven
screens), or a chip on a text page. Themes are not in the menu. Of 35 themes, 0 have a `description` and 5
have a subtitle, so `/themes/prayer` opens on "Prayer" and an alphabetical list (117 links) beginning *A
Manual of Prayers … Winchester College*; `/themes/suffering` begins with Hooper, then Cyprian, then *An
Apology of the Church of England*. No "start here", no short-first order. Seen in 2, 6, 10.

**B4. Period and tradition labels assume a church-history education.** Every search result and author card
prints tradition and era as bare labels: "Patristic", "Imperial", "Early Church (pre-Nicene) · Ante-Nicene",
"Nicene & Post-Nicene". The era strip on author pages carries dates; search cards and the homepage do not.
The homepage's "Start with" is five names with no work or reason attached. Seen in 1, 4, and on every
search.

**B5. Dead ends and hidden doors.** The zero-results state gives the four newest texts, whatever was asked,
and no sentence about what the library holds (Christian writing before 1900) or a theme to try. The menu
lists Authors · Locations · Library · About; `/ten-minutes`, `/scripture` and `/readings` are in none of the
menu, footer or header (a grep of `app/` finds no link to the `/scripture` index page itself; verse
references in a text lead to single `/scripture/<ref>` pages; `/ten-minutes` is linked only from the
homepage's *Short reads*). Natural index addresses (`/themes`, `/eras`, `/traditions`,
`/collections`) 404. Seen in 3, 8, 10.

## What already works, and should be kept

- Name-led search: "martin luther", "confessions" and "augustine" land in one step.
- `/ten-minutes`: the clearest newcomer surface on the site (time, summary, theme filter on every card).
- The text page puts the text, with a short introduction, on the first phone screen.
- Direct access for knowledgeable readers: the library filter, the author index's chronological sort and
  the Scripture lookup are fast for anyone who knows what they want. Nothing below should slow them.

## Proposed backlog work (for Keith to approve; none logged as Agent-ready)

Each is one card; together they address the five barriers. Ordered by how many situations each unblocks.

1. **Search reaches themes by their plain words** (B1). Match the query against `plain_language_subtitle`
   as well as `name`, and show matching themes as a short row above the texts, linking to `/themes/<slug>`.
   Verifiable by unit test on the matcher and by fetching `/search?q=holy+spirit`. Overlaps open PR #281
   (twelve new themes), so build after it lands.
2. **Write the theme descriptions and subtitles** (B3). 35 descriptions, 30 subtitles, drafted by Claude
   and approved by Keith, the same draft-then-approve pattern as collection introductions. Content, not
   code; the theme page already renders both fields.
3. **A `/themes` index, linked from the menu** (B3, B5). The 35 themes by cluster, with subtitles and
   counts; a cached page (● in `next build`). Adding a menu item is a design call for Keith.
4. **Honest search results** (B2). Say "20 of N" or offer more; match titles on word boundaries; consider
   showing the time to read beside the title. The ranking change is the judgement part; the count and the
   word-boundary fix are mechanical.
5. **A zero-results state that explains the library** (B5). One sentence on scope (Christian writing
   before 1900, public domain), two or three themes to try, and `/ten-minutes`, in place of the four newest
   texts.

Not proposed, though seen: glossing era and tradition labels on cards (B4) is a design question about the
card itself and wants Keith's eye rather than a card here; the "Start with" chips and the author pages'
*Short reads* choice (Augustine's opens on *Reply to Faustus*) are editorial picks, already partly covered
by the hand-curated next-reads work.

## Method, briefly

Ten situations, chosen to vary prior knowledge (none → student → knows a name) and intent (browse, ask, feel,
pray, study, look up). Each was walked as a cognitive walkthrough: at every step, would this reader know
what to do, see that it was the right thing, and understand what came back? Evidence is what the page
rendered, not what the code implies: first-screen elements and headings were captured from a real browser
at 390 × 844, and each claim about code (the 20 cap, the name-only theme match, the `ilike` title match)
was then confirmed in `app/search/page.tsx` and `lib/search/query.ts`. Limits: one walker, no real readers,
and a local build rather than production, so caching and Vercel's own behaviour are not in view. The
homepage's `/today` line is deliberately hidden until 18 January 2027 and was not counted as missing.
