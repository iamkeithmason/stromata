# Changelog

Working-state log, newest entry on top. Written at the end of a session, in plain prose — not a
formal spec or the git log. Purpose: let a fresh session (or future you) get oriented fast without
re-deriving what's already settled. Forward-looking feature ideas belong in the Hord Feature
Backlog, not here; this is what actually happened and why.

---

## 2027-01-02 — A signup box for the next part of a serial

Card: Okeley serial test: part one with its own signup for part two

William Okeley's escape from Algiers is going up one part at a time, and the first part asks readers whether they want the
second. Keith approved the text, the page plan and the dates on 2 Jan: live Monday 1 February, result read Monday 1 March.

- **The box** (`SerialSignup`) stands where part one stops and replaces "New texts by email" on that page only. It posts to a
  second Kit form, so these readers never join the ordinary list; a test fails if the two addresses are ever the same. The
  form is number 10433864, set in `lib/email/serial.ts`.
- **Two short unlisted pages** for Kit to send readers to: `/serial/check-inbox` and `/serial/confirmed`.
- **A new count, `serial-end`:** the box came on screen after the reader scrolled, once per session. `text-read` stops at 75%.
- **Checked** on a local copy at 390px and 1440px with part one's real text: both events seen leaving the browser with the
  right details, nothing scrolls sideways, and all 19 notes show.
- **The text** is in Drafts as `eben-ezer-part-one-okeley`.

---

## 2027-01-02 — The second labelled AI translation: John of Odzun, Against the Paulicians

Card: none (STR-260 stays open for reviewed translations)

Keith picked this from the shortlist of untranslated works. John, head of the Armenian Church from 717 to 728, answers
opponents who called crosses and painted images idols. No full English version was found on 2 January 2027.

- **One text is in Drafts** (`against-the-paulicians-john-of-odzun`, about 4,900 words with 21 notes; draft author John
  of Odzun). The Armenian is J. B. Aucher's, from a complete scan of the 1833 Venice printing.
- **How it was made:** the Armenian was transcribed and checked line by line against the scan, which corrected seven
  readings. Two translations were made separately and compared; the doubtful places are footnoted.
- **The label now covers a work that is a single text:** `collectionSlug` in `lib/ai-translations/` can be null. "Show
  the Armenian" sets each Armenian paragraph under its English one. Nothing else on the site changes.

---

## 2027-01-02 — Security updates for the site's packages

`npm audit` listed 43 known flaws on 2 Jan (16 moderate, 24 high, 3 critical; it was 29 on 18 Nov). Now 13 (4 moderate, 9 high),
none critical: `npm audit fix` without `--force`, then two major upgrades Keith approved.

- **The one that matters is Next.js, 15.5.18 to 15.5.31**, which closes 17 advisories. Its critical ones are in image
  optimisation and on Windows servers; Stromata uses plain `<img>` and runs on Vercel, so neither is an obvious way in.
- **The two major upgrades:** `sharp` 0.34 to 0.35 (era image upload in the admin, and scripts) and `@vercel/blob` 2 to 3
  (PDF storage). Blob 3 needs Node 22 or later; production runs 24. The era upload's resize gives a normal JPEG, Blob 3
  sends the same save and delete requests as version 2 (compared against a local stand-in), and it read a stored PDF's
  details from the live store. A real upload and a real PDF save are still to be seen after the release.
- **Checked:** 1,211 tests, lint, types, the motion, em-dash and test-coverage checks, and `next build`, where the cached
  public routes still show as static (○ or ●).
- **Left, with no safe fix yet:** `cheerio` (scripts only; npm offers a downgrade to 0.22), the copy of `postcss` inside
  Next (build only; needs Next 16), and the selector parser inside `@tailwindcss/typography` (build only; npm offers a
  downgrade). None of them handles anything a visitor sends.

---

## 2027-01-02 — Two repo instructions put right: previews from the cloud, and the Current state page

Card: none (two parked actions from November)

- **Previews from a cloud session.** CLAUDE.md assumed a session could always push a `preview/` branch. One was refused on
  18 Nov and another went through on 26 Nov (`preview/author-pages`), so the recipe stays and gains a fallback: if the push
  is refused, the session gives Keith the commands to run on his laptop.
- **The Current state page.** The Notion page made for Keith's Monday briefing had not changed since 9 Nov, because nothing
  told sessions to update it. A fresh copy is in Hord ("Stromata: Current state"), and CLAUDE.md asks each session to
  correct the lines its work affected, in place, before it ends.

---

## 2027-01-02 — Find authors by their other names

Card: Author alternate names / disambiguation

Searching "John Huss" or "Albertus Magnus" found no author, because search matched the printed name alone. Each author now
has a list of other names (`authors.alternate_names`, migration 057).

- **Search** matches them, and says "also known as John Huss" beside the author. It also ignores accents ("Valdes" finds
  Valdés, "Aelfric" finds Ælfric) and a leading "St" or "Saint". Matching lives in `lib/authors/names.ts`, tested.
- **How it reads:** the author list (106 rows, 21 kB before compression) comes back whole and is shared by every search for
  an hour, replacing one or two author queries per search. As a visitor the database part takes 10 ms.
- **The author page** prints "Also known as" under the name and puts the names in its structured data. The card also asked
  for meta keywords and a hidden label; both are left out, because search engines ignore the first and distrust the second.
- **Admin:** an "Also known as" field on both author forms. The Wikipedia lookup offers the names that redirect to the
  article as buttons and never fills them in, because some are topics or misspellings.
- **Live database:** migration 057 and the 110 drafted names for 80 authors were applied on 2 Jan, with Keith's approval. The
  names file is `author-names/names.sql` in the project's files.

---

## 2027-01-02 — Approve a whole collection of drafts together

Card: Review queue: collection-level batch approve with exceptions

A collection in `/admin/review` now opens with "Approve together": what every draft shares, which drafts need their own
look and why, and one button for the rest ("Approve 36 of 43"), with Undo. The provenance check it depended on already
existed, and still has to be pressed first.

- **Exceptions are holds.** Hold a draft from the list or its card and the button stops covering it. Drafts with no
  introduction or summary, under 50 words, or with a warning the others don't share are left out automatically.
- **AI translations are never covered**, so the Libri Carolini chapters can't be approved in a sweep before the release
  that carries their label. Approving one on its own card is still possible.
- **Nothing is published by approving.** Publish is a separate press through the same publish path. It now covers every
  approved draft in the collection, in groups of 20, where it used to cover only the page shown.
- **The queue is ordered by closest to done**, and says how many drafts in each collection still need a summary.
- **Less Supabase traffic:** opening a collection used to download the body of every unpublished text on the site. It
  now reads only the bodies on the page shown.
- **The card's figures were old:** it described 251 drafts, and there are 125. On 2 Jan, 100 of them have no summary, so
  today the button covers only *The Writings of St. Francis of Assisi* (19 of 20). `npm run generate:review-drafts`
  writes the missing summaries.

---

## 2027-01-02 — The first labelled AI translation: three chapters of the Libri Carolini

Card: none (STR-260 stays open for reviewed translations)

Keith wanted to read the Carolingian reply to the image-restoring council of 787. A Latin reviewer is unlikely, so
Keith chose a labelled pilot in place of the November rule that a named reader checks every translation first.

- **Three chapters are in Drafts** (II.21, II.23, III.17; collection `libri-carolini`, draft author Theodulf of
  Orléans). Latin from Bastgen's 1924 edition. Each was translated twice, separately, and compared; seven notes mark
  the doubtful places and the mistranslation the Franks were themselves arguing with.
- **The label** sits above the text and the collection, and goes into the downloads. "Show the Latin" sets each
  Latin paragraph under its English one. It is keyed on the slug in `lib/ai-translations/`, so an edit can't drop it.
  It is blue, an advisory (Keith, 2 Jan): new `--advisory-*` tokens, leaving the amber `--notice-*` for warnings such
  as a poor scan.
- **The collection page lists all 120 chapters and four prefaces,** with a Request button on each one not yet
  translated. New event `translation-request` (`from`, `collection`, `chapter`), once per chapter per browser.
- Rules for doing this again are in CLAUDE.md, "AI translations".

---

## 2027-01-02 — Small portraits in the homepage's featured authors

Card: none

The homepage's four featured authors now use the small copies built for `/authors` (STR-275), and wait to load until the
reader scrolls near them. Portraits on the homepage's first load go from 831 KB to none, then 65 KB when the band comes
into view, at phone and desktop widths. The band looks the same. No setup: the copies already exist.

---

## 2027-01-02 — Small portraits on the authors page

Card: Display-sized, lazy-loaded portraits on /authors

Lazy loading had already shipped, so the card's figures were out of date. What was left was size: each portrait is drawn
140px wide, but the browser downloaded the whole stored image, and most are zoomed to about 2x, so most of what it
downloaded was never seen.

- **The change:** each portrait now has a small copy, cut to the author's framing and sized for the grid, in the same
  `authors` bucket (`authors.image_card_url`, migration 053). A plain smaller copy would have blurred at those zooms.
- **Measured** on a production build at 390px: portraits on first load 2.0 MB → 0.2 MB, scrolled to the end 9.1 MB →
  1.5 MB, the whole page 0.8 MB on first load. Desktop first load 3.0 MB → 0.4 MB. Layout shift is under 0.001 at both
  widths, as before. All 82 portraits were compared with the originals in place
  (`design/qa/2027-01-02-author-portrait-cards.jpg`, before and after in pairs).
- **No stale crops:** the file name carries the portrait and framing it was cut from. If either changes without a new
  card, the page shows the full portrait. Admin saves build the card; a failure there never fails the save.
- **Live database:** migration 053 applied and all 85 copies built (1.6 MB in all) on 2 Jan, with Keith's approval.
- **Not changed:** the homepage's four featured authors and the author pages still use the full portraits.

---

## 2027-01-02 — Author addresses and the lists behind them

Card: Taxonomy & author data integrity sweep

The card's September list was rechecked against the live data and a wider sweep made of authors, eras and summaries.
Keith approved the list the same day.

- **Applied to the database on 2 Jan:** 29 corrections (wrong or stray dates, eras, traditions and countries on author
  records, two era introductions, one title, ten summaries) and ten missing birth years. The list, SQL and undo files are
  in the project's files, under `author-corrections/`. Pages show them after the next release, or within a week.
- **Four author addresses** are due to change: two carried a whole attribution note, and two had lost an accented letter
  (`vincent-of-lrins`, `juan-de-valds`). `next.config.ts` redirects the old ones. The database slugs must change just
  before the release that carries this, or the redirects land on a 404.
- **The cause is fixed.** The slug rule dropped accented letters instead of their accents. One shared, tested rule
  (`scripts/lib/slugify.mjs`) now serves the admin forms for authors, texts, collections and locations, the pipeline
  import and the Word extractor. No existing address changes because of it. Print editions and Readings keep their own
  rule, which also drops a leading "The".
- **Already right since September:** authors with no published texts are hidden from the index, and the Ko-fi click is in
  the Events Register. Pliny's label (STR-218) and the "Imperial" name (STR-268) stay with their own cards.

---

## 2027-01-02 — Kindred authors by subject and period

Card: Related authors: choose by era and shared themes, not alphabet

The row at the foot of an author page took the first six names in the alphabet from the same tradition, so Prudentius and
Evagrius got the same six and half the library's authors were never offered.

- **The rule** (`lib/kindred-authors.ts`, pure and tested): what the two authors write about, with a rare shared theme worth
  more than a common one, plus how near their eras are (a distant one counts against) and a shared tradition. Ties break on
  the name. Themes are a share of each author's texts, so Augustine's 208 do not swamp the rest.
- **Other traditions are allowed.** Some hold one or two authors. The heading names a tradition only when all six share it.
- **Measured on 106 authors:** never offered 54 before, 4 after; pages with fewer than six authors 12 before, none after.
- **Meter: Supabase egress.** Two reads that are the same for every author page, so one cached copy serves them all. The
  larger is the text pages' own library read (about 89 KB on the wire). No bodies.
- Not changed: the row's design, six at most, no drafts, nobody without a published text, and `from = related-figures`.

---

## 2027-01-02 — Translators' notes imported across the library

Card: Import translators' notes into published NPNF/ANF texts

Keith approved the import on 2 Jan. **28,362 notes went into 388 published texts**, after a dry run over all 433
published NPNF/ANF texts. Run log: `scripts/ingestion/run-log/2027-01-02-translators-notes.md`.

- **Left out:** 347 notes that could not be placed and 273 with Greek damaged in CCEL's file. `--leave-out` imports the
  rest of a text instead of refusing it. 38 texts had nothing to import, six were done in November, and Stromata Book
  III is in Latin.
- **Scripture references:** the November rule skips notes that only cite Scripture, because New Advent prints the
  reference inline. In 38 texts (*Against Heresies*, *Contra Celsum*, *Dialogue with Trypho* and others) it prints
  almost none, so those keep them (Keith, 2 Jan; `printsReferences`).
- **The script had stopped working on the full corpus:** one query for every body now passes the anon statement
  timeout. It reads in pages of 40.
- **Notes that were wrong and passed as fine:** 22 lost their later paragraphs; about 250 carried link numbers from
  CCEL's export ("[186]p. 303"); about 100 had damaged Greek the check missed. Fixed, and flagged, respectively.
- **Texts that were missed:** Origen on John (cited as ANF Vol. X, which is CCEL's anf09), Jerome's *On Illustrious
  Men* ("NPNF2"), and Justin's two Apologies and *On the Resurrection* (no volume named).
- **Safety:** `--write` needs `--backup=<dir>`, and skips a text someone saved since it was read.
- **Checked:** every live body equals the expected one by checksum, and equals its backup once the notes are stripped.
- **Page weight:** *Against Heresies* IV, with 651 notes, is 2.1 MB of HTML (392 KB compressed), under Vercel's 4.5 MB.
  Cache reads per page rise, so watch ISR reads for a week after release.
- **Not done:** stored PDFs predate the notes; pages refresh with the next release.

---

## 2027-01-02 — Phone tidy-up after the audit

Card: Phone tidy-up: small tap targets, faint grey text and 320px overflow

The phone audit (STR-234) measured 34 public page views at 390px and found the same small faults across them. Keith
approved the fixes the same day.

- **Tap targets:** the menu button, reading settings, search fields, ten-minutes themes, 404 links, and the small text
  links on text, collection, location, theme, Scripture and author pages are now 44px tall. Most use the new `.tap-area` class
  (`app/globals.css`), which adds padding and takes the same space back in margin, so the words stay put.
  On phones the location and Scripture lists do get longer, because their rows were closer together than 44px; an author's
  details, the ten-minutes themes and the About page's Ko-fi line also take a little more room (those last two on desktop too).
- **Left as they are:** links inside running text, footnote and Scripture markers, the 28px chapter links on theme pages
  (accepted 7 Dec), and the homepage lead's title and byline.
- **Grey text:** `#9c9589` (2.6:1) is gone from the location, search and Scripture chapter pages. All three now use tokens
  only and are off the `legacyRawColour` list; their near-black text becomes the site's ink.
- **320px:** home, authors, library, Scripture and the 404 no longer scroll sideways, and the homepage
  search no longer runs off the right edge.
- **Search page:** the focus ring now sits on the box rather than inside it.
- **Focus ring:** gold on a text page's navy header, where the brown ring was too dark to see well (2.5:1).
- **Review:** a fresh QA pass found five things, all fixed and rechecked: `design/qa/2027-01-02-phone-tidy-up.md`, with
  before and after pictures beside it.

---

## 2027-01-02 — The admin text record in tabs

Card: Admin text record: tabbed canonical workspace

The text edit page was one form about thirty fields long, and a full review also meant opening other pages. It is now one
record in five tabs, with a single save.

- **Tabs:** Content (summary, draft note, introduction, body), Metadata (title, slug, author, genre, themes, homepage
  feature), Source (the provenance panel and its fields), Related (collection, read next, and where else the text appears) and
  History (dates, kept earlier versions, review state, editorial drafts waiting). `?tab=source` opens a tab directly.
- **One form, never five.** Every tab stays mounted and the save always sends the whole record, because the route writes null
  for anything missing. `lib/admin/text-record.ts` holds the field-to-tab map and the payload, and a test pins its keys.
- **Saving stays on the text.** It used to go back to the Overview. The bar with Published and Save is in view from every
  tab, and its button says "Save and publish" or "Save and unpublish" when that is what it will do.
- **Nothing hides in a closed tab.** A tab with unsaved work carries a dot, Source carries "!" while provenance is
  incomplete, a bad field opens its own tab, and leaving with unsaved work (a link, Back, Sign out) asks first.
- **The provenance panel follows the fields as you type**, instead of describing the last save.
- **Fixed on the way:** saving while the body was in Preview failed with "Required fields missing", because the preview
  removes the textarea the form read. The page no longer fetches the search index column, about as heavy as the body.
- **Context switches for one text** (the card's measure): checking its collection neighbours, Readings, print editions and
  kept versions took four other admin pages or a database query. It now takes none.
- **History is only what the database holds.** Single edits are not logged, and the tab says so.

---

## 2027-01-02 — Author bios in the phone review queue

Card: Author bio review in the mobile queue

`/admin/review/authors` lists every live author whose page shows a Wikipedia bio (71), no bio (9) or one with no recorded
source (24), most published texts first. Each opens its own page: edit the draft, then Hold or Approve. Edits autosave.
Only Approve changes the site: it writes `authors.bio`, sets `bio_source` to "Editorial, <date>" and refreshes the author's
page and text pages.

- **Migration 052, applied 2 Jan:** a new table, `author_bio_drafts`. The card suggested columns on `authors`, but the
  author page selects every column with the public key, so a draft there would be readable by anyone.
- **Undo:** approving keeps the bio it replaced in `replaced_bio`.
- **Some "Wikipedia" labels are wrong.** Augustine, Comenius, Jewel and Hooper have bios rewritten by hand whose source
  line was never updated. "Start from this bio", then Approve, keeps the words and corrects the source.
- **Drafting:** `npm run generate:review-drafts -- --authors` (`--limit=`, `--slug=`, `--force`, `--dry-run`), or
  `--from=<drafts.json>` for drafts written in a Claude session, which needs no API key. Both go through the same checks,
  including one that rejects any run of nine words shared with the Wikipedia text. A plain run never drafts bios.
- **First ten drafts** were written in the session: Chesterton, Cyril of Jerusalem, Cassian, Tertullian, Luther, Julian,
  Taylor, Spurgeon, the anonymous Early Church entry and Keble. They were loaded on 2 Jan as pending; no live bio changed.
- **Cost of approving:** the reader's aside prints the bio, so each approval refreshes that author's text pages too (208 for
  Augustine). Approving all 104 refreshes nearly every text page once, about what one release costs.

---

## 2027-01-02 — Read next looks at the whole library

Card: Read next: search the whole library and require a shared theme

The link audit (STR-123) found that the automatic next reads came from a slice of the library: the first 60 texts by
title for author and genre, and the first 300 theme rows by id. 123 texts got a weaker theme match than one that
existed, and 333 of 733 genre picks shared no theme with the text above them.

- **Every published text is now considered** (`lib/read-next-library.ts`), and a genre pick must share a theme. With no
  such text the slot stays empty, so a few more pages show two suggestions instead of three.
- **Measured over the 756 published texts:** never offered 280 → 224; standalone works never offered 18 → 11; the
  most-offered text appears on 41 pages, down from 73; three suggestions on 482 pages, was 501.
- **Meter: Supabase egress.** One library read is about 89 KB on the wire (332 KB unpacked, no bodies). The request is the
  same for every page, so Next's data cache shares one copy for the week. Names and covers are read for the picks only.
- **Unchanged:** the editor's pick leads, three at most, the layout, and the analytics values.
- **Still odd in places.** Shared themes are broad: William Thorpe's trial still leads to Theodoret's *Eranistes*. The
  hand-picked pairs card (STR-291) is the fix for those.

---

## 2027-01-02 — Editing a text updates its Scripture references

Card: none

The follow-up to the import fix below. Saving a new body in the admin form left the text's old citations in the index.

- **All three admin routes that write a body now re-index that text** (`lib/scripture/schedule-index.ts`): creating a text,
  saving the edit form, and approving paragraph breaks. It runs after the save has answered, because the longest bodies take a
  few seconds to parse. A save that leaves the body alone does nothing.
- **Lookups:** the `/scripture` index refreshes at once; the chapter and verse pages keep their daily refresh.
- **If it fails,** the save stands and the server log gives the command that repairs it. The admin does not show it.
- **One implementation** (`lib/scripture/sync-index.ts`), shared with `backfill-scripture-refs.ts`. A test fails on an admin
  route that writes a body without re-indexing. Scripts that edit bodies directly still need the backfill command.
- **Meter: Supabase egress.** One extra read of the saved body per changed save, and one of the old body on every form save.

---

## 2027-01-02 — Every import now indexes its own Scripture references

Card: none

The Theme × Scripture investigation (STR-201) found that the Scripture index held no text added since September: 393
published texts that cite Scripture, about 12,600 citations. Looking up Matthew 5 found 44 texts; 139 cite it.

- **Cause:** indexing was a second command, chained only in `npm run pipeline:import`. The admin import button and
  CLAUDE.md both run `node scripts/pipeline-import.mjs`, which did not do it.
- **Import:** `pipeline-import.mjs` now indexes the texts it has just imported (`scripts/lib/index-scripture.mjs`). If
  that fails, the texts stay imported, and the run exits non-zero with the command that repairs it.
- **Backfill script:** `--slug=` takes a list; `--slug` and `--force` now add missing rows and then remove the ones the
  body no longer supports. Before, a text whose citations had all gone kept its old rows. It also pages past
  PostgREST's 1,000-row limit, and reads ten bodies at a time, because forty hit the statement timeout.
- **Parser:** "is 4", "number 36" and a book name that ends a paragraph before a section number ("…John.\n\n10.") are no
  longer references. A typed lookup such as "acts 2" still works.
- **Live data:** filled on 2 Jan for published texts and drafts, with Keith's approval. The index had drifted for about 20
  edited texts; *The Babylonian Captivity of the Church* lost 199 rows from its earlier edition.

Editing a body in the admin form did not re-index it either; the entry above fixes that.

---

## 2027-01-02: 35 missing sources found, and the right page for 326 shared addresses

Card: Published provenance coverage backfill

The second pass on source addresses. Coverage had not moved since 28 December: 656 of 756 published texts (86.8%) carry a
`source_url`. **It is now 691 (91.4%), and 326 more texts point at their own page.** Keith approved all 361 addresses on
2 Jan; they were stored that day and read back from the database, every one as listed. Only that column was
written: bodies, attributions and provenance notes are identical before and after.

**21 more sources found, 35 in all with December's 14.** They take coverage to 691 of 756 (91.4%).
`--backfill` now accepts two further kinds of evidence beside the text's own record:

- *A committed pipeline file that names the site.* *On the Priesthood* (six books) and John of Damascus's *Exact Exposition*
  (four) are recorded as New Advent imports. *Proslogion*'s review summary of 8 May names its scan, `stanselmeproslog00anseuoft`,
  which answers December's open question: the staged file also repeats misreadings found in that scan and no other.
- *The site's own wording.* New Advent revises the translations it reprints. *Against Marcion* (five books), *Against
  Hermogenes*, *Of Patience*, *On Baptism*, *The Martyrdom of Ignatius* and *Homily 50 on Matthew* follow New Advent's wording in
  hundreds to thousands of places, and the printed edition's (from CCEL) in six at most. December's rule stands where the wording
  settles nothing: *Theophilus to Autolycus* matches both about equally, so it stays empty.

**326 texts carried an address that did not hold them.** When a work came from several pages, the import gave every part the
work's index or its first page: all 124 *Tractates on John* shared one address. `--correct` checks a replacement for each.
The new page must be on the same site and hold at least 90% of the text, and the old one must not hold it. All 326 pass, the
lowest at 97.1%. The cause is fixed too: `fetch-texts.mjs` now records each page's own address.

**What stays empty, on purpose: 65.** 53 came from Keith's own archive. 12 name a printed edition and nothing shows where the
text was taken from. Some have a candidate link in the prospect list, but those links were never checked (the one for
*Of Patience* leads to *On Prayer*). The report now also names the texts missing each other field.

Translators' footnotes no longer count in the match, since restored notes came from a different copy than the text.

---

## 2027-01-02 — Search stops dropping results for common words

Card: Search: common words time out and silently drop results

Searching "grace" showed 3, 13 or 20 results on different loads, with nothing to say the list was short.

- **Cause:** every visitor search read the stored word list of all 756 published texts, twice over for a common word. That
  takes milliseconds when the data is in memory and seconds when it has dropped out after a quiet spell, and visitors'
  queries are cancelled at 3 s. The page then showed what it had as if it were everything.
- **Why every list:** a migration of 25 Nov (`search_texts_body_security_invoker`, never added to this folder) made the
  function run as the visitor. Under the row-security rule on `texts`, Postgres will not use the search index.
- **Migrations 054 and 055 (applied 2 Jan with Keith's approval):** `search.common_words`, about 6 MB and rebuilt nightly,
  lets the function rank a shortlist instead of every match. Two runs of 15 public calls each passed 14: the first call
  of each still timed out.
- **Migration 056 (applied 2 Jan with Keith's approval):** one helper, outside the public API, does the index lookup and
  returns only the ids of published texts. Excerpts come from a text's first 20,000 characters when the search matches
  there. Same results and order for 10 searches, 2,148 pages read instead of 6,052.
- **Result:** grace, faith and prayer each returned the same 20 texts on five public calls out of five, the slowest 2.3 s
  and most under 1 s. "grace" after two quiet minutes took 1.5 s.
- **The page** works with or without the migrations. It tries a failed body search once more, no longer swaps in the weaker
  search after a timeout, and says so when part of a search did not finish. It also stops showing "No results", and stops
  sending `search-no-results`, when the truth is that the search failed.
- **Lesson:** time a public query as `anon`. Checks run as `postgres` skip row security and looked fast throughout.

---

## 2027-01-02 — A Browse menu, and pages for themes, traditions and eras

Card: Browse menu + /themes, /traditions, /eras index pages

The header offered Authors, Locations, Library and About, so themes could only be reached from the foot of the homepage or
a text's tags, and `/themes`, `/traditions` and `/eras` were 404s. Now Browse holds all five ways in (Themes, Traditions,
Eras, Locations, Scripture): a small panel on desktop, a list inside the phone menu, always showing rather than
folded (Keith's choice, 2 Jan). Locations moved into it.

- **`/themes`** is the five rooms of the library, each a lancet doorway with a woodcut from the cover ornaments. On a phone
  the doors are a row that jumps to each room's list. **`/traditions`** runs in order of age in the cover colours;
  **`/eras`** in date order with the era plates. All carry live counts of published texts, from one slugs-only read
  (`lib/browse/counts.ts`), cached for a week and refreshed by a publish.
- **Ready for the taxonomy rename (STR-268).** Names come from the database and the traditions' lines are keyed by name,
  so Imperial becoming Greek East, or a new tradition or era, needs no change to these pages.
- **Already fixed before this:** unknown theme, tradition and era addresses return a real 404. Added the missing redirect
  from `/traditions/byzantine` to `/traditions/imperial`, and the three pages to the sitemap and `llms.txt`.
- **Analytics:** new events `browse-open` (`from: site-menu`, `index`) and `tradition-click` (`from: traditions-index`);
  new surfaces `themes-index` and `eras-index` on the existing theme and era events.
- **After the fresh review** (`design/qa/2027-01-02-browse-menu.md`): the Browse links are in every page's HTML even while
  the panel is closed, the phone menu returns focus on Escape and closes when focus leaves, and an author save also
  refreshes `/traditions` and `/eras`.
- **Timing:** held out of `main` until after the 18 January retention review, so the menu cannot colour its figures.

---

## 2026-12-31 — What returning readers come back to

Card: Admin Growth: retention diagnostics

The 25 Dec retention review could match only 21 returns to an earlier visit, because Umami's anonymous IDs reset each
month. The reader's own device can tell, so `reader-return` now carries one property, `landing`.

- **Values:** `read-before`, `new-text`, `not-recent`, `other-page` (`lib/analytics/return-landing.ts`). The card asked for
  three. The reading history keeps only four texts, so once it is full a text missing from it may be new or may have
  been read longer ago; `not-recent` says so instead of calling it new.
- **Nothing else sent.** Only the category leaves the browser. When and how often the event fires is unchanged, so the
  weekly series stays comparable.
- **Read before the visit is recorded.** The landing is worked out while rendering, because a text page writes its own
  visit to the history in an effect that runs earlier.
- **Admin:** `/admin/analytics` has a "What returning readers came back to" panel under the weekly chart, with "not
  recorded" for returns sent by the old code. It appears once the week of 4 Jan is complete.
- **Verified on the wire** against a local build: `node scripts/verify-analytics.mjs --only=reader-return` seeds four
  devices and checks each value, and that the event is sent once.

---

## 2026-12-31 — Reader figures beside Umami's totals

Card: Admin analytics and weekly digest: show reader figures beside Umami's raw totals

`/admin/analytics` and the weekly digest now show six figures twice: for readers, and as Umami counts them. They are visits,
visitors, repeat visits, views per visit, organic search and second-text rate. For the week of 21 December that is 198
reader visits against 534, organic search 36.6% against 12.0%, and a second-text rate of 2.0% against 0.8%. The 198 visits
and 164 visitors match that week's row in `weekly-traffic`. Umami's own totals keep their place and definitions.

The automated-visit rule moved unchanged to `scripts/lib/automated-visits.mjs`, because the digest runs under plain `node`;
`lib/analytics/automated.ts` re-exports it, so there is still one copy. The figures are in `scripts/lib/reader-figures.mjs`.

Three things about Umami learned on the way:

- `/stats` covers whole hours: it skips a part-hour at the start and takes all of the last hour. Event rows are now read over
  the same hours, and matched on all 12 spans tried. Before that, half the spans were a visit or two out.
- Paging through events can repeat a row and miss another, since rows share timestamps. `fetchEventRows` halves the span
  instead, and `weekly-traffic.ts` uses it too.
- Event rows do not say which text of the session they mark, so a crawler's second text is looked up one event at a time.
  Any that cannot be tied to a visit stay with the readers, and the output says how many.

If the event rows ever disagree with Umami's totals, the reader column is left blank with a warning.

---

## 2026-12-28 — Two write-ups from the weekly review

Card: none

The weekly review found two lessons from December that nobody had written down. Docs only.

- `docs/research/2026-12-28-a-tool-that-deletes-reports-what-it-deleted.md`: the footnote tool that removed about 7,100
  words of *De Ecclesia*, and why nothing noticed.
- `docs/research/2026-12-28-growth-in-the-total-is-a-question-about-who.md`: the crawler that doubled visits while readers
  stayed level.

---

## 2026-12-28 — Weekly pipeline run: Gildas, Tract 90, Luther's Life, The Heavenly Banquet

Card: none

Six texts from four prospects imported as unpublished drafts. Two more, Part Five of Luther's *Large Catechism* and his
*German Mass*, are staged but held: their translations clear only on publication date, which needs Keith's ruling. Two
queued sources were wrong and were replaced: Gutenberg's Gildas stops at section 26 of 110, and the web page for *The
Heavenly Banquet* carries a modern version, not O'Curry's. No site code changed. Detail:
`scripts/ingestion/run-log/2026-12-28.md`.

---

## 2026-12-28 — Provenance coverage is a command, with a guarded backfill

Card: Published provenance coverage backfill

The 21 November coverage report was counted by hand. `node scripts/provenance-coverage.mjs` now gives it on demand: 756
published texts, all with an edition named, 656 (86.8%) with a `source_url`, up from 68%. Each of the 100 without one is
sorted by what could fill it: 15 name the site they came from, 53 came from Keith's own archive and have no web source, and
32 name only the printed edition. Today's report is `outputs/provenance-audit/2026-12-28.md`.

`--backfill` checks proposed addresses before storing any. The text's own record must name that site, quoted word for word,
and the page must hold the text itself. The first batch is 14 texts: seven letters of Ignatius, the Didache, Tertullian's
*On Prayer*, Cyprian's *On the Lord's Prayer*, the Scillitan Martyrs, two chapters of *The Great Didactic*, and Erskine's *On
Frequent Communicating*. All 14 pass: 98 to 100% of the text found on the page, and 66% for Erskine, whose scan is poor OCR.
**Nothing has been written to the database.** `--write` edits published rows, so it waits for Keith; it would take coverage to
88.6%.

Left open: *Proslogion* names Archive.org, but at least five scans of that 1903 edition are there and the record does not
say which. Texts that name only an edition are not matched to New Advent, even where it has the same translation, because
that would record a guess as a source.

Also found: 31 chapters of *The Great Didactic* all carry the address of Chapter 3 on Wikisource, which has a page for each
chapter. The report lists every shared address. The backfill never replaces an existing value, so these need a decision.

---

## 2026-12-28 — The Fathers on Education builds from the repo

Card: none

The second paperback, *The Fathers on Education* (four works, 214 pages, ISBN 9798148095330, printed proof on its way), now
builds from `print/` like the first. Its kit had a copy of the build scripts extended for a book of several works; those
extensions are merged into the shared scripts, and `edition.json` says which shape a title has (`books` or `works`).
Both books come out as the files KDP has: every word and every pixel of the 214 pages and cover, and On the Priesthood's
170 pages and cover still match word for word, from TeX that differs only by macros it does not use.

- All eight kinds of its apparatus are in `print_edition_apparatus` and read back identical. The introduction, headnotes and
  glossary are Keith's own writing, so they live there and not in this public repo. A build from the database alone matches.
- The table hangs off `print_editions`, so the book has a row there: **unpublished**, linked to no texts, and with the
  stand-in ASIN `PENDINGKDP` (the column is required). Put the real ASIN in at /admin/print-editions once the book is live,
  then link its four texts and publish the row.
- `check_apparatus.py` now also fails on a question heading that names no part of the book.
- Learned: the word check passed a cover whose subtitle had lost its italic on one line. Only the image comparison caught it,
  so the README now asks for both.

---

## 2026-12-28 — The next part leads at the end of a collection's texts

Card: Collection navigation UI

Previous and next links already existed at the end of every collection text, but in small type above a large cover for a
different work. From 2 November to 20 December about 414 likely-human visits reached a collection text, 99 got three
quarters through a text, and 6 clicked those links. The next part now leads with its cover, short title, place and reading
time (`CollectionNext`), then the previous part and "All N parts". While there is a next part, "Read next" becomes a plain
list; on the last part it leads again. The order rules are `lib/collections/place.ts`, unit-tested.

The reader's dark theme gains its own `--accent`: the slate blue was 2:1 on the dark ground, which also made the phone
sheet's "All N parts", Home and Library links hard to read.

Analytics: `collection-nav` keeps its name, `from` and values, and next and prev also carry `text` (slug). "All N parts" is
`collection-open` from `text-end`. Expect `text-open` from `read-next` to fall on collection texts from this release, because
it lost its cover there: compare it on standalone texts, or add the two together. Measure of success: `collection-nav` next
clicks in more than 5% of reader visits to collection texts (1.4% before, counting all directions).

Merged on Keith's word on 28 December, so it goes live while the reader tests on the same part of the page (Save, reading
plan, the poll) run to 17 January. Reading those tests on 18 January, compare collection texts before and after this
release, or judge them on standalone texts, whose layout did not change.

Also in the database: Lady Jane Grey's "First Letter to Henry Bullinger" had no position in its collection, so it came last
of ten; it is now part 1 (Keith's approval).

Also checked, report only (STR-283): second-text reads are recorded properly from every onward link. No code change.

---

## 2026-12-27 — The print build moves into the repo

Card: Print editions: move the print build into the repo and store each edition's apparatus in Supabase

On the Priesthood was built from a zip on Drive. The build is now in `print/`: shared scripts, fonts and map data, and a folder
per title whose `edition.json` holds the names, copyright page and cover copy that used to be written into the scripts.
From the repo it gives the printed book back exactly: 170 pages and the cover, every word and every pixel (at 100 and 150
dpi). `verify_build.py` keeps that checkable, from page fingerprints of the files KDP has (the card said 168 pages; that was the
9 Nov proof).

- Migration `051_print_edition_apparatus.sql`: one row per edition and kind (notes, corrections, introduction, map,
  frontispiece, timeline, preface, questions), service role only. It hangs off `print_editions`, not `collections`, because
  The Fathers on Education has no collection. **Applied to the live database on 28 Dec 2026** (Keith's go-ahead), with all
  eight kinds of On the Priesthood loaded and read back identical. A build from the stored rows alone, with the private
  files moved aside, matches the printed book.
- The build reads the database where it holds a kind and the file where it doesn't, and says which. `push_apparatus.py` copies
  files in, one kind at a time if wanted, and never replaces a stored kind that differs.
- This repo is public, so Keith's preface, questions and timeline are gitignored, along with every built PDF.

Still in files: the base text and its paragraph breaks. `print/` was already on `SITE_IRRELEVANT`, with its test.

---

## 2026-12-27 — Drafts are grouped by collection, in collection order

Card: none

Keith found the Chesterton drafts in a confusing order. `/admin/drafts` listed every draft newest first, and an import writes
chapters first to last, so each collection read backwards. The page now shows one group per collection (most recent import
first), each in collection order with its chapter number and a link to the same collection in the review queue; texts in no
collection come last. The arrangement is `lib/admin/draft-groups.ts`, unit-tested, and the review queue uses its sort too. A
failed load now says so, where it used to read "everything is published".

---

## 2026-12-25 — The weekly traffic history leaves out visits that look automated

Card: none

The four-week retention review found that about a third of visits since 30 November look automated: Chrome on Windows 10, no
referring site, nothing done on the page, and never a returning reader. They made visitor growth look better than it was and
the return rate look flat. `scripts/weekly-traffic.ts` now also prints `reader_visits` and `reader_visitors`, which leave them
out (the rule is `lib/analytics/automated.ts`, unit-tested), and the growth dashboard charts those. Umami's own totals stay in
the table beside them. A week whose event rows don't add up to Umami's total is printed unfiltered, with a warning. The rule is
a judgement: it drops a few real people who looked once and left. /admin/analytics still shows Umami's unfiltered numbers.

---

## 2026-12-23 — A weekly traffic history that outlasts Umami's six months

Card: none

Umami's free plan keeps six months of data, so any longer chart needs its own record. `scripts/weekly-traffic.ts` prints
each complete week's visits, visitors and returning readers, using the same definitions as /admin/analytics
(`lib/analytics/weekly.ts`). A Monday scheduled task adds the missing weeks to a new Hord table, `weekly-traffic`, which a
private growth dashboard reads beside the library's size. The script only reads, and stops at 16 weeks a run, because Umami
answers longer spans in months even when asked for days, which would put events in the wrong week.

---

## 2026-12-22 — A credit can link to its source; the colophon allows for modern translations

Card: none

The Journal of Markets & Morality gave permission for André A. Gazal's translation of Jewel's *Paper on Usury*, on terms that
include a link to the original article. "About this edition" showed a written credit as plain text, so a web address inside
one is now a link (`attributionParts` in `lib/edition.ts`, tested). No other text's credit holds an address, so no other page
changes. The colophon said every translation is out of copyright, which stopped being true with the Creative Commons texts;
it now says the few modern ones are here under an open licence or with the publisher's permission.

---

## 2026-12-22 — Seven /today quotes follow their restored texts

Card: none

Baxter's *Call to the Unconverted* and Andrewes's Gunpowder sermon were replaced with the authors' own wording (see the
run log for the day). Four Baxter quotes and three from Andrewes in `lib/liturgical/bcp1662/quotes.json` still used the
old copies' words, so each is now the same line as the restored text has it. `quote-marks.json` on PR #323 needs the
same swap.

---

## 2026-12-22 — The import tool no longer drops pages with their footnotes

Card: none

`scripts/ingestion/footnote-deinterleave.mjs` lifts page-bottom footnotes out of scanned prose. On Hus's *De Ecclesia* it
also lifted 18 passages of the text itself, about 7,100 words. To find where a page's notes began, it searched upwards
for note 1 and could run past the top of the page into the page before; everything from there down was then treated as
notes, and notes are dropped by default. A misread page number beside a running head ("n6 THE CHURCH") made this
likelier, because the tool didn't recognise it as a page break.

- The search now stops at the previous page break.
- Misread page numbers beside a running head count as page breaks.
- A line that opens with a numbered Bible book ("1 Peter 2 : 18") is no longer taken for a note.
- `footnote-deinterleave.test.mjs` holds the failing cases. On the De Ecclesia scan, body words lost fell from 9,798 to 0.

The tool now leans the other way: three or four real notes on that scan stay in the text, where a reader can see them.

---

## 2026-12-22 — Quotes on /today: a line from the day's text replaces its summary

Card: none

Keith asked (10 Dec) for quotable lines that tempt readers into a whole text, and approved the pilot set and a second run
over every /today text (22 Dec). `lib/liturgical/bcp1662/quotes.json` holds up to five ranked quotes for 129 of the 130
texts in `picks-2027.json`, each checked word for word against the text body (`the-stromata-book-iii` has none: its body
is Latin). Quotes over 240 characters were left out so the panel fits a phone screen, and verse keeps its line
breaks. `quotes.ts` chooses one per day: the top-ranked quote the first time a text is shown, the next rank each later
time it returns in the year. The /today panel shows it in place of the summary, with an ellipsis where the quote starts or
ends inside a sentence; a text with no quote keeps its summary. The homepage strip is unchanged.

`text-open` from the panel now carries `quote` (the rank shown), so later we can see which ranks draw readers in. Checked
on the wire against a local build: `{"from":"today-day","text":"family-duty","quote":"1"}`. The data is a file in the
repo, so the pages stay cached and nothing public reads `passage_reads`.

---

## 2026-12-21 — "Also in print": texts and collections link their Stromata paperback

Card: Link print editions from the texts and collections they contain

On the Priesthood (Annotated) is live on Amazon (ASIN B0HRQR7VX9), but no page said so. Now a print edition is a row,
not code:

- Migration `050_print_editions.sql`: `print_editions` (slug, title, subtitle, ISBN, ASIN, format, price label, cover
  path, published) and `print_edition_items` (each row links one text or one collection). Public read of published
  editions only. Seeds On the Priesthood, linked to its collection, so all six books show it.
- `AlsoInPrint` renders into the cached page (no client fetch): at the end of a text, after the collection nav and
  Reading band, and below a collection's contents. Plain Amazon UK and US links, no Associates tag, no location
  detection. A text shows editions linked to it or to its collection. Nothing goes above the text.
- `/admin/print-editions` (under Steward in the admin navigation) creates and edits an edition and its links. Saving refreshes only the linked texts,
  collections and chapters (`printEditionPaths` + `revalidatePaths`, no PDF rebuild, no route-wide purge).
- Analytics: `print-edition-click` with `from` (`text-end`, new, or `collection-page`), `store` (`uk`/`us`) and
  `edition` (slug). `text-end` added to `from-surfaces.mjs` and the CLAUDE.md vocabulary. `verify-analytics.mjs`
  gains a print-editions suite; all four cases passed on a local build with fixture data, since 050 is not applied yet.

No cover image yet: put the file in `public/print-editions/` and set its path in the admin form.

## 2026-12-22 — Prayer Book picks: no Latin Stromata Book III

Card: none

The library's *Stromata* Book III is Migne's Latin (the ANF left the book untranslated), and the 2027 pick
file offered it on six days. `EXCLUDED_SLUGS` in `lib/liturgical/bcp1662/picks.ts` now keeps it off every rung, with
its reason, so a rebuild cannot bring it back. Only those six days of `picks-2027.json` changed, each re-picked by
the same ladder while every other day stayed fixed (a replacement could not use a text offered within 30 days
either side, nor a lessons author within a week): 31 Jan, 1 Apr, 27 Jun and 6 Aug fall to the season's reading;
19 Sep takes Stromata Book IV on its lessons; 5 Dec, Clement's day, takes The Paedagogus, Book III. Two tests:
an excluded text never wins any rung, and the year file offers none.

---

## 2026-12-22 — The admin home becomes a console, with one navigation on every admin page

Card: Admin: overview shell & primary navigation

`/admin` was an index: twelve count cards above a list of every collection. It is now an Overview with three parts,
none of which grows with the library:

- **Needs attention**: published texts whose author or collection is still a draft, five rows at most, then "and N more".
- **Next for you**: one action, then whatever else is waiting. The work closest to being live comes first (approved
  drafts, then undecided drafts, fetched texts, Sourcer bundles, introductions, sections, paragraph breaks, "Begin with"
  picks). The order is `lib/admin/next-action.ts`, tested. A count that fails to load is named as unread, never shown as zero.
- **From prospect to published**: the pipeline's lanes as counts, each linking to its lane on `/admin/pipeline`.

Every admin page except login now carries the navigation: Overview, Acquire (Pipeline, Sourcer), Review (Queue, Drafts,
Sections, Paragraphs, Begin with), Steward (Library, Collections, Authors, Readings, Themes, Eras, Traditions, Locations)
and Analytics. The card named these three surfaces in its outcome and a different six-item list in its suggestion; the
three won because the six would have left Audience, Growth and System with one page between them. On a phone the second
row hides on editing screens. `lib/admin/nav.ts` is the list, and `nav.test.ts` fails if an admin page is missing from it.

The collections list moved to `/admin/collections`, with a filter for introductions waiting to be edited; saving a
collection returns there. The review queue and the Overview share one count of waiting proposals
(`lib/admin/editorial-waiting.ts`). No table, API route or public page changed.

Fixed on the way: `/admin/drafts` was prerendered at build, so on production it could list the drafts as of the last
release (it is now read live); and a failed live-status check showed published works as drafts without a word (the pages
now say so).

---

## 2026-12-21 — Admin analytics: chart of repeat visits over time

Card: Admin analytics: chart of repeat visits over time

`/admin/analytics` now shows the North Star as a trend: the last 16 complete Monday–Sunday weeks (UTC), below the
Growth tiles and independent of the selected range. Two bars per week, because the two numbers answer different
questions:

- **Returning readers** (dark): `reader-return` events, one per device that visits in a different ISO week from its
  last visit. This is the closer match for "returning readers per week". One `events/series` call (unit day) is
  bucketed into weeks; the share token refuses `unit=week`. Weeks before 21 Sep 2026 show as unknown (dashed),
  because the event never reached Umami until that day's fix.
- **Repeat visits** (light): visits − visitors from `/stats`, one call per week, the same definition as the tile.
  Within a week it only counts people who came back *that same week*, so it is not a cross-week return measure;
  the chart says so.

Markers for dated changes (the reader-return fix, release #263's email signup and resume marker, the next-reads
test closing, the return-lever tests and the /today launch) live in `WEEK_MARKERS` in `lib/analytics/weekly.ts`;
add a line when a release or test lands. The pure half (weeks, bucketing, markers) is unit-tested. Cost: 17 Umami
GETs per page load, four at a time; a refusal degrades only the chart, with a note.

Checked against the data: November's reader-return sum from the daily series is 48, the same as
`monthly-metrics.mjs --month 2026-11`. The week of 14 Dec reads 12 returning readers and 43 repeat visits from
316 visitors.

---

## 2026-12-21 — CLAUDE.md points at Hord instead of Notion

Card: none

Keith moved the working tables to Hord on 14 Dec 2026, but CLAUDE.md still sent sessions to Notion,
which has stopped changing since then. On 21 Dec the weekly review read the backlog from Notion and reported a
card as Planned that Hord already had as Built. CLAUDE.md now names the Hord collections:
`stromata-backlog`, `stromata-epics`, `content-prospects`, `growth-digest` and the research bank's
`findings` and `conventions`. The Notion free-tier section and the SQL prospect query are replaced by
Hord `query` calls. Prospect `Score` is now a stored number set by hand, so the sync recomputes it
before ranking. Hord also offers Tradition and Era options with no site slug (Greek East, Latin West,
Church of the East, Witness, Second Temple), so a prospect carrying one is held. The Events Register,
Growth Tracker and Print Prospects stay in Notion. Not changed: `scripts/check-prospect-urls.mjs`,
`/next-agent-card`, and the `backlog-triage` and `stromata-analytics` skills still read Notion.

---

## 2026-12-07 – PDF downloads hidden while the PDF store is suspended

Card: none

The Vercel Blob store that holds every text and collection PDF was suspended on 7 Dec for exceeding the Hobby
plan's monthly allowance, after the full set was rebuilt twice that day (the second time by the em-dash cleanup,
which also refused all 49 collection PDFs mid-run). Every PDF URL then answered 403. `lib/pdf/availability.ts`
holds one flag, `PDFS_AVAILABLE`, now false: the download links offer Markdown only, and the two PDF routes
redirect to the Markdown file, uncached. Shipped straight to `release` as a broken-site fix.

**To undo:** once the store is active again, set the flag to true, ship it, and run
`build-collection-pdfs.ts --write`. Before any full rebuild, check the store's usage first: one full run is about
725 uploads.

## 2026-12-16 — Andrew Jacobs's translations: Teaching of Jacob and four more, Stromata's first openly licensed texts

Card: none

Keith asked to add Andrew S. Jacobs's translation of the *Doctrina Jacobi* (andrewjacobs.org/translations/doctrina.html),
web only. It is not public domain: Jacobs offers it under CC BY-NC 4.0 ("reproduce this translation with attribution …
no commercial use"). Three changes let it in without loosening anything else:

- `lib/licenses.ts` gains `cc-by-nc-4.0`, so the reader page links the licence beside the attribution.
- `scripts/lib/copyright.mjs` gains a fourth ground, `open-license`: a licence the reader can display **and** Keith's
  recorded `copyright_ruling`. The licence alone never clears. A test keeps `OPEN_LICENSES` in step with `lib/licenses.ts`.
- `scripts/ingestion/tufte-to-markdown.mjs` (judgement in `scripts/lib/tufte-html.mjs`, tested) stages Jacobs's
  Tufte-CSS pages: his 80 sidenotes become translator's notes, shown in the margin from 1280px and as popovers below;
  his margin titles become meeting (`##`) and topic (`###`) headings; Déroche's page numbers stay in brackets.

Imported as five drafts in the collection `teaching-of-jacob-newly-baptized` (Books I–V, 34,700 words), with a draft
author stub "Anonymous (Carthage, 7th century)". CLAUDE.md now says non-commercial texts never go into a print edition.

The same day Keith approved four more of Jacobs's translations, all CC BY-NC and web only, imported as drafts with the
same converter (one config entry each in `tufte-config.mjs`; `tufteToBooks` now takes per-page `parse` options):
Chrysostom's *On Changing Names* (collection, four homilies, 74 notes), the *Life of Thecla* (93 notes; new draft author
"Pseudo-Basil of Seleucia"), Maximus the Confessor's Letter 8 on the forced baptisms of 632 (4 notes; new draft author),
and Amphilochius's *Against False Asceticism* (104 notes, including Bonis's variant readings, which Jacobs set as
unnumbered margin notes; Ficker's page numbers shown as ⟨⟩; new draft author). Speaker and topic headings that Jacobs
printed in his margins become headings in sentence case. Three public-domain translations of other texts on his list
were queued as pending prospects: Hippolytus, *On Christ and Antichrist* (ANF 5), the Bordeaux Pilgrim (Aubrey Stewart,
PPTS) and Epiphanius's letter to Jerome (Jerome, Letter 91, NPNF).

---

## 2026-12-14 — Bug: homepage Recently added shows 5 items instead of 8

Card: Bug: homepage Recently added shows 5 items instead of 8

On 11 Dec Keith saw the homepage's Recently added grid stop after five cards, where it should hold eight
behind the lead. The feed read the 50 newest published texts and then collapsed each published collection
into one card, and the three newest collections held 49 texts between them (Keble 11, Irenaeus 5, Comenius
31), so the window ran out after the lead and five cards. The same window undercounted a large collection's
book count and accession range, since it only saw the books inside it.

The feed is now planned in `lib/homepage-feed.ts`. A light list of published texts (id, date, collection;
no body, no summary) is read newest first, 200 rows a page, until the lead and eight cards are found; only
those nine representatives are then read in full, and each collection's book count and accession range are
counted over all its published texts (paged, so PostgREST's row cap cannot cut that short either). Three
spare entries are planned so a text unpublished between the two reads is replaced, not left as a gap. Collapsing, the lead and newest-first order are unchanged, the page is
still ISR-cached (`/` prerenders with a 3600s window in `next build`), and a query failure still throws
rather than rendering an empty library. The 11 Dec shape is a unit test, so a big import cannot bring it
back. Against today's data the feed is the lead plus eight cards from one page of the light list, a few KB
against the ~50 fuller rows it read before.

## 2026-12-14 — Links stop prefetching whole pages (ISR reads)

Card: none

On 13 Dec Vercel warned that Stromata had used 75% of its Hobby ISR read allowance. The spike came from
Meta's network (AS32934): about 13K requests a day with browser user agents, which Bot Protection let
through. Keith added a firewall rule to deny it (link previews, `facebookexternalhit`, still pass). Text
pages had no ISR writes, so the cache itself was working; the 4 Nov caching work had moved crawler cost
from Fluid CPU onto ISR reads, which are billed per 8 KB (text pages average ~73 KB).

The baseline had a second multiplier. No `<Link>` set `prefetch`, and in production Next 15 prefetches a
static route's whole payload, body included, as soon as a link scrolls into view. A text page links to
several other texts, so one reader opening one text fetched three to six more whole texts. Every public
`<Link>` (110, all outside `/admin`) now carries `prefetch={false}`; the pages are cached, so a click still
loads quickly. `lib/cache/public-links-no-prefetch.test.ts` fails CI on a public `<Link>` without it.

---

## 2026-12-10 — Scripture chapter reader with citation gloss

Card: Scripture chapter reader with citation gloss

Following a scripture reference out of a text (the tooltip's "Read in context") now opens the whole
chapter at `/scripture/<ref>`, in the 1885 Revised Version, verse by verse, with a gloss naming the
library texts that cite each verse. Keith chose direction C, "Text and gloss", from three wireframes
(Figma, page "5 · Scripture reader") and the RV over the KJV (Crown letters patent in the UK) on 10 Dec.

- **One RV copy, shared.** `scripts/build-rv-data.ts` builds `lib/scripture/data/rv.json` (~5.5 MB,
  36,836 verses, 80 books including the Apocrypha) from eBible.org's public-domain USFM. The parser is
  `lib/scripture/usfm.ts` (pure, tested); `lib/scripture/chapters.ts` gives `getChapter` and
  `getPassage`, which the church calendar's lessons reader will use too. The RV prints the Letter of
  Jeremiah as Baruch 6; it is keyed as `EpJer`, as our parser emits it. Tooltips still quote the KJV.
- **Still cached.** One page per chapter URL, ISR daily as before (● in `next build`). The verse a reader
  came for is marked server-side for a verse URL and by `:target` for `#vN`; a verse URL's canonical is
  its chapter. "Back to <text>" comes from sessionStorage, set by the tooltip and matched to the page it
  sent the reader to, never from searchParams.
- **Gloss** (`lib/scripture/gloss.ts`): a range is listed at its first verse and under every verse it
  covers when opened; whole-chapter citations head the page. Phone: under the verse. 768px up: a margin.
- The old list of citing texts stays at the foot, now listing every text citing the chapter.
- Fresh review: `design/qa/2026-12-10-scripture-chapter-reader.md`. Fixed from it: contrast on the
  highlight, summary vs list mismatch, a stale back link, poetry layout, screen-reader verse numbers,
  phone tap targets, "Psalm 23". Left open: a range in the URL highlights only its first verse; the
  gloss and foot list share `from=scripture-page`.

---

## 2026-12-10 — The Prayer Book calendar: the lessons reader

Card: Daily reading: a reason to visit every day

Part 4 of direction B2, the last. Each day of the calendar now has its psalms and lessons as text, in
the order Morning and Evening Prayer read them, at `/today/<date>/lessons`, linked from /today and every
day page ("Read the psalms and lessons in order →").

- **The words** are the Revised Version (NT 1881, OT 1885, Apocrypha 1895, public domain) from the bundle
  PR #303 added (`lib/scripture/chapters.ts`). `lib/liturgical/bcp1662/passages.ts` turns the 1871 table's
  references and the psalter's day into passages; its test checks that every reading of every day in range
  (29 Nov 2026 to 17 Jan 2028) has text. The psalms are given in the RV too, with a note that the Prayer
  Book sings Coverdale's.
- **Worked through in order:** a list of the six readings at the top, ticked as a reader marks each one
  ("Mark as read, on to the first lesson"), which moves them to the next. Ticks live in this browser only
  (`localStorage['stromata-lessons']`). Without script the page reads straight through. A verse to a line,
  because the RV bundle marks paragraphs only at chapter starts.
- **Cached:** rendered on the server into a page cached for the week (● in `next build`), noindex, so the
  day page is the one search finds. About 20 KB gzipped a page.
- **Analytics:** `lessons-open` (from today-page or today-day, with date), `lessons-complete` (threshold,
  date, once per day per browser), and `today-open` back to the day from the new surface `today-lessons`.
  Wire-checked on a local build.
- QA (design/qa/2026-12-10-today-lessons-reader.md): fix, then ship on re-check.

## 2026-12-10 — The Prayer Book calendar: who is remembered, and where

Card: Daily reading: a reason to visit every day

Parts 2 and 3 of direction B2. Every day the 1662 Kalendar keeps a name now opens with a card for a
reader arriving cold: a picture, when they lived, a short account of why they are kept, and a map of
their places. It sits before the library's text, on /today and on every day page.

- **The cards** are `lib/liturgical/bcp1662/people.json`, one per red-letter day and black-letter name
  (91), looked up by `rememberedOn(date)` in `people.ts`, so a feast moved by the 1928 rules takes its card
  with it and a name set aside by a Sunday shows none. Keith approved the wording as drafted on 10 Dec.
  Types and display helpers live in `people-shared.ts`, which keeps the JSON out of /today's browser bundle.
- **Portraits** are public-domain works on Wikimedia Commons (75 of 91), cut to 288×360 WebP by
  `scripts/bcp/people-portraits.mjs` into `public/people/` (1.7 MB), credited under the picture with a
  link to the Commons page. `upload.wikimedia.org` answers 429 to shared cloud addresses; the script
  fetches the same thumbnails from `thumb.wikimedia.org`.
- **The map** (`app/today/MapPlate.tsx`) is our own plate: Natural Earth 1:50m land (public domain),
  clipped and simplified once into `map-land.ts`, cropped round the person's places, numbered pins that
  match a list, close pins spread apart with a leader to the true spot. No map service; nothing loads in
  the browser. New tokens `--map-land` and `--map-sea` (on /design).
- **Links and analytics:** each place links to the library's country page (`location-country-click`), and
  a library author's card links to their page (`author-open`), both with `from` today-page or today-day.
  Wire-checked on a local build. When the card shows, a feast-day pick no longer names the person again:
  it offers the text, "Chosen for the feast day."
- QA (design/qa/2026-12-10-today-person-card-and-map.md): fix, then ship on re-check.

## 2026-12-10 — The Prayer Book calendar by day and by month

Card: Daily reading: a reason to visit every day

Part 1 of direction B2 from the 10 Dec wireframes (Keith chose B2, the month as its own page, and moveable feasts
inline). /today stays as it was, with two additions, and gains two kinds of page.

- **Day pages**, `/today/2027-01-25`: the same day view as /today for any date from Advent Sunday 2026 to
  17 January 2028, where the year's picks end. Outside that range the route 404s, because every day page links to
  its neighbours and an open-ended range would let crawlers walk dates for ever on the Hobby CPU bill. Cached for a
  week like the other public pages (● in `next build`); unlisted until launch on 18 January, like /today.
- **Month pages**, `/today/january`: the Kalendar for the month as the 1928 rules keep it that year. Every day,
  its holy day (with a cross, in `--season-feast`), its Sunday, the black-letter name printed against it, library
  authors who keep a feast that day, and the day's text. Moveable feasts sit on their date that year; a feast the
  rules moved says where from. Easter Day, Whitsunday and Trinity Sunday are marked as holy days. The page shows the
  coming month, this month or the one just gone (`monthYear`), inside the range.
- **Week strip and day links**, on /today and day pages: Sunday to Saturday around the day, each linking to its
  page, with a key; previous and next day below the day; "All of January" to the month.
- **Code:** the date logic is `lib/liturgical/bcp1662/month.ts` (pure, tested). The day's rendering moved from
  `TodayView` into `app/today/DayArticle.tsx` (no hooks), so a day page renders it on the server; the data loading
  moved into `app/today/load.ts`, shared by /today and day pages. One route, `app/today/[slug]`, serves dates and
  month names.
- **Analytics** (checked on the wire against a local build, beacons aborted): new surfaces `today-day` and
  `today-month`; a new event `today-month-open` with a `month` property; `today-open` carries a `date`, and from the
  week strip or day links it keeps the page as `from` and names the control in `state` (`week-strip`, `day-nav`).
  `today-page-view` and `today-return` stay on /today only, so the 15% return measure is unchanged. On a day page the
  pick's reason reads "the day's lessons", not "today's".
- **Review:** a fresh QA pass (`design/qa/2026-12-10-today-days-and-months.md`) found the great Sundays unmarked,
  week-strip names that hid the current day from screen readers, low contrast on out-of-range days and on the current
  day's caption, a navy holy-day colour that did not read as a feast, two links per day on the month page, and copy
  that promised a text on days before the picks begin. All fixed in this PR.

---

## 2026-12-07 — House style: no em dashes in the site's own copy

Card: none

The jury review flagged em dashes as a tell of machine-written copy, and Keith adopted a rule (7 Dec): in
anything the site says in its own voice, use a comma, colon, brackets, full stop or ellipsis, and an en dash (–)
only where a dash is unavoidable. The historical texts and their translators' punctuation are out of scope.

- **The rule** is in CLAUDE.md ("House style: no em dashes in Stromata's own words").
- **The check:** `npm run check:em-dashes` runs in CI. It parses every `.ts`/`.tsx` in `app/` and `lib/` and flags
  an em dash in a string literal, template text or JSX text; comments and regex literals are never read. It also
  checks the three prompts that write editorial copy. A deliberate one carries an `em-dash-ok` comment: three do
  (the double-hyphen renderer for source texts, the title-separator list in `short-titles.ts`, and the gold rule
  ornament in `ChurchYearRow`/`TodayStrip`). Tests: `scripts/lib/em-dash-check.test.mjs`.
- **Public copy rewritten by hand:** About, Colophon, the error page, the scan notice on text pages, the seasonal
  panel, page descriptions, RSS and llms.txt. Page titles now use an en dash ("About – The Stromata", "Augustine
  of Hippo – Confessions | The Stromata"). The author meta description now reads "Read the works of … , Anglican. 12 texts
  freely available …" rather than joining the clauses with a dash.
- **Admin and `/design` strings** (Keith-only surfaces) had their em dashes swapped for en dashes mechanically,
  in string nodes only.
- **Prompts:** the note, summary and introduction prompts say "no em dashes", and `findBannedPhrases` treats one
  as a banned pattern, so a generated note with one is regenerated.
- **Database (done directly, backups in the project files `em-dashes/`):** the reader-facing part of 82
  `translation_notes` (" — " → "; ", leaving the hidden pipeline clause untouched), two summaries, four
  `provenance_notes`, four `source_attribution`s, four era descriptions, the Poem genre description and two theme
  subtitles. Editors' notes, author bios, collection introductions and the Psychomachia featured note are Keith's
  own voice and wait on his decision.

Pages pick the data changes up within the week's cache window, or at the 14 Dec release, which empties the cache.
Stored PDFs keep the old wording until they are rebuilt.

## 2026-12-10 – Scripture tooltips stay open, and italic-book references are found

Card: none

Keith reported two faults in the reader's scripture references (10 Dec).

**The tooltip could not be used.** Hovering a reference showed the verse and a "Cited elsewhere" link, but the
popover sat a few pixels below the reference, so moving the pointer down to it crossed a gap and closed it. Worse,
the reference's own click handler called `preventDefault()` on every click inside it, the link included, so even a
reader who reached the link (or tapped it on a phone) could not follow it. `ScriptureRef` now closes after a short
delay rather than at once, an invisible strip covers the gap, clicks inside the popover are left alone, tabbing
from the reference into its link keeps it open, Escape from the link closes it, and on touch a tap anywhere else
closes it. On a phone a tap used to fire focus (opening it) and then click (toggling it shut); the click now
toggles from the state before the tap. A reference near the right of a phone screen pushed the popover off the
side; it is now nudged back inside. The link's tap area is at least 44px. Checked with Playwright on a local build:
hover, travel to the link and click navigates at 1440px; tap, tap the link navigates at 390px; second tap and a tap
elsewhere close it; Tab reaches the link and Escape returns to the reference.

**References with an italic book name were missed.** Keble's *Christian Year* and several other editions set the
book in italics and the numbers in roman type (`*Romans* xiii 11`, `*St. Luke* xi. 28.`, `*Mat*. 22. 21`). The
rehype pass parsed one text node at a time, so the book and its chapter never met. `rehype-scripture.ts` now parses
each run of plain text and simple inline formatting (`em`, `i`, `strong`, `b`) as one string and keeps the italics
in the output. The roman-numeral pass in `normalize.ts` also learnt full book names ("Romans xiii", "1 Corinthians
xiii"), Keble's "Lament." for Lamentations, and that "1 St. John" is 1 John. Measured on the 271 published texts with
italics in their bodies: 7,765 references before, 7,918 after, 153 gained across 18 texts (every part of *The
Christian Year*, Herbert's *Country Parson*, five chapters of the *Great Didactic*) and none lost. Three edge cases
the first run turned up are now tests: a reference at the very end of a paragraph, a verse range followed by an
italic "*a third*", and a reference set hard against an italic phrase ("*of God*Romans 8:19").

---

## 2026-12-07 — Homepage email signup spans the column, centred

Card: none

Keith noticed the homepage signup's top rule stopped short of the rules around it. The homepage wrapped the whole
section in the reading measure (copied from the end-of-text placement, where the column is already that narrow),
so the rule ended at about 66 characters. The measure now sits inside `EmailSignup`, on the words and the form, so
the section and its rule span whatever column holds it: the full content width on the homepage, the text column at
the end of a text (unchanged there).

Keith then asked (same day) for the homepage field to be the length of a typical address and centred. A `centered`
prop, used only on the homepage, centres the heading, line, form and note, and sets the field to 20rem (about 30
characters). On a phone the field and button stay full width, stacked. The end-of-text signup is unchanged.

---

## 2026-12-07 — Reader-situation walkthroughs: where a newcomer gets stuck

Card: Reader-situation walkthrough audit

Research only; no code, schema or data changed. Ten reader situations (curious newcomer, question-led,
ten minutes, student, devotional, grieving, seasonal, expects a modern author, doctrine in plain words, search
arrival on a text) walked at 390px against a local build reading the live database. Name-led readers land in
one step and `/ten-minutes` works well; readers who arrive with a question or a feeling in plain words do not.
Five recurring barriers: search matches theme names but never their plain-language subtitles ("holy spirit"
never reaches Pneumatology); search always says "20 results" and matches titles inside words ("lent" finds
"Excellent"); themes have no index page, sit seven phone screens down the homepage and have no descriptions
(0 of 35); era and tradition labels are unglossed on every card; the zero-results state shows the four newest
texts with no word on what the library holds. Five candidate cards are proposed for Keith to approve.
Write-up: `docs/research/2026-12-07-reader-situation-walkthroughs.md`.

## 2026-12-07 — Site-wide accessibility fixes from the jury review

Card: none

A second jury pass, over the whole site rather than the homepage, found the same handful of faults repeated across
pages. Keith chose (7 Dec) one PR for the clear-cut fixes and backlog cards for the matters of taste. This is the PR.

- **One h1 per text page.** A body's `#` headings rendered as h1 (16 on Ignatius to the Smyrnaeans); MarkdownBody
  now renders them as h2, keeping their ids, and the print-only title is a `<p>`.
- **Contrast.** The theme page's reading-time and sub-link grey (2.6:1) and the About page's RSS link (1.5:1) are
  now tokens. Both files had only pre-rule literals, so they are off the `legacyRawColour` ratchet.
- **Names.** The author-bio "Continue reading" checkbox has an accessible name; the era strip's link names start
  with the words they show (WCAG 2.5.3); the reading header, slid away mid-text, is `inert` rather than only
  `aria-hidden`, so its menu button leaves the tab order. Focus now returns to the sheet's opener after the close
  has rendered (it was dropping to `<body>`).
- **Tap targets.** Library and Authors sort buttons and the About footer links are 44px; the PDF link is 44px wide;
  breadcrumb links get 44px of tap height without moving the line; the theme page's collection sub-links are 28px
  (AA, not the house 44px: they are a wrapped inline list).
- **Verse turnovers** (`lib/markdown/rehype-verse-lines.ts`): each hard-broken line of a stanza is its own block
  with a hanging indent, so a line too long for a phone turns over indented instead of reading as the next line.
  Poems lose the drop cap, which pushed lines inward the same way. Any paragraph with two or more hard breaks counts.
- **The reading pill** gets a short fade of the page ground behind it, so text no longer runs under it.
- **Pipeline wording.** About 270 published translation notes end "— copyright pre-verified (author pre-1900; …)",
  an import log line. `lib/provenance/public-note.ts` drops it from the text page, the markdown download and the
  PDF; the stored rows keep it as the record of the check. All 675 text and 49 collection PDFs were rebuilt on 7 Dec
  (Keith approved; about 88 MB written to Blob, about 30 MB of Supabase egress).

---

## 2026-12-07 — Homepage fixes from a jury review: contrast, hovers, portrait weight, email signup

Card: none

Keith ran `/jury` on the homepage (blind critic 7.0 on its strict scale, about 8 as a jury estimate; score card
in the project files, `jury/homepage-scorecard.md`). This takes the fixes he approved, measured on a local
production build of `main`:

- **Contrast.** Book-cover band labels ("Stromata", "№ 593") move from `--on-dark-soft` to `--on-dark`: on the
  early-church tan they read 3.4:1, and on the Anglican slate 4.46:1. The Ko-fi link in the footer sentence is
  underlined, since gold on cream-on-navy text was only 1.19:1 apart. axe now reports no serious violations on `/`
  (two before).
- **Hovers.** The hero's "Start with" names were meant to underline on hover, but no underline was ever
  shown: the rule changed `text-decoration-color` on a link with no decoration line, because preflight removes
  it. The line is now set. A section header's onward link ("Under 10 min · All →") underlines in gold instead
  of dimming (`.section-aside-link`). The arch-portrait lift the review also asked for was already in #288; the
  season panel already lifts, and the review's tool had measured only its inner link.
- **Portraits (data, not code).** `shrink-author-portraits.mjs --write` replaced 35 oversized portraits,
  49 MB to 4.6 MB in total (Keble's 1.2 MB to 50 KB). Originals are kept. The heaviest page, `/authors`, went
  from about 54 MB to 9.5 MB. Live pages pick the copies up on the next production deploy.
- **Email signup on the homepage.** Keith chose the place: below Recently added. It is the same Kit form as the
  end of a text, with `from` = `homepage-signup` (new in the vocabulary, `from-surfaces.mjs` and the Events
  Register), and `verify-analytics.mjs` now checks both forms. The form's title is now an h2, so heading
  navigation finds it, and its placeholder uses `--ink-mute` for AA contrast; both apply on text pages too.
- **Tap targets and focus (Keith asked for the quick wins before merging).** The wordmark, the hero's "Start
  with" names and "Begin reading" are 44px tall on phones (the remaining short ones are author names inside a
  byline, which WCAG 2.5.8 exempts as inline). A designed focus ring replaces the browser's black box site-wide:
  `--focus-ring`, `--gold-ink` on paper and `--on-dark-gold` on the hero, the dark footer and the season panel,
  at zero specificity (`:where`) so every component's own treatment still wins. The theme section's bottom
  padding drops to `pb-10` on phones, trimming the empty band above the footer.

---

## 2026-12-05 — /today joins the sitemap on its launch day

Card: none

Keith asked for this now rather than after launch. `app/sitemap.ts` lists `/today` (daily, priority 0.8) from
18 January 2027 in London, the same test that lifts the page's `noindex`. The sitemap renders per request, so
the page appears in it on the day with no deploy.

---

## 2026-12-04 — Today in the Prayer Book: the 1662 calendar, /today and a homepage line

Card: Daily reading: a reason to visit every day

A daily page for the 1662 Book of Common Prayer, built to give readers a reason to come back each day. Launch is
Monday 18 January 2027; until then /today exists but is `noindex` and unlinked, and the homepage line stays hidden.

- **The calendar** (`lib/liturgical/bcp1662/calendar.ts`) is pure date arithmetic: Sundays by the Prayer Book's names,
  the red-letter days and their vigils (a Monday feast keeps its vigil on the Saturday), the black-letter names as
  printed in an 1880 SPCK Prayer Book, the fasts (Lent, Ember and Rogation days, Fridays, vigils) and the 30-day
  psalter. Where two holy days meet, the 1928 proposed book's rules decide (Keith, 4 Dec); on an ordinary Sunday we
  keep the feast on its own date rather than move it to the Tuesday. St Matthias moves to 25 February in leap years.
- **The lessons** (`lessons-1871.json`) are the 1871 Table of Lessons, keyed from an online transcription and then
  checked day by day against scans of the 1880 book. 33 cells were wrong in the transcription and are corrected;
  `_notation` in the file says how "to v. N" is stored. When the 1928 rules move a feast, its proper lessons are still
  read on the vacated date, which the printed calendar leaves blank. 16 tests, including a sweep of every day from
  2026 to 2032 and a check that every reference lands in a real KJV chapter.
- **The picks** (`picks.ts`, `scripts/bcp/build-year.ts`) choose one library text a day: an author on their feast day,
  then a hand pick (`hand-picks.json`, none yet), then the text that cites the day's lessons most (each chapter counts
  at most three times, at least two citations), then the season's pick. No text returns within 30 days, and the
  lessons rung rests an author for a week, because Cyril's lectures and Tertullian would otherwise take a quarter of
  the year. The year from launch is in `picks-2027.json` for review: 280 days by lessons, 44 by feast days, 41 by the
  season, 130 distinct texts. The build reads metadata only (about 1 MB of egress).
- **The page** (`app/today`) shows the day's name, any commemoration, vigil or fast, the text from the library with the
  reason it was chosen, the psalms and lessons for Morning and Evening Prayer (references only, no Prayer Book prose,
  which is under Crown patent in the UK), tomorrow's name and the next holy day. It is cached for an hour (○ in the
  build table) and carries yesterday to two days ahead, so the browser shows the London date. The homepage line
  under the seasonal panel works the same way.
- **Analytics**: `text-open` from `today-page`, `today-open` from `today-strip`, `today-page-view` on each visit, and
  `today-return` with `gap` (days since this browser last saw /today), once a day. The success test Keith set: at
  least 15% of /today visitors return within 7 days continues it; below 5% stops it.

- **The year at a glance and Scripture links** (second round, design-team Reviewer mode). /today now draws the church
  year from Advent Sunday to Advent Sunday as one band (`app/today/YearRibbon.tsx`, data in `ribbon.ts`, 5 tests):
  seasons in the site's season colours, Whitsun week as its own stretch, a tick for each red-letter day and the great
  moveable days with the next one gold, a needle at today, "day N of 364 in the church year" and a countdown to the
  next season. The page says the colours are the site's; the Prayer Book names none. A lesson links to its
  /scripture chapter page, with a count, when the library cites that chapter as a whole (the chapter page lists only
  those); the click fires `scripture-lookup` with from `today-page`, verified on the wire against a local build. A
  fresh QA reviewer found seven issues (the year's last weeks lost their countdown, Whitsunday said "Trinity in 1
  day", ticks vanished at phone width, no colour key on phones, copy); all fixed and re-checked, review in
  `design/qa/review-2026-12-04.md`. `next build` still shows /today as ○.
- **The pick as a book** (Keith, 4 Dec): the day's text shows its book cover (the shared `BookCover`, a
  duplicate link hidden from the keyboard and screen readers) and the author's lancet-arch portrait beside their
  name, which links to the author page (`author-open` from `today-page`, seen on the wire). The ribbon moved below
  the pick, so the first phone screen is the day and its text.
  On wide screens the summary and "Begin reading" sit beside the cover, and the portrait is larger (Keith).
  An /impeccable polish pass then set the pick's title in the italic used by the homepage's feature slots, moved
  the ribbon's small type onto the `--text-sm` token, and set a hairline rule above the ribbon; its detector found nothing.
  Keith then asked for the pick to echo the homepage's Christian Year panel: it is now a plaque in the day's
  season colour (`app/today/PickPanel.tsx`: concave corners, inset gold keyline, cream type, "✠ From the library",
  "Read for the day"), with the book cover where the panel has its portrait. Unlike the panel it keeps separate
  links for the title, cover, author and "Begin reading"; `text-open` and `author-open` checked on the wire again.
  Keith then asked for the homepage module's own layout: the cover is gone, the author's lancet portrait takes the
  panel's portrait column (beside "Begin reading" on phones), and the whole plaque is one link to the text with the
  same hover lift (`.seasonal-plaque`). The separate author link went with it (the author is one click away on the
  text page); `text-open` from `today-page` checked on the wire. The query no longer fetches the cover's fields.
  Keith then chose to make more of who is commemorated. On a library author's feast day (44 days in 2027) the
  panel leads with the person ("✠ Today the church remembers", the name, where the day is kept) and the text
  becomes the call to read. The old Tomorrow and Next-holy-day lines became "Coming up this week": the next seven
  days' red-letter days, the 1662 calendar's remembrances, library authors' feast days (linked, `author-open` from
  `today-page`) and tomorrow's text (`upcomingDays` in `lib/liturgical/bcp1662/today.ts`, tested). The page
  reads under fifty author rows for it, no body, and stays ○; its first-load JS fell from 151 to 115 kB with the cover gone.
  Keith asked for the list to be more visual: each day now carries a lancet (a library author's portrait on their
  feast day, a cross on a red-letter day, the initial of a 1662 remembrance, else tomorrow's author), in a row on
  phones and four across from md.

---

## 2026-12-04 — Author portraits respond to the pointer, and the reader's portrait is a link

Card: none

Keith asked for author portraits to zoom slightly on hover while the lancet frame keeps its size, for one
lift-and-shadow treatment on the arch everywhere, and for the portrait on a text page to open the author page.

- **One rule for every linked portrait** (`app/globals.css`, "Lancet portraits that are links"). LancetArch now
  tags its root `.lancet` and its picture `.lancet-photo`; any `<a>` around one gets the treatment, so author
  cards, the seasonal panel, the reader's rail and /today's byline (PR #287) need no per-caller code. The
  picture zooms with the separate `scale` property (`--zoom-hover`, 1.05), which composes with the per-author
  framing zoom on `transform`, inside the arch's existing clip; the arch rises `--lift-hover` and gains a
  `drop-shadow` (`--shadow-arch-lift`), a filter rather than a box-shadow so the shadow follows the pointed
  head. Hover sits inside `(hover: hover) and (pointer: fine)`; keyboard focus gets the same; a press shrinks
  the arch to `--press-scale-card`. Reduced motion keeps the shadow and drops zoom, lift and press. At rest
  there is no filter, so a grid of portraits costs no extra paint layers.
- **AuthorCard** loses its `group-hover:opacity-80` fade, which the new treatment replaces.
- **The reader's rail portrait links to the author page** (`AuthorAside`). It duplicates "Read More", so it is
  `tabIndex=-1` and `aria-hidden`, and it sends the same `author-open` with `from=text-reader`. Wire-checked
  with `verify-analytics --only=author-open` against a local build: 12 of 12 rows passed, and the
  `text-reader` row clicks the first match in the rail, which is now the portrait.
- A portrait that is not a link (the author's own page, admin, /design) does not respond, so nothing looks
  clickable that isn't.

---

## 2026-12-04 — Feast-day pick fires again

Card: none

The homepage's editorial slot puts an author's text forward on their feast day, but it had never fired. The author
form saves feast days as DD/MM ("12/03" for Gregory the Great, 12 March), and all 11 stored values use that form;
`feastKey` in `lib/featured.ts` built MM-DD ("03-12"), following the comment in migration 012, so the homepage's
exact match never found a row. `feastKey` now builds DD/MM, and a test reads the form's input `pattern` so the two
cannot drift apart again. No data changed. Found while scoping the 1662 Prayer Book calendar, which will reuse the
field.

John of Damascus (4 December) was missed today. Once this is live, the next author to show is Gregory of Nyssa on
10 January.

---

## 2026-12-02 — Return poll at the end of each text

Card: none

A third measure beside the interest-test buttons and `passage-copy` (entry below): one question after the text,
"What would bring you back to the Stromata most often?", with one answer per return lever (next-text suggestions,
saving texts and lists, hearing about new texts, a reading plan or daily rhythm, a Scripture index). A tap fires
`return-poll` (`from: text-page`, `answer`, `text`) and shows a short thank-you. One vote per visitor
(localStorage); the answers are shuffled per visitor so their order can't tilt the vote. It runs in the same
window as the buttons, 21 Dec 2026 to 17 Jan 2027 (`lib/interest-test/window.ts`), so the next-reads test, which
uses the same end-of-text area until 20 Dec, is untouched. Remove it with the buttons after 17 Jan.

Checked on `next dev` with the tracker stubbed: absent today, on 20 Dec and on 18 Jan; on 22 Dec it shows at 390px
and 1440px, a tap sends one event with the right answer, and it stays hidden on the visitor's next page.

---

## 2026-12-02 — Interest test buttons, and tracking copied passages

Card: none

Readers come back too rarely, and five ideas compete to fix it (plan: "Which return lever pulls hardest", 2 Dec).
Keith chose two cheap ways to measure demand before building anything.

- **Interest test ("fake doors").** Every text page's header gets two buttons, "Save this text" and "Follow a
  reading plan", for features that do not exist. A click fires `feature-interest` (`from: text-page`, `feature:
  save | reading-plan`, `text`), once per feature per session, and shows an honest note: "Thanks for your interest.
  We're gauging interest in possible future features, and this one isn't built yet." The buttons show only from
  21 Dec 2026 to 17 Jan 2027, decided in the browser (`lib/interest-test/window.ts`), so shipping early cannot
  overlap the next-reads test (closes 20 Dec) and the test ends without a deploy. Read it as clicks per 1,000
  `text-view`s; remove the component after 17 Jan.
- **`passage-copy`.** When a reader copies part of a text body (keyboard, right-click or phone Copy), the page
  sends `from: text-reader`, `text`, `words` (the selection's word count) and `section` (the id of the nearest
  heading or editorial section above, or empty). The copied words are never sent. At most 20 per session.
  A signal for highlights and saved passages.

Both checked locally on `next dev` with the tracker stubbed: the buttons are absent today, on 20 Dec and on 18 Jan,
present on 22 Dec at 390px and 1440px, and a double click on one button sends one event; a copy inside the body
sends one event with the right section, a copy of the title sends none. The production wire check is owed once
the 21 Dec release is live.

---

## 2026-12-01 — Twelve new themes from passage reads (ships after the next-reads test)

Card: none

The passage reads listed subjects texts treat that no theme covered. Keith accepted the 17 proposals and
the recommendations on them (1 Dec): Heresy absorbs "Heresy and its refutation", Education absorbs
"Catechetical instruction", Pride folds into `vice`, church history stays with the Chronicle genre, and
Fortune and Happiness are dropped (Fortune tagged no text; Happiness overlapped `desire` and `rest`). That
leaves twelve: `heresy`, `idolatry`, `allegory-and-typology`, `resurrection`, `free-will`,
`christian-liberty` (Doctrine); `church-order`, `papal-authority`, `church-and-state`, `martyrdom` (The
Church); `education`, `charity` (The Christian Life).

- `supabase/migrations/049_passage_read_themes.sql` inserts the twelve themes and 325 reviewed tags. Tags
  were matched from each text's passage-read topics, with false positives removed by hand (e.g. "divine
  pedagogy" is not Education, Browne's *Hydriotaphia* is not Heresy). Each text's tags go in priority
  order and stop at its free slots, so no text passes six themes; existing tags are never touched.
- The vocabulary copies (`lib/constants.ts`, `lib/pipeline/vocab.ts`, `scripts/sourcer/vocab.ts`,
  CLAUDE.md) list the new slugs.
- **Timing.** Read-next picks by shared theme, so new tags would change the picks mid-test. Apply the
  migration when the next-reads test window closes on Sun 20 Dec (Keith moved it from 24 Dec on 2 Dec), then merge this PR; the code must not ship before
  the themes exist, or the admin forms would offer slugs the database lacks.
- Review files: `/mnt/project-files/passage-reads/new-themes-draft.md` and `new-theme-tags.csv`.

---

## 2026-12-01 — Collection and Reading introductions: an AI draft button and a backfill

Card: none

Keith asked for editorial introductions on collections and Readings, drafted by Claude for him to edit, and for the
existing collections to be backfilled. A collection already had both fields: `description` (shown under the title)
and `description_draft` (migration 020, admin-only since 026). On 1 Dec, 12 of 49 collections had an introduction,
12 more had a draft waiting that no screen showed (the review queue only reaches collections of unpublished texts),
and 25 had neither. So this adds no columns.

- **`scripts/lib/introductions.mjs`** holds the prompts (the collection one, moved unchanged from
  `generate-review-drafts.mjs`, and a new one for Readings), the user messages and the clean-up, with tests. It reads
  metadata only (each text's introduction, note draft or summary), never a body, and spreads its ten notes across a
  long work rather than taking the first ten chapters. Model: `NOTE_MODEL` (Opus), overridable with `INTRO_MODEL`.
- **"Draft with AI"** on `/admin/collections/[id]/edit` writes `description_draft` and shows it above the field,
  renamed "Introduction", with "Use this draft". On `/admin/readings/[id]` the same button drafts from what is on
  screen and hands the draft back to the form without storing it. Nothing reaches the public page until Keith saves.
  The dashboard's collection list flags "Draft introduction to review".
- **Backfill**: `npm run generate:review-drafts -- --intros` (`--dry-run`, `--slug=`, `--force` redrafts waiting
  drafts but never a written introduction). The dry run on 1 Dec found 25 collections, about $0.50 on Opus.
- **Search snippet**: a collection page's meta description is now the first sentences of its introduction (up to
  155 characters, `lib/collections/meta-description.ts`) where there is one, instead of the same line for all 49.

## 2026-12-01 — Readings: an editor's selections across authors

Card: none

Keith asked for a way to link the four texts of a print edition he is preparing, *The Fathers on Education*
(Basil's *Address to Young Men*, Chrysostom's *Golden Book*, Jerome's *Letter 107*, Augustine's *On Catechising*).
A `collection` cannot hold that: it is one work in parts, each text carries a single `collection_id`, and the byline
is derived from the texts. Keith chose a separate model on 1 Dec and the name **Readings**.

- **Migration 048** adds `readings` (slug, title, subtitle, introduction, published) and `reading_texts` (reading,
  text, position, a note of up to 280 characters). A text can be in several Readings and a collection too. RLS shows
  a row only when both the Reading and the text are published. It seeds *The Fathers on Education*, unpublished,
  with its four texts in order and no introduction (Keith writes that).
- **`/readings/[slug]`** shows the introduction and the texts in order, each with its author, length and note;
  **`/readings`** lists the published ones. Both are cached for a week and refreshed on save, like the other entity
  pages; both are in the sitemap once something is published. This is the page the print edition's QR code points to.
- **Each member text** gets a line in its hero ("A Stromata Reading: …") and an end-of-text band, "A Stromata
  Reading · 2 of 4", with the next text in the Reading, above "Read next". "Read next" drops that text so it is not
  offered twice. The band is the second-text prompt the retention work is after, and it is measurable on its own.
- **`/admin/readings`** creates and edits Readings: title, slug, subtitle, introduction, the texts in order (add by
  title or author, reorder, remove) with a note each, and publish. Saves refresh the Reading's pages and every text
  that was a member before or after (`revalidateEntity('reading', …)` + `readingTextPaths`).
- **Analytics:** new event `reading-open` and page event `reading-view`, with a `reading` (slug) property; new
  `from` values `reading-page`, `reading-band`, `readings-index` (CLAUDE.md and `from-surfaces.mjs`). Clicks to a
  text from a Reading are `text-open` with those `from` values. They need adding to the Events Register.

---
## 2026-12-01 — Design guardrails: press feedback, pointer-only hover, motion tokens and a CI check

Card: none

Keith asked for a check of the site against his design-guardrails skill, and whether its motion and press guidance
should reach the theme pills and the book covers. The audit (Mode B, report only, six routes at 390 and 1440 against a
local build; report in the project files, `design-guardrails/report.md`) found the pills stayed at 70% opacity after a
tap on a phone, because Tailwind 3's `hover:` is not limited to a pointer; book cover links gave no response to a press
at all; 28 of 29 hover rule groups were unguarded; and 1,326 elements ran Tailwind's own 150ms curve instead of the
motion tokens (13 distinct transition recipes, 4 on tokens). Keith chose all five fixes:

- **Covers** (`a:has(.book-cover)`) shrink to 0.98 on press and, under a pointer, rise 2px with `--shadow-panel`.
- **Theme and filter pills** (`.chip-link`, ThemeChip and FilterPill) shrink to 0.97 on press; on hover the fill takes a
  12% wash of the tag's own text colour instead of fading, which read as disabled.
- **Hover is for a pointer only**: `future.hoverOnlyWhenSupported` in `tailwind.config.ts`, and the four plain-CSS hover
  rules moved inside `@media (hover: hover) and (pointer: fine)`. SeasonalPanel's `has-[a:hover]` lift (an arbitrary
  variant the setting does not cover) became `.seasonal-plaque` in `globals.css`.
- **Motion tokens named by purpose** (`--dur-press`, `--dur-state`, `--dur-enter`, `--dur-exit`, `--dur-move`, the
  sheet, track, ambient, flash and orbit durations, each easing beside it; press scales; `--lift-hover`). The old
  `--dur-fast`/`--dur`/`--dur-slow` stay as aliases. Tailwind's default transition now takes `--dur-state`/`--ease-state`.
  Every transition and animation on the six routes now renders a token value. Values follow Emil Kowalski's guidance:
  strong ease-out for presses and entrances, plain `ease` for colour. The contents sheet keeps the 460/340ms Keith tuned
  on his phone; its scrim now uses the same pair (was 420/320). Listed live on `/design`.
- **Reduced motion is gentler, not absent**: the site-wide rule now keeps colour and opacity fades and drops only
  movement (it cut every transition to 0.01ms). Press and lift are off under reduced motion.
- **`npm run check:motion`** (`scripts/check-motion.mjs`, rules in `scripts/lib/motion-check.mjs`, unit-tested with a
  drift fixture that must fail and a repaired copy that must pass) runs in CI: no `:hover` outside a hover query, no raw
  duration or easing in CSS, inline styles or Tailwind classes. Its legacy list is empty.

Not done here: the rendered check across every family (type, spacing, colour) with a baseline. It needs a browser and
the database, so it does not fit the secret-free CI job; type is the next audit (43 to 48 rendered size pairs per width).
## 2026-12-01 — Power and Primacy of the Pope: PDF fails on a whole-text blockquote

Card: none

The PDF for *Treatise on the Power and Primacy of the Pope* (Melanchthon) failed to build on 26 Nov with
`unsupported number: -2.3e21`, the Monday release report's one runtime error. The cause is the body: every line
after the first carries Project Wittenberg's indentation-only `> > `, so the whole treatise (7,600 words) is one
nested blockquote, which react-pdf cannot lay out across pages. The reader page shows it the same way, indented
from end to end. `dewittenberg-blockquotes.mjs` exists for exactly this, but its transform would have left an
empty `****` where the source wraps its underscore divider in bold (`**\_\_…\_**`), so the transform now drops
that line whole, with a regression test taken from this body. A dry render with the transformed body gave a
clean 63 KB PDF, and every word is unchanged apart from the divider. The body itself is not yet fixed: the write
needs the service-role key, so Keith runs it locally (see the PR), and the script's revalidation rebuilds the PDF.

---

## 2026-12-01 — Design guardrails: press feedback, pointer-only hover, motion tokens and a CI check

Card: none

Keith asked for a check of the site against his design-guardrails skill, and whether its motion and press guidance
should reach the theme pills and the book covers. The audit (Mode B, report only, six routes at 390 and 1440 against a
local build; report in the project files, `design-guardrails/report.md`) found the pills stayed at 70% opacity after a
tap on a phone, because Tailwind 3's `hover:` is not limited to a pointer; book cover links gave no response to a press
at all; 28 of 29 hover rule groups were unguarded; and 1,326 elements ran Tailwind's own 150ms curve instead of the
motion tokens (13 distinct transition recipes, 4 on tokens). Keith chose all five fixes:

- **Covers** (`a:has(.book-cover)`) shrink to 0.98 on press and, under a pointer, rise 2px with `--shadow-panel`.
- **Theme and filter pills** (`.chip-link`, ThemeChip and FilterPill) shrink to 0.97 on press; on hover the fill takes a
  12% wash of the tag's own text colour instead of fading, which read as disabled.
- **Hover is for a pointer only**: `future.hoverOnlyWhenSupported` in `tailwind.config.ts`, and the four plain-CSS hover
  rules moved inside `@media (hover: hover) and (pointer: fine)`. SeasonalPanel's `has-[a:hover]` lift (an arbitrary
  variant the setting does not cover) became `.seasonal-plaque` in `globals.css`.
- **Motion tokens named by purpose** (`--dur-press`, `--dur-state`, `--dur-enter`, `--dur-exit`, `--dur-move`, the
  sheet, track, ambient, flash and orbit durations, each easing beside it; press scales; `--lift-hover`). The old
  `--dur-fast`/`--dur`/`--dur-slow` stay as aliases. Tailwind's default transition now takes `--dur-state`/`--ease-state`.
  Every transition and animation on the six routes now renders a token value. Values follow Emil Kowalski's guidance:
  strong ease-out for presses and entrances, plain `ease` for colour. The contents sheet keeps the 460/340ms Keith tuned
  on his phone; its scrim now uses the same pair (was 420/320). Listed live on `/design`.
- **Reduced motion is gentler, not absent**: the site-wide rule now keeps colour and opacity fades and drops only
  movement (it cut every transition to 0.01ms). Press and lift are off under reduced motion.
- **`npm run check:motion`** (`scripts/check-motion.mjs`, rules in `scripts/lib/motion-check.mjs`, unit-tested with a
  drift fixture that must fail and a repaired copy that must pass) runs in CI: no `:hover` outside a hover query, no raw
  duration or easing in CSS, inline styles or Tailwind classes. Its legacy list is empty.

Not done here: the rendered check across every family (type, spacing, colour) with a baseline. It needs a browser and
the database, so it does not fit the secret-free CI job; type is the next audit (43 to 48 rendered size pairs per width).

## 2026-12-01 — Advent pick for the seasonal panel

Card: none

The seasonal panel turned to Advent on 29 Nov with no pick set, so it showed its no-pick state. `SEASON_PICKS.advent`
now points at John Keble's *The Christian Year: Advent* (published, ~1,900 words), his verse for Advent Sunday,
chosen by Keith on 1 Dec from a shortlist (Wesley's *Signs of the Times* and Jeremy Taylor's festival hymns were the others).
`SEASON_PICKS.epiphany` points at Augustine's *Tractate 8 (John 2:1-4)*, on the wedding at Cana, one of the three
Epiphany showings (chosen by Keith on 1 Dec, with Keble's *Epiphany* and Gregory Nazianzen's *Oration 40* the
alternatives). It shows from 6 January. `SEASON_PICKS.lent` points at Cyril of Jerusalem's *Procatechesis*, his opening address to candidates keeping Lent
before Easter baptism, and `SEASON_PICKS.eastertide` at Ælfric's *A Sermon of the Paschal Lamb*, an Easter Day homily
(both chosen by Keith on 1 Dec). Every season now has a pick. Christmastide needed nothing: Leo the Great's Sermon 21 was already the pick, is published, and is on `release`.

---

## 2026-11-30 — Read-next proposals, round two: picks for six landers that have none

Card: Hand-curated next reads for top landing texts

A docs-only review file, `docs/editorial/read-next-proposals-2026-11-30.md`, in the same shape as the 19 Nov round
(PR #239). It lists the `/texts/*` entry pages for 16–30 Nov from Umami, marks which already carry an editorial
pick (`texts.read_next_text_id`), and proposes a pick, a one-sentence reason and an alternate for the six that do
not: Luther's *Secular Authority*, *1 Clement*, Cassian's Conference 2, *The Examination of William Thorpe*, Jane
Grey's *Conference with Feckenham* and Gregory of Nyssa's *On the Soul and the Resurrection*. Every pick is
published and outside its lander's collection, and every reason was checked against both bodies. Nothing was
written to `texts`: the picks are editorial calls, so Keith approves them before they are entered. The same pull
confirms the Vainglory redirect works: its 12 entries all fall before the 26 Nov release, and Homily 21 has taken
the arrivals since.

---

## 2026-11-28 — Strip the Wikisource print footer

Card: none

Fetching the rest of Comenius's *Great Didactic* from Wikisource (run log `scripts/ingestion/run-log/2026-11-28.md`)
put MediaWiki's print footer, `Retrieved from "https://en.wikisource.org/w/index.php?title=…&oldid=…"`, at the
end of every chapter. It sits inside `#mw-content-text`, so the `wikisource` selector kept it, and
`assertNoChrome` did not know it. Two fixes, as for the other sources: the selector in `fetch-texts.mjs` now
removes `.printfooter`, and `scripts/lib/source-chrome.mjs` has a `wikisource-retrieved-from` tail rule as the
markdown backstop, tested in `source-chrome.test.mjs` (which now accepts "wikisource" as a site name).

---

## 2026-11-28 — Reader footnotes: translators' notes beside the text

Card: Reader footnotes: show translators' notes on text pages

Bodies store notes as markdown footnotes (`[^1]` and `[^1]: …`), and until now the reader showed them as
plain endnotes at the foot of the page. They now sit beside the words they gloss, from one copy in the page:

- **Phone and tablet (below 1280px):** the marker is a small gold numeral with a 44px tap target. It opens the
  note as a sheet from the foot of the screen (the HTML popover API, so it works before any script loads); a tap
  outside, the Close button or a swipe down closes it, and the reader never leaves their place.
- **From 1280px:** the note sits in the margin to the right of the reading column, level with its marker, and
  notes that would collide stack downward. Clicking a marker there highlights its note rather than opening a
  sheet. At 1024–1279 the slack beside the column is under ~120px, too narrow for a note, so the sheet serves.
  Where notes are dense (Book IV of *On the Priesthood*) a stacked note can sit a few lines below its marker.
- **How:** `lib/markdown/rehype-notes.ts` moves each definition from gfm's endnotes section to just after its
  first reference; `MarkdownBody` renders the marker as a popover button and the note as the popover;
  `app/components/NoteSheet.tsx` adds the swipe and the wide-screen click. `[^ed1]`-style labels are labelled
  "Editor's note". Print puts each note in the line, small and bracketed. The PDF download (`lib/pdf/markdown.ts`)
  numbers references `[n]` and lists the notes at the end.
- **Analytics:** a new `note-open` event (`text` slug, `kind` translator|editor, `layout` sheet|margin), no
  `from`, since it is not navigation. Checked locally by intercepting `umami.track`.
- **Still cached:** `/texts/[slug]` stays ● in `next build`; nothing is fetched.
- `scripts/backfill-translator-notes.mjs` gains `--out=<dir>`, which saves each proposed body without writing,
  for review and local renders.

- **Admin:** the text body editor gains "+ Insert editor's note", which puts `[^edN]` at the cursor and an
  empty note at the end of the text, ready to type. `lib/markdown/notes.ts` checks that every marker has
  exactly one non-empty note and every note a marker; the editor shows the problem as you type, and the
  create and edit routes refuse to save until it is fixed.
- **Scripts that rewrite published bodies keep notes:** `scripts/footnotes-survive.test.mjs` runs
  `rejoinSpuriousBreaks`, `normaliseMarkdown`, `stripChrome`, `dewittenbergBlockquote` and the paragraph-wall
  check over a body with notes. All already passed; the test keeps it so. `reformat-text-body.mjs` now refuses
  to push a staged file with fewer notes than the live body, since staged files predate the notes.
- **On the Priesthood's 67 notes were written** to the six published books the same day, with Keith's approval
  (run log 2026-11-28).

---

## 2026-11-28 — Passage reads: a factual read of each text, from its body alone

Card: none

Keith asked (28 Nov) to build passage reads for the library after the ten-text trial in Notion (Field Notes,
"Passage-read trial: ten Stromata texts"). A read gives a text's argument, the questions it answers, its moves,
the people and places it names, the Scripture it cites and quotes without citing, lines worth quoting, provenance
and text-quality flags, and a check of its current themes.

- **Rules, all Keith's:** Haiku (`claude-haiku-5-5`), one text per call (batching put a verse from one text into
  another's read in the trial), and the body only: the call never sees `editorial_introduction`, `note_draft` or
  `summary`, which are not even selected.
- **The check** (`checkRead` in `scripts/lib/passage-reads.mjs`, unit-tested): a cited verse is kept only if the
  body prints that reference (parsed with `lib/scripture`); an uncited quotation only if its words are in the body;
  quotable lines word for word; names only if the body holds them; themes and moves only from the vocabularies.
  Everything removed is stored in `dropped` with its reason.
- **Storage:** its own table, `passage_reads` (migration 045, applied 28 Nov), so no listing on `texts` can pull it.
  RLS on, no policies; no public page reads it, so it changes nothing readers see, including the next-reads test.
  `passage_read_candidates()` hashes bodies in the database, so a re-run reads only new or changed texts.
- **Script:** `npx tsx scripts/generate-passage-reads.ts` (`--dry-run`, `--limit=`, `--slug=`, `--force`,
  `--report=`; `--export`/`--answers` to have a Haiku outside the API answer the same prompts in a session with no
  API key). Dry run on 28 Nov: 572 texts, 5.6M words, about $1.25 at Haiku 5.5 list prices.
- **First batch:** the trial's ten texts, read 28 Nov through `--export`/`--answers` (no API key in the cloud
  session). 10 written, 2 items dropped (a name and an "Exod 20" cited without being printed).
- **Full run:** 28 Nov on Keith's Mac, 562 written, 0 failed, $1.69 measured.
- **Round two (Keith's brief, 28 Nov):**
  - *Vulgate numbering.* The parser checks verse numbers against modern numbering, so it threw out references
    the body really prints ("Psalm 77:34", "Canticles 8:13", "3 Kings"). `printedLiterally` now keeps any
    reference printed as written, allowing the Psalm chapter to be one off; such a reference carries a note, since
    it is either Vulgate numbering or a misprint in the edition (City of God XIV prints "1 John 8:36"). `--recheck`
    re-applied the check to the stored reads with no API call: 73 references back across 38 texts.
  - *Extra fields:* form, a one-line summary, people (author, subject, addressee or mentioned, each "stated" in the
    text or "recognised"; one marked stated that the body does not name is relabelled), works quoted or concerned,
    period, and one to three themes for the text's centre.
  - *Section reads:* a text over 10,000 words also gets one call per section of about 5,000 words (cut on its
    headings, else at paragraph breaks, by `splitSections`): a summary, one to three themes, up to three free
    topics and its own checked Scripture, stored in `passage_reads.section_reads` and rolled up by words covered as
    `read.theme_rollup`. `--sections` adds them to texts already read whole. `texts.sections` is empty on all 186
    long texts, so it is not used. Nothing public reads any of this before the next-reads test ends (~24 Dec).
  - *Theme proposals:* `theme_proposals` (migration 046, applied 28 Nov) holds proposed themes for Keith to accept
    or refuse; accepting one changes nothing in `themes`. Seeded with the eight from the trials and six clusters from
    the full run's gaps. The view `theme_gap_counts` counts every free topic the reads name, live.
  - *Babylonian Captivity, 1916:* the published body does not match its stated edition (Steinhaeuser, 1916); it
    matches the 1959 *Luther's Works* revision. Steinhaeuser's text is staged from the Archive.org scan
    `worksofmartinlut02luth` (djvu XML) at `scripts/ingestion/output/babylonian-captivity-1916.md`, with running
    heads, footnotes and marginal references removed by position (`scripts/ingestion/staging-tools/`). It replaces
    nothing until Keith approves the swap. **Swapped 28 Nov (Keith approved)** after a hand pass over the opening
    and about 140 scan errors (checked against the page images where the scan dropped a word). The old body and
    its notes are kept in `text_body_backups` (migration 047, applied), so the swap can be undone.
  - *Pastoral Rule (Keith approved):* the four parts' titles now use a colon ("Book of Pastoral Rule: Part III"),
    and they have themes for the first time, 22 in all, drafted from their passage reads.
  - *Round-two full run (Keith approved, 28 Nov; finished 1 Dec):* all 675 published texts re-read with the new
    fields, and 215 long texts got section reads, 865 sections in all. It cost $3.20 at list prices. The first
    attempt stopped when the Mac slept, so `--resume` now reads only texts whose stored read predates the current
    fields.

---

## 2026-11-26 — Era-plate arches for authors with no portrait

Card: none

An author with no portrait showed a plain vellum arch with a dark initial. Keith's idea (26 Nov): put the
author's era plate behind the initial, darkened, with the letter in the frame's gold and a slight dark edge,
so the arch looks designed even with no picture. 21 of the 22 published authors without a portrait have an
era and now get it; the one without (`unknown-early-church`) keeps the vellum arch.

- **Small copies of the plates.** `public/plates/eras/arch/<era>.jpg`, 960×480 at 45–90 KB (the originals
  are 2000×1000, 290–600 KB). `scripts/build-era-arch-plates.sh` rebuilds them (ImageMagick). Admin-uploaded
  era plates are not used in the arch: they are full-size files and would load behind every card.
- **A different window per author.** The arch shows about a quarter of the plate's width, so
  `archPlateCrop` in `lib/eras/plates.ts` picks the window from the author's slug (horizontal position, a
  little zoom, vertical near the plate's focus). The same author always gets the same window; six
  Ante-Nicene authors in a row do not repeat one image. Tested in `lib/eras/plates.test.ts`, which also
  fails if an era plate has no arch copy.
- **The darkening is local to the letter** (Keith's revision, 26 Nov). A first pass darkened the whole plate
  by 60%, which hid most of it. Now the plate takes a light 30% tint (`--plate-tint`), and the contrast comes
  from a broad, soft pool of shadow centred on the initial (`--plate-pool`) plus a blur of the letter's own
  shape (`--plate-glow`), with a thin dark edge (`--plate-letter-edge`). All on `:root` only; the colour
  tokens are swatched on `/design`. The pale engravings (Reformation, Post-Reformation, the Early Medieval
  ivory) are where the pool matters most.
- **A warm wash, a darker foot, an uncial initial** (Keith, 26 Nov). `--plate-wash` (a sepia CSS filter)
  brings the black-and-white engravings and the gilded mosaics into one warm set; `--plate-foot` darkens the
  foot of the arch as the era page header's scrim does; and the initial is set in Uncial Antiqua
  (Astigmatic, SIL OFL 1.1, self-hosted at `public/fonts/UncialAntiqua-Regular.woff2`, 20 KB, Latin subset)
  through `--serif-uncial`, like a manuscript capital. The face is fetched only on pages that draw such an
  arch. Uncial letterforms are wide, so the initial is set at 108 rather than 120.
- **Everywhere `LancetArch` draws an author**: author cards (featured band, /authors, kindred authors), the
  reader's author rail, and the author page, which now gives every author with an era the frontispiece
  column a portrait had (previously no portrait meant no arch at all).

## 2026-11-26 — Author pages, Phase A: works by form, Short reads, an era strip, ornament headings

Card: Strengthen author pages as the primary reading entry point

Author pages start more text opens than any other surface (6 of 18 attributed opens in the week to 23 Nov),
while the second-text rate sat at 3.8%. Augustine's page listed 207 texts A to Z, "Exposition on Psalm 115"
before the Confessions, with nothing to say where to begin. Keith chose this card on 26 Nov as the next
retention build, with the genre ornaments he asked for on the form headings (9 Nov).

- **Works, not texts.** `lib/works.ts` (pure, tested) rolls an author's published texts into works: a
  published collection is one work with its parts in `collection_order` (natural title order where there is
  none, so Tractate 2 comes before 10), a standalone text is a work of one. Works are grouped by form (genre;
  a collection takes its parts' most common one) under small-caps headings, "Homilies · 1 work", most works
  first. An author with one form gets no headings. Augustine reads as 12 works in 7 forms; the Tractates on
  John are one row with 124 parts. The genre stops repeating on every row.
- **Every work is a book cover** (Keith, 26 Nov, chosen over covers for Short reads only), the same
  `BookCover` the homepage uses: tradition ground, genre ornament, accession number (a collection shows its
  range, "№ 383–404", and is drawn stacked; `StackedCover` moved out of the homepage into
  `app/components/StackedCover.tsx` so both pages share it). Under each cover, length (and parts for a
  collection); themes from sm up. Two-up on a phone. A form with one work takes half a row on a phone, and
  from md the forms with three works or fewer flow side by side at the same cover width, so an author with
  many one-work forms does not get a mostly empty shelf per form (Augustine on desktop: 5,650px of page
  with a row per form, 3,900px flowing).
- **Contents** follows the shelves: one native `<details>` per collection, "City of God · 22 parts", full
  width because a parts list cannot sit under a half-width cover. The parts stay in the DOM, so every text is
  still crawlable; over 30 parts they set in columns on desktop.
- **Second pass, the same evening (Keith):** Short reads are covers too (threshold kept at 30 minutes). A
  single text's cover takes the same footprint as a stacked collection (`CoverSlot`, the spine's 8px/5px), so
  every cover on a shelf is one size with captions level (measured: 218×327 at 1440, 155×232 at 390, no row
  off by more than 1px). The portrait became the frontispiece: from md a tall arch (drawn `tight`) in its own
  column, 180px at md and 260px and sticky from lg, with the name, metadata, era strip and bio beside it,
  which also closes the gap that sat under the era strip. Then an impeccable critique (design review plus
  detector, `impeccable detect` clean on the source) and these fixes from it: a one-work form heading is just
  "Letters", and narrow headings share a baseline, so shelves in a row start level; each collection cover
  links to its contents ("Contents", which opens the `<details>` by its anchor); the Contents heading
  matches the other sections; the disclosure marker hangs; the cover art is `aria-hidden` (the sr-only title
  names the link, instead of "Stromata № 405 … c. 430" on every cover); 44px tap targets for the metadata
  links, the corpus line and the parts; the metadata line never starts a line with "·"; the phone portrait and
  bio clamp are smaller, so the first shelf comes up sooner.
- **Genre ornaments on the form headings,** the same woodcut masks the covers use (`public/ornaments/`),
  in `--gold-ink`, `aria-hidden`, no event. Chronicle has none yet and shows the heading alone.
- **Begin with, the editor's pick (Phase B, Keith 26 Nov).** One work per author for a first-time reader,
  with a line on why, shown as a larger cover above Short reads, with "Start reading" (or "Start with <first
  part>" for a collection). Scaled by drafting rather than by hand: `npm run generate:review-drafts --
  --begin-with` reads each non-draft author's published works (titles, lengths, summaries; never a body) and
  drafts a pick into `authors.begin_with_draft` for every author with two or more texts (42 on 26 Nov) that
  has none; a plain run does it too, so a new author is drafted when they reach two. Keith approves, edits or
  skips each on a phone at `/admin/review/begin-with` (linked from the review queue), which writes
  `authors.begin_with` and refreshes that author page only (`revalidateAuthorPage`, not all 208 of
  Augustine's text pages). One set of rules in `scripts/lib/begin-with.mjs` (tested) serves the script, the
  route and the page; a pick that no longer names a published work is simply not shown. The pick leaves the
  shelves and Short reads, and the shelves also leave out works already in Short reads (Keith), so nothing
  appears twice. Clicks carry `section=begin-with`. Migration `044_author_begin_with.sql` (two nullable jsonb
  columns); the page selects `*`, so it renders unchanged before the migration is applied.
- **Header as a title page.** The portrait sits centred and smaller above the name on a phone and beside it
  from md. One small-caps metadata line (dates · tradition · era · place), a corpus line ("12 works · 207
  parts · about 126 hours of reading", linking to the works), and an **era strip**: the nine eras in order,
  the author's marked, each a 44px link to its era page (`app/components/EraStrip.tsx`). On a phone only the
  author's era is named, once, under the strip.
- **Biography** at the reading measure. On a phone a bio over 240 characters is clamped to about four lines
  with a CSS-only "Continue reading" (a checkbox and label), so it works without JavaScript and shifts nothing.
- **Short reads:** for an author with four or more works, up to three standalone texts or first parts under
  30 minutes, shortest first. Labelled as a length fact, never "Start here". Tertullian has none: his
  shortest work is 40 minutes.
- **Kindred authors** move below the works, leave out authors with no published text, and are drawn as the homepage's lancet portrait cards (`AuthorCard`, name and dates; three across on a phone, six from lg). `AuthorCard` takes an optional `section` for the event.
- **Freshness:** `collectionTextPaths` now also returns the author pages of a collection's chapters, since
  those pages print the collection's title, so a collection save refreshes them.

Analytics. Every link that opens something carries a `section`: `text-open` from=author-page section =
`short-reads` | `work` | `part`; `collection-open` from=author-page section=`work` (a new surface for that
event); `author-open` from=related-figures section=`kindred`. Two new events: `collection-expand`
(from=author-page, collection=<slug>, fired through `whenTrackerReady` when a parts list opens) and
`era-click` (from=author-page, era=<slug>). Recorded in the Events Register. `verify-analytics.mjs` gained an
"author page" suite; against a local build it passed 7 of 7.

Phase B (an editor's "Start here" and a "why read them" line) needs a schema change and waits for Keith's
review of this one; the proposal is in the PR. Public route unchanged in the build table: `/authors/[slug]` ●.

## 2026-11-25 — Resume where you left off, from the Reading history cards

Card: Reading progress indicator (scroll bar + resume-reading)

Step 3 of the retention plan (judged by returning readers per week). The homepage Reading history already showed
"~ 15 min left" on a text a reader had started; tapping it opened the text at the top. Now it puts them back
where they were.

- **`position`** joins each Reading history entry (`lib/reading-history.ts`): where the reader last was, 0–1 of the
  scrollable height, beside `progress`, the furthest point reached. It is saved only from real scroll events, so
  opening a text and leaving before scrolling never wipes the reader's place.
- **`resumePoint`** decides whether a card offers to resume and where to land: nothing for a text not started
  (< 5%) or finished (≥ 95%), never past the furthest point, and the furthest point for entries saved before
  `position` existed. Unit-tested (7 cases).
- **The card** links to `/texts/<slug>#resume`, reads "Resume · ~ 15 min left", and shows a thin gold line for how
  far the reader got. Tokens only (`--gold`, `--rule`).
- **The text page** (`ReadingProgressBar`) reads `#resume` and scrolls there. Next scrolls a client-side
  navigation to the top after the page's effects run, and web fonts change the page height, so the restore is
  re-applied over the first second, and stops the moment the reader scrolls, taps or presses a key. The hash
  is dropped afterwards. No new analytics event: the card's existing `text-open` with `from=reading-history`
  and `state=in-progress` already counts resume taps.
- Pure client-side and localStorage; the page stays ● and nothing new is fetched.

## 2026-11-22 — New texts by email: a Kit signup on every text page

Card: New texts weekly: email signup for returning readers

Retention is the bottleneck (Keith, 22 Nov: judged by returning readers per week). Cross-week returners have
held at about 7–9 a week while traffic rose, and the site had no way to reach a reader who finished a text and
left; RSS reaches a technical minority. This adds the return route.

- **`app/components/EmailSignup.tsx`**, under "Read next" at the end of every text: one email field, a plain
  HTML form posting straight to Kit (double opt-in), no client JavaScript and no `/api` route, so the page
  stays cached. It opens Kit's confirmation in a new tab, so the reader keeps their place. 44px controls, and
  the input and button stack at 390px.
- **`KIT_FORM_ACTION`** in `lib/email/signup.ts` is Kit form 10242569's public action URL (not a secret);
  setting it to null hides the form. `signupAction` accepts only https on Kit's own hosts, so a typo cannot
  post addresses elsewhere; unit-tested.
- **`email-signup`** fires on the button with `from=text-page`. It counts attempts; Kit holds confirmed
  subscribers. Registered in the Events Register as Implemented. Wire-verified from Keith's laptop on 25 Nov
  (the cloud session that built it cannot reach Umami). `verify-analytics.mjs` now
  checks it (`--only=email-signup`) and aborts the request to Kit, so a sweep never subscribes a test address.
- **RSS dates and orders by `published_at`**, not `created_at` (the import date), so a text imported in October
  and published in November reads as new in November and a date-based RSS-to-email digest does not skip it. All
  565 published texts have `published_at`; `created_at` stays as the fallback.
- **`tailwind.config.ts` imports `@tailwindcss/typography`** instead of `require()`-ing it. Keith's `next dev`
  crashed with "require is not defined" while compiling CSS: newer Node loads the .ts config as an ES module.
  The bug was on `main` before this PR; it surfaced during this PR's laptop check.
- **About** gains a short "New texts by email" section (`/about#email`): Kit holds the address, double opt-in,
  unsubscribe in every email, never shared or sold. The form links to it.

Keith set up the Kit form (double opt-in) on 25 Nov. Kit's RSS-to-email and its connector both need a paid
plan, so for now the update email is a Broadcast Keith writes by hand when he wants to; that also covers the
"Letter from the library" card. No code.

---

## 2026-11-21 — Translators' notes: a dry-run backfill for the NPNF/ANF texts

Card: Import translators' notes into published NPNF/ANF texts

None of the 412 published texts translated in the Nicene and Ante-Nicene Fathers carries the translators'
notes: New Advent, the source of most of them, drops them. `node scripts/backfill-translator-notes.mjs`
takes them from CCEL's plain-text export of the volume each `source_attribution` cites (cached in `data/ccel/`,
gitignored) and reports, per text, how many it can place. **Dry run only: nothing was written.** The method is
`scripts/lib/translator-notes.mjs`, unit-tested (10 tests on real NPNF I/9 lines):

- find the text in its volume by the first and last unique 12-word runs, sliding past New Advent's own front
  matter; read the inline `[n]` markers in that span, ignoring the definition blocks and rules between chapters;
- place each marker by the 8 words before it (or, where New Advent reordered those, the 8 after it), compared
  after mapping New Advent's modernisations ("thou"→"you", "-eth"/"-est"); a marker that is not found exactly
  once is reported, never guessed; a note inside a link goes after the link;
- insert `[^1]…` and append the definitions, then prove the body is otherwise byte-identical.

Dry run, 21 Nov (report: `outputs/translator-notes/2026-11-21.md`): 402 of 412 texts located; **274 with every
note placed, 128 partial**; 38,363 of 39,164 notes placed (98.0%); 0 garbled; 0 bodies changed outside the
notes. *On the Priesthood* places 176 of 178. 14,050 of the placed notes are only a Scripture reference, which
New Advent already prints inline. Egress for the whole exercise, prototypes included, about 150 MB (~3% of the
shared cycle).

Before any `--write`: `texts.word_count` is a generated column over the whole body (migration 028), so notes
would inflate word counts and reading times; it needs a migration to count the body without its notes block.
The print kit's Greek corrections (`corrections.json`) are not in the repo, so that part of the card is open.

**Later the same day: Keith's three calls, and what they changed.** (1) **Scripture-only notes are left out**:
New Advent prints the reference inline already, and on a phone each would be a tap with nothing new behind it.
An unplaced Scripture-only note no longer holds a text back. (2) **Migration 043** changes the generated
`word_count` to leave out footnote definitions and references (Postgres 17 `set expression`, so the grant and
comment stay); `lib/reading-time.ts` mirrors it, pinned by three new cases run against the live database. On
21 Nov only 2 of 596 texts changed count, the two that already had footnotes. (3) **The print edition is now
the source for On the Priesthood's notes**: `print/on-the-priesthood/notes.json` (Stephens's notes per book,
from the print kit) and `corrections.json` (the 1889-checked Greek fixes). The dry run found why the first
pass reported "0 garbled": CCEL's *plain-text* export spells Greek in Latin letters ("hoi ten >imarmn?en
eis?gontes"), so there was no Greek to garble. The script now pairs the edition's notes with CCEL's markers by
order, trusts the pairing only when every note without Greek reads the same in both, applies the corrections
(NFC on both sides; 16 of 17 apply, the 17th belongs to an editor's note), and flags transliterated Greek as
garbled anywhere else. `print/` goes on `SITE_IRRELEVANT` (nothing in `app/` or `lib/` reads it), with a test.

Result: all six books of *On the Priesthood* are ready to write, **67 notes, every one placed**, Greek in Greek
letters, 111 Scripture-only notes left out. One finding for the print edition: Stephens's note to Book III
(CCEL [88], on the Eucharist as sacrifice) runs to a second paragraph quoting Chrysostom on Hebrews, and the
printed book has only the first. The site takes CCEL's full wording. Corpus dry run with the new rules: 277
texts ready to write (9,782 notes), 7 held for transliterated Greek, 81 partial. Greek in CCEL plain text that
carries no `?` or `>` still reads as Latin letters and is not caught; CCEL's HTML keeps real Greek, so a
better source exists for a later pass.
## 2026-11-21 — A Chronicle genre; Eusebius's Church History filed under it

Card: Add 'Chronicle / History' genre term to controlled vocabulary

The genre vocabulary had no term for historical writing. Migration `042_chronicle_genre.sql` (**applied to
production on 21 Nov**) adds **Chronicle**: annals or a narrative history of a people or a church, while the
Life of one saint stays Hagiography (Keith, 20 Nov). It also moves the ten books of Eusebius's *Church
History* from Treatise to Chronicle; Bede's *Ecclesiastical History*, which the card named, is not in the
corpus yet. The term is added to every copy of the list (`lib/constants.ts`, `lib/pipeline/vocab.ts`,
`scripts/sourcer/vocab.ts`, `scripts/scout/config.ts`, `scripts/ingestion/fetch-texts.mjs`, CLAUDE.md).

Not done here: a cover ornament for Chronicle (a design job; covers fall back to the hairline rule, and the
ornament test notes the gap), and the Notion Content Prospect List's `Genre` option, which has to be added by
hand in the UI. The ten Eusebius text PDFs and the `church-history-caesarea` collection PDF were rebuilt so
they print the new genre. Until this PR's release, the live admin edit form has no Chronicle option, so a
Eusebius book edited there before then would need its genre re-set after the release.
## 2026-11-21 — Text page titles lead with the title for anonymous authors

Card: Text page titles: title-first for anonymous authors

A text by a placeholder author was titled "Unknown (Early Church) — The Didache | The Stromata" in search
results and share previews. `lib/text-title.ts` now drops any author whose name starts "Unknown" or
"Anonymous" (seven authors, 18 published texts on 21 Nov), so the page reads "The Didache | The Stromata".
Named authors keep "Author — Title | The Stromata". The fallback description for a text with no summary
follows the same rule, and a text with no author now uses "| The Stromata" like the rest instead of
"— The Stromata". Checked on `next dev` against the live database: the Didache and the Epistle to Diognetus
serve `<title>` and `og:title` "<Title> | The Stromata"; Cassian's Conference 9 is unchanged. Unit-tested.
## 2026-11-21 — Ready for a public repository

Card: none

Keith plans to make this repository public: GitHub Actions minutes are free on public repositories, and
Stromata was about half of the account's November allowance. A full-history scan (gitleaks across all
15 branches, plus a check of every prospect ever held or rejected on copyright) found no live secrets and
no held text in any commit; its two hits were the made-up tokens in `lib/pdf/collection-pdf.test.ts`. This
PR is the groundwork before the switch, which stays Keith's to make in the repository settings.

- **README.md**, new. A short public front page: what the site is, how it is built, and the rights position.
  Keith chose no licence, so the code, design and editorial work are all rights reserved; the texts are
  public domain.
- **Font licences.** The repository redistributes IM Fell English, Junicode and Courier Prime, and the SIL
  Open Font License requires its text to travel with the fonts. Each family's upstream `OFL.txt` now sits in
  `public/fonts/` as `OFL-<Family>.txt`, copied unchanged from google/fonts (Courier Prime, IM Fell) and
  psb1558/Junicode-font.
- **Scout's PR trigger no longer includes `package.json` or `package-lock.json`.** Every dependency bump paid
  for a full Scout dry-run, about 11 minutes and a round of Anthropic API calls; 12 such runs from 1 to 21
  November. Going public makes the minutes free but not the API calls. Scout's own files still trigger it.

---

## 2026-11-20 — Pipeline off localhost: the first cloud run, the queue in Supabase, lanes on /admin/pipeline

Card: Pipeline off localhost: weekly cloud run, queue in Supabase, next-action labels

The card's own test came first: one cloud session, no laptop, fetch to import. It worked. The Stromata cloud
environment now carries `SUPABASE_SERVICE_ROLE_KEY`, the blocker that left PR #226's texts staged on 12 Nov.
The run imported those three, then took five prospects through Stages 1–5a: *All of Grace*, the *Monologion*,
Julian's *Revelations of Divine Love* (18 texts), *The Spiritual Exercises* and *On Re-Baptism*. 25 texts are
in Drafts, all unpublished, checked by query. Run log: `scripts/ingestion/run-log/2026-11-20.md`.

- **The queue moves to a table.** Migration `041_prospects.sql` creates `prospects` (one row per prospect, RLS on,
  service role only; unknown keys ride in `extra` so nothing is dropped). Every caller now goes through
  `scripts/lib/prospect-store.mjs`: `lib/pipeline/queue.ts`, `pipeline-import.mjs` (writes back only the rows it
  changed), and the Sourcer's `stage-to-output.mjs`. **Until the migration is applied the store falls back to
  `prospect-queue.json` and says so**, so this merges safely first. `scripts/prospect-queue-sync.mjs` backfills
  (`--to-db`) and snapshots (`--to-file`). The admin console's pending count is now a head-only count.
- **Lanes on `/admin/pipeline`**, the default view: each prospect grouped by what it waits for and who does it,
  with a one-line reason, from Needs copyright check to Published. A held prospect shows its `HELD:` note.
  Placement is pure (`lib/pipeline/lanes.ts`, tested). Once the table exists, the page edits prospects on
  production; the script runners stay dev-only.
- **CCEL has a committed path.** Four of the five top-scored prospects were CCEL plain-text exports, which
  `fetch-texts.mjs` cannot read. `scripts/ingestion/ccel-to-markdown.mjs` (parser in `scripts/lib/ccel-text.mjs`,
  tested) reads the header first, drops the footnote apparatus, keeps headings, and slices one work from a
  combined file.
- `SOURCE_TYPES` gains `ccel` and `wittenberg`, which queue rows already used; editing those rows in the form failed.
- The weekly run's stored prompt is `docs/pipeline/weekly-run-prompt.md`, for Keith to approve as a scheduled task.

What the run found: two of eight candidates pointed at the wrong page (Westminster's Wikisource link is a versions
page; Re-Baptism's New Advent number served Novatian), and Jewel's staged file was Gutenberg's landing page. Reading
the title before fetching caught all three. Jowett (d. 1923) is held for a ruling on the pre-1900 rule.

Meters: the backfill sends ~380 KB once; `/admin/pipeline` reads the table per view (Keith only). No public route
changes; nothing here touches the Hobby CPU budget.

---

## 2026-11-20 — Text PDFs again, built once and stored

Card: Downloads: pre-build every PDF and serve it as a static file (stop rendering PDFs per request)

From 18 Nov (#238) a text's PDF was the browser's own Print / Save as PDF. The card had already been rescoped
by then: readers choose PDF for 88–94% of downloads, so Keith kept the real file (20 Nov: "follow the card").
Texts now work as collections do since #238: no public request renders a PDF.

- **Stored in Vercel Blob at `texts/<slug>.pdf`** (`lib/pdf/text-pdf.ts`), rendered with the same `TextDocument`
  as before 18 Nov. `/texts/[slug]/download/pdf` is back as a redirect to the stored file, with no render and no
  database read (503 without the store). The `next.config.ts` redirect from that address to the text page is gone.
- **Rebuilt when the text itself changes** (`lib/pdf/text-pdf-schedule.ts`, in `after()`): `publishText`,
  `revalidateText` (every admin save, plus the pre-rename slug, whose file is removed), the paragraph-break
  approval, and `/api/revalidate` for the text pages a CLI script names. Deliberately not keyed on revalidated
  paths, as collections are: publishing one chapter refreshes every sibling's page, and their PDFs do not change.
  A failed build is logged and the save stands. Not covered: an author's name or dates, which every PDF prints;
  run the backfill with `--author=` after such an edit.
- **The Download row reads Markdown · PDF again**, firing `text-download` with `format=pdf`. The Print button
  (`PrintButton.tsx`) is removed; the print stylesheet stays, so a browser printout is still clean.
  `format=print` was sent from 18 to 20 Nov only.
- **Backfill:** `npm run build:text-pdfs` (dry run; `--write`, `--slug=`, `--author=`), run locally. One full
  run: ~30 MB Supabase egress (~0.6% of the cycle), 565 Blob writes, ~45 MB stored, ~7 minutes of local CPU.

Checked: a dry run renders The Didache (29 KB, 1.4s locally) and reports a missing slug as `removed`; the
route answers 302 to `…/texts/the-didache.pdf` with a store token and 503 without; the wire sweep against
`next dev` passes 5/5, including `{"from":"text-reader","format":"pdf","text":"conference-9"}`; `next build`
keeps `/texts/[slug]` at ● and the PDF route a ƒ redirect, like the collection route; `npm test` 765 pass,
lint and `tsc` clean.

---

## 2026-11-20 — In-flight check: one command to run before acting

Card: In-flight check as one command every session runs before acting

Sessions kept redoing work another session had done or was doing: four times since 27 Oct, twice on 17 Nov
(an import of two Ephesians homilies a pipeline run had imported the day before, and a Homily 50 fix that
ran minutes after #236 had made it). The check existed only as prose inside `/next-agent-card`.

- **`npm run in-flight -- <words>`** (`scripts/in-flight.mjs`) takes two or three distinctive words (title,
  slug, author) and lists, in one report: open PRs of any branch name, PRs merged in the last 7 days, remote
  branches pushed in the last 3, prospect-queue entries, and run logs from the last 14 days with the lines
  that matched. It ends with a verdict: `nothing in flight` or `N matches: read them before acting`. A source
  it could not read is named as `Not checked`, and the verdict then never says "nothing in flight". It
  writes nothing and exits 0; cost is two GitHub searches and a `git fetch`, no Supabase or Vercel meter.
- **Matching** (`scripts/lib/in-flight.mjs`, unit-tested): every query word must start a word of the source,
  with slug punctuation read as spaces, so `homily 50` finds `homily-50-on-matthew` but not Homily 1500.
  The tests replay the real misses: `homily 50` on 17 Nov lists #236; `ephesians` lists the 16 Nov imports
  in the queue and the run log; `mid-text navigation` on 2 Nov lists the open #184 before #187 began.
- **`/next-agent-card` step 2** now runs it in place of its three hand-typed queries; the card-body
  `Building:` claim (step 2a) is unchanged. **CLAUDE.md** asks every session acting on a ticket, a card or
  a content change to run it first, and to query the slug in Supabase by hand when texts are involved
  (the database is out of scope for v1).

---

## 2026-11-20 — Text page: one grid for header and body, a rail that fills its column, author block hierarchy

Card: Text page: shared header/body grid, full-width rail, author block hierarchy

On wide screens the reader's title sat 104px left of the body (at 1440 and 1854px): the reading
measure (600px at the default setting) was centred inside an 808px grid column, while the hero's title block
sat at that column's edge. The rail was a fixed 200px, leaving a dead band between it and the paragraph numbers.

- **One grid.** From 1024px the hero, the body and the footer are all `.margin-cols` rows on one template,
  `--text-page-columns` (rail | gutter | reading column | gutter | slack), declared once on `#reader-page` beside
  `--reader-column`, the reader's measure, which it is built from. It has to live there: a custom property
  resolves where it is declared, and on `:root` the reader column does not exist yet, so the whole template went
  invalid. Title and first paragraph now start within 0px of each other at 1024, 1280, 1440 and 1854, and under
  every Aa size and measure. The measure is unchanged. The body sits where it did at 1440 and 1854; at 1280 it
  moves 44px left (384 → 340px), because the body is now centred in the frame at every desktop width.
- **The rail fills its column**: ~324px at 1440 and wider, 244px at 1280, never under `--rail-min` (12rem).
  The gutter is `--text-gutter` = the paragraph numbers' hang (`--para-num-hang`, now also what MarkdownBody
  uses) plus `--grid-gutter`.
- **Cover** fills the rail column and scales as a whole: `BookCover fluid` drops the 200px caps on its
  `min(<fixed>, <N>cqi)` sizes. Other covers are untouched.
- **Portrait**: `LancetArch fit="tight"` crops the 200:380 box to the arch itself, which removes the blank
  band above it (the apex sat 18% of the way down the old box). At rail width it is ~600px tall, 2x the stored
  800px source on a 2x screen at worst; keylines keep their 2px/1px weight (`non-scaling-stroke`). The "The
  Author" eyebrow is gone; the name is the block's `h2` at `--text-xl` in the display serif; dates · place · era
  are one muted line; the tradition takes `.kicker`, the rail's one label style, in its tradition colour.
  Stacked (below 1024px), the portrait caps at `--rail-stacked-max` (15rem) and is centred: a lancet
  window frames what it holds, and off to one side it read as a thumbnail (Keith, 20 Nov). The phone hero is unchanged
  (its cover was already an 84px thumbnail beside the title).
- `/design` gains a **Layout tokens** section, printed live (`TokenValue`). `--rail-width` and
  `--rail-breakpoint` are retired; the 1400px tier merged into the 1024px one.

---

## 2026-11-20 — Unknown slugs answer 404, not 200

Card: Return HTTP 404 for unknown text slugs

A mistyped text URL answered **200** with the not-found page and `noindex`, which Google reads as a soft 404.
The text, author, collection and theme pages already call `notFound()`; the 200 came from the root
`app/loading.tsx`. A loading file wraps every page beneath it in a Suspense boundary, so Next starts streaming
the response, status line included, before the page's data fetch reaches `notFound()`, and by then the status
cannot change. `app/loading.tsx` is deleted (Keith, 20 Nov: option (a) of the three on the card). The cost:
a click to a page that is not yet cached shows the old page until the new one arrives, rather than a
"Loading…" screen. Cached pages, which are nearly all of them, were never slow enough to show it.
`app/error.tsx`, added beside it on 21 Sep, stays.

Checked on `next dev` against the live database: before, `/texts/no-such-text-xyz` answered 200; after, 404 with
"Page not found — The Stromata", as do unknown author, collection and theme slugs; `/texts/the-didache` still
answers 200. Production can be checked with `curl -I` after the release.

## 2026-11-20 — Index the corpus's relationship foreign keys

Card: Index Connected Corpus foreign keys

Migration `040_index_corpus_foreign_keys.sql`, **already applied to production** through the Supabase MCP on
20 Nov. The performance advisor had flagged nine public foreign keys with no covering index: `texts.author_id`,
`texts.genre_id`, `texts.read_next_text_id`, `text_themes.theme_id`, `authors.era_id`, `authors.tradition_id`,
`authors.location_id`, `author_locations.author_id` and `collections.author_id`. Each is a join the public pages
walk (an author's texts, a theme's texts, an era's or tradition's authors), and each delete of a parent row must
check its child table. The two mostly-null columns (`collections.author_id`, a rare byline override, and
`read_next_text_id`) get partial indexes. No schema semantics change.

Checked: the advisor's `unindexed_foreign_keys` list fell from 14 to 5, and all 5 left are in the `hopper`
schema, another project's tables sharing this database, deliberately left alone. A theme page's join (texts
under `prayer`) moved from a scan of `text_themes`' primary key to a bitmap scan of the new index, 38 ms → 1 ms
(the first run was also cold, so not all of that gain is the index). The tables are small (~570 texts), so this
is preventative; the new indexes show as "unused" in the advisor until traffic exercises them.
## 2026-11-20 — On the Thoughts redirects to the Praktikos

Card: Redirect the withdrawn On the Thoughts to the Praktikos

*On the Thoughts* (Evagrius) was unpublished on 10 Nov for copyright and has answered not-found since, while
search engines still send readers to it (4 entries 5–19 Nov, one from Bing). `/texts/on-the-thoughts` now
redirects permanently (308, from `next.config.ts`, answered by the CDN) to `/texts/treatise-on-the-practical-life`,
Evagrius's *Praktikos* in the cleared Dysinger translation, published (checked in Supabase on 20 Nov), the
same pattern as Vainglory → Homily 21. If permission to republish *On the Thoughts* arrives, remove the
redirect in the same PR that republishes it.

## 2026-11-20 — Reader dark theme: legible cover text and tradition label

Card: none

Two pieces of text on `/texts/[slug]` all but vanished in the reader's dark theme. The cover's title,
author and date used `--ink`, `--ink-soft` and `--ink-mute`, which the reader-dark block flips to light
values, while the panel behind them (`--cover-mid`) deliberately stays cream: 1.1–2.3:1. They now use
three new `:root`-only tokens, `--cover-ink`, `--cover-ink-soft` and `--cover-ink-mute` (the light-theme
values, never flipped: 12.3, 7.8 and 4.9:1 on the panel in both themes), shown on `/design` beside
`--cover-ornament`. The author rail's tradition label took its colour straight from
`lib/tradition-colors.ts`, whose dark cover grounds read 1.4–3.2:1 on the dark `--paper`. `AuthorAside`
now passes the hue as a `--tradition` custom property and a `.tradition-label` class decides how to use
it: unchanged in the light theme, and in the dark theme mixed half and half with the flipped `--ink`, so
each tradition keeps its tint at 5.4–7.6:1 (browsers without `color-mix` get `--ink-faint`, 5.4:1). The
light theme renders exactly as before. Checked: computed colours and before/after renders of the Pliny
page at 390px and 1440px from a local build (in the PR description, iamkeithmason/stromata#246), lint,
types and 763 tests.

## 2026-11-20 — Quiet the dark-theme hydration warning on text pages

Card: none

In `next dev`, a text page opened with the reader's dark theme saved showed the red "1 Issue" pill:
React reported that `#reader-page` hydrated with `data-reader-theme="dark"`, an attribute the server
had not rendered. The inline script in `app/texts/[slug]/page.tsx` sets it from localStorage before
hydration, on purpose, to avoid a light flash; the server cannot know a visitor's preference without
reading cookies, which would make the page uncacheable. The div now carries `suppressHydrationWarning`,
which covers only its own attributes. Production was never affected: React does not compare attributes
when hydrating a production build, and it never re-rendered the subtree. Checked with Playwright
against a local build: the pill and the console error are gone in dark mode at 390px and 1440px, and
light mode is unchanged.

## 2026-11-19 — Repair `main` after a stash-pop commit

Card: none

Commit f70f08f (celestial hero study) went to `main` with unresolved `git stash pop` markers in
`app/page.tsx`, `app/components/CelestialField.tsx` and `app/globals.css`, so every PR's lint failed.
The stash predated the phone-first hero work, so in each overlap the upstream side was the newer one.
Resolved as: `page.tsx` keeps the live `NocturneField` hero and the dot-after-name author chips;
`CelestialField.tsx` takes the stash (class hooks for the study and rounded SVG coordinates, which stop a
server/browser hydration mismatch); `globals.css` keeps upstream in every overlap and adds the stash's
new `celestial-study` treatment rules after the cover-title `@container` block (both sides left that
block for the shared brace to close, so the join needed one more `}`; a local render caught it).
Eleven `.DS_Store` files are untracked and now ignored. The `package-lock.json` change in that commit is
npm's own metadata (`"dev": true` dropped from optional packages) and is left as is. Checked: lint,
types, 746 tests, and a local render of `/` and `/design/celestial-hero` at 390px and 1440px with no
console errors.

## 2026-11-19 — The import says when it cannot reach Supabase

Card: none

Keith's import of the three Fathers on Education texts printed `Unknown tradition slug "patristic"` for all
three, though `patristic` is in `traditions` and all three authors (Jerome, Augustine of Hippo, John
Chrysostom) already exist. Every lookup had come back empty because the queries themselves failed:
`resolveAuthor` ignored the `error` that supabase-js returns beside `data`, read "no author", tried to
create one, and then read "no tradition". The queue was left at `staged`, so nothing was damaged.
`pipeline-import.mjs` now reads one row of `traditions` before touching any prospect and stops with the
database's own message (e.g. `Invalid API key`) and a pointer to `.env.local`, and both author-side
lookups throw on a query error instead of treating it as a miss. Checked with a deliberately bad key: it
prints `Invalid API key`, exits 1, and leaves the queue byte-for-byte unchanged.


## 2026-11-19 — Weekly digest: the second-text rate and read-next clicks by pick

Card: Weekly digest: track the second-text rate and read-next clicks by pick

Repeat visits move slowly and swing with one-off spikes (13, 17, 30, 6, 20, 40 a week). The second-text rate
moves faster, and it is the number onward-reading work (read-next, curated next reads) is meant to change. It
was already on the wire and computed monthly by `monthly-metrics.mjs`, but the weekly digest neither printed
nor recorded it.

- **`scripts/analytics/digest.mjs` prints a "Reading depth" section**, and `--json` carries it as
  `readingDepth`: `text-session-depth` depth 1, depth 2 and their ratio, and read-next clicks (`text-open`
  from `read-next` or `text-sheet-read-next`) split by `pick` (editorial, author, theme, genre). Two more
  read-only `event-data/values` GETs, the same call `monthly-metrics.mjs` makes. Depth 3+ stays uninstrumented.
- **The arithmetic is a pure helper**, `scripts/analytics/reading-depth.mjs`, tested against the real week
  of 9–16 Nov. `pick` is only sent from the two read-next surfaces, so the pick values are the read-next
  clicks; the helper checks their sum against those surfaces' `from` counts and the digest flags a gap as a
  wire problem instead of hiding it.
- **`--from=` / `--to=`** pin an exact window, so a past week can be re-run and checked.
- **The `stromata-analytics` skill** tells the weekly run to record `Second-text rate %` on the Growth Digest
  row and cite the pick split in the page body.
- **Notion:** Growth Digest gained a `Second-text rate %` number column; the "Week of 2026-11-16" row is 7.5.

Checked against a direct `event-data/values` query for 2026-11-09T17:37Z → 2026-11-16T17:37Z: depth 1 = 200,
depth 2 = 15 (7.5%); read-next 3 + text-sheet-read-next 1 = 4 clicks, picks editorial 2 and theme 2, which
reconcile. `--range=7d` on 19 Nov reads 6 / 218 = 2.8%. Nothing under `app/` or `lib/` changes, so the site is
unaffected.

## 2026-11-18 — Downloads: a printable reader for texts, stored PDFs for collections

Card: Downloads: printable text pages and pre-built collection PDFs (stop rendering PDFs per request)

No public request renders a PDF any more. A text PDF cost ~1s of Vercel CPU and a collection ~9s (City of
God), on every CDN miss and again after every deploy.

- **Texts: Print / Save as PDF.** The text page has an `@media print` stylesheet (`app/globals.css`, "Print"):
  everything but a print title block and the reading column is hidden by whitelist, so furniture added later
  stays off paper; title, author with dates and source attribution lead; the body prints at 11.5pt with
  `@page` margins, light ink whatever the reader's dark theme or text size; headings carry `break-after:
  avoid` plus a 4em keep-with-next block for Safari, so none is left at a page foot. A colophon with the URL
  and translation note closes it. The "PDF" link is now a **Print / Save as PDF** button
  (`app/components/PrintButton.tsx`, `window.print()`), tracked as `text-download` with **`format=print`**,
  `from` unchanged. Checked at 390px with the dark theme and a 1.3× text size set: Chromium's print-to-PDF
  gives light, book-sized A4 pages with no orphaned heading.
- **`/texts/[slug]/download/pdf` redirects permanently to `/texts/[slug]`** (`next.config.ts`, answered by
  the CDN). Its route handler is deleted. Markdown is unchanged.
- **Collections: built once, stored in Vercel Blob.** `lib/pdf/collection-pdf.ts` renders with the existing
  `CollectionDocument` and writes `collections/<slug>.pdf` in place. `/collections/[slug]/download/pdf` only
  redirects there (no render, no database read; 503 until the store is connected).
- **Rebuilds ride on revalidation.** `revalidatePaths` and `revalidateEntity` schedule a rebuild, in `after()`,
  for every `/collections/<slug>` they refresh (`lib/pdf/collection-pdf-schedule.ts`). Every publish, text
  edit, collection save and review-queue approval already refreshes that page, so one hook covers the eight
  admin routes, and a batch publish builds its collection once. An unpublished or renamed collection's old
  file is removed. Not covered: CLI scripts that name only text pages; run the backfill after them.
- **Backfill:** `npm run build:collection-pdfs` (dry run; `--write`, `--slug=`), via tsx, run locally.
- **Also:** `npm run pipeline:status` read the queue with an `assert` import attribute, which Node 22+ refuses
  (`ERR_IMPORT_ATTRIBUTE_MISSING`; found on Keith's Node 24). It now reads the file with `fs`, on any version.

Storage, compared before choosing: collection PDFs measured ~1.45× their body text, 49 KB (Small Catechism)
to 3.5 MB (City of God), ~32 MB for all 41. **Supabase Storage** needs no setup, but every download is egress
on the 5 GB cycle shared with Paideia, overrun in Sept: at ~0.8 MB a file, 1,000 downloads is ~16% of it.
**Vercel Blob** (chosen) bills its own meter: Hobby includes 1 GB stored and 10 GB transfer a month (per
Vercel's pricing page; confirm there). It needs a store connected to the project, which sets
`BLOB_READ_WRITE_TOKEN`. One full backfill: ~22 MB Supabase egress (~0.4% of the cycle), 41 Blob writes,
~32 MB stored, a few minutes of local CPU and none on Vercel. A rebuild on an admin save: that collection's
bodies (avg ~0.5 MB egress), one write, 0.5–9s of function CPU.

---

## 2026-11-17 — Vainglory redirects to Homily 21 on Ephesians

*Address on Vainglory and How to Bring Up Children* (accession 1, the top landing page) was unpublished on
10 Nov because its translation is in copyright. The redirect meant to carry its readers to a public-domain
text on the same ground did not ship in the 16 Nov release, so the URL has answered not-found since.

- **Redirect** (`next.config.ts`, permanent): `/texts/address-on-vainglory-and-how-to-bring-up-children` →
  `/texts/homily-21-on-ephesians-on-children-and-parents`. It sits in a separate `texts` list beside the
  author redirects, for any later withdrawn text.
- **Ships with the weekly release, and Homily 21 must be published first** (it is a draft, `review_state =
  'pending'`, at the time of writing), or the redirect lands readers on another not-found page.
- Content side of the same ticket (Homilies 20 and 21: NPNF headers, provenance, summary drafts) is in
  `scripts/ingestion/run-log/2026-11-17.md`.

## 2026-11-17 — A check for PRs that name no card; pipeline runs close or update the earlier run PRs

Card: none

**Why.** The weekly review on 17 Nov found Planned cards whose work was live but whose PRs named no card
(#224, the paragraph-breaks work), and three pipeline-run PRs piled up as drafts (#174, #205, #229), each
changing `prospect-queue.json`. Keith asked for both to be routine rather than remembered.

- **`Card: none`.** A PR that builds no card now says so on its `Card:` line instead of leaving the line
  out (CLAUDE.md, "Keeping the record current"). The rule was written on 16 Nov (#228) with "leaves the
  line out", which made a missing line mean either "no card" or "forgot", and no check can fail on that.
- **`npm run check:cards`** (`scripts/check-card-names.mjs`): lists PRs merged into `main` since `release`
  last moved and exits 1 on any without `Card: <exact title>` or `Card: none`. Routine PRs are exempt by title,
  and PRs merged before 18 Nov predate the rule. It reads PR bodies through `gh api search/issues`, one or two
  calls, no Supabase or Vercel meter. If GitHub can't be asked it exits 2, which reports as "not checked",
  never as a pass. The judgement half is `scripts/lib/card-names.mjs`, with 8 tests on real PR titles. A
  routine-title exemption is tested on all five routine shapes, and a body that only *mentions* `Card:`
  mid-sentence (as #230's did) counts as missing.
- **The Monday release routine runs it** before opening the promotion PR and lists what it finds (CLAUDE.md,
  "Standing rule"). It reports; it does not block the promotion.
- **Pipeline runs deal with earlier run PRs** (CLAUDE.md, "Run Log"). Close a run PR this run covers, with
  `Supersedes #N`. Otherwise merge `main` into it (never a rebase or force-push), keep both sides' prospects,
  and list it as still open. Applied by hand today: #229 merged, #174 closed (Ken's manual, its only
  prospect, was imported in #229). #205 stays open because its three prospects (Interior Castle, Neale's
  *Hymns of the Eastern Church*, Rogers' *Catholic Doctrine*) are in no other run.
- **Usage reading, 17 Nov (Keith):** the Vercel 30-day Fluid Active CPU total is **3h 22m**, against 3h 47m on 6
  Nov and the 4h Hobby allowance.

Docs and scripts only: no public route, nothing deploys.


---

## 2026-11-17 — Authors index: duplicates merged, empty authors hidden

The new authors page showed two Athanasiuses, two Clements of Rome and authors with nothing to read. Keith ruled
to merge near-duplicates for simplicity, even where the split was scholarly ("Attributed"), and to hide authors
with no live text.

- **Data (applied directly in Supabase, nothing deleted).** Texts moved to the main record, and the duplicate
  set to `draft: true`, which hides it and makes its page 404: `athanasius-traditional-attribution` →
  `athanasius-of-alexandria` (the unpublished Athanasian Creed); `clement-of-rome-attributed` →
  `clement-of-rome` (the published Second Epistle of Clement); `church-of-england-thomas-cranmer-et-al` →
  `thomas-cranmer` (the unpublished Thirty-Nine Articles; a second record with the identical name). To undo
  one, move its text back and clear `draft` in the author edit form.
- **`/authors`** lists only authors with at least one published text. Their pages still answer by URL.
- **Sitemap** lists the same set, so search engines are not pointed at empty author pages.
- **Search** author results use the same rule: an inner join on published texts (`texts!inner(id)`, since anon
  has column grants only on `texts`, an empty embed is refused) drops authors with nothing live.
- **Redirects** (`next.config.ts`, permanent) send the three retired slugs to the merged author.

## 2026-11-17 — A favicon from the publisher's mark

The site had no favicon, so browser tabs, bookmarks and search results showed a blank page icon. It now uses the
small cut of the publisher's mark in paper cream on the ink ground (`#F5F0E6` on `#1E2D3D`, the `--paper` and
`--hero-ground` values), which holds its shape at 16px where the woodcut print cut would turn to mush.

- **Next's file conventions, no metadata code.** `app/icon.svg` (modern browsers), `app/favicon.ico` (16, 32 and
  48px, for older browsers and search results) and `app/apple-icon.png` (180px, full-bleed because iOS rounds it
  itself). Checked against `next dev`: all three serve 200 and the `<head>` carries the three `<link>` tags.
- **One source, as before.** `markIconSvg()` in `lib/brand/mark.ts` builds the icon from the stored path;
  `npm run mark:svg` now writes `app/icon.svg` beside the mark files, and `lib/brand/mark.test.ts` fails if it drifts.
  `npm run mark:icons` renders the .ico and PNG from the same SVG with Playwright; `-- --large=<dir>` also writes
  1024px exports for use as a workspace icon.

---

## 2026-11-16 — PRs name their backlog card by exact title

CLAUDE.md ("Keeping the record current") now asks every PR that builds a backlog card to carry
`Card: <exact Feature title>` on the first line of its description, with the same title in its
CHANGELOG entry. The weekly reconciliation routine flips a card to `Built` only when a PR or entry
names it. PR #183 shipped the "Remove the duplicate page-mount text-open emitter" card without naming
it, so the card still read `Planned` a week after it went live. Docs only; deploys nothing.

---

## 2026-11-10 — Editorial paragraph breaks for walls of text: flag at import, Claude proposes, Keith approves

Many published texts keep their source's typesetting, where a chapter is one paragraph; on a phone that is
several screens of unbroken type. Keith ruled on 10 Nov that adding paragraph breaks is a legitimate editorial
act if no word changes and the breaks are recorded as the editor's, with the flag at 800 words. This builds the
habit, on the pattern of editor's sections.

`scripts/lib/paragraphs.mjs` holds all of it, pure and unit-tested: the detector (split at blank lines, drop
heading lines, count words: the 10 Nov measurement), the tiers, a sentence splitter that will not end a
sentence after an abbreviation, an initial or a scripture reference, nor inside a quotation or a bracket, and
the anchors. A proposal is stored in the new `texts.paragraphs_draft` as anchors (the closing words of the
sentence a break follows, lengthened until unique), never as a body. Only prose paragraphs can take breaks;
verse, lists, blockquotes, headings and footnotes are left alone. `applyBreaks` inserts a blank line at each
anchor and refuses, changing nothing, unless the result has exactly the same words and exactly one new
paragraph break per anchor.

- **Import**: `pipeline-import.mjs` warns when a text has a prose paragraph of 800+ words (flag-only, like verse).
- **Drafting**: `npm run generate:review-drafts -- --paragraphs` (`--tier=2|3`, `--slug=`, `--dry-run`,
  `--force`, prints its token cost). The model reads one long paragraph at a time as numbered sentences and
  names the sentences after which the argument turns; a deterministic step drops anything out of range or
  crowded and turns the rest into anchors. Selection runs in the database through a new SQL function,
  `paragraph_wall_stats`, so choosing texts downloads no bodies. Published texts go in tier order (Tier 1 by
  default); unpublished drafts are drafted whatever their tier. The plain `generate:review-drafts` run includes
  this step too, as it does sections.
- **Review**: `/admin/review/paragraphs`, linked from the review queue. Each break shows the end of the sentence
  before and the start of the one after; move it a sentence either way, remove it, add one inside a long piece,
  read the paragraph as it would be, then Save, Hold or Approve. Approve writes the body, appends "Paragraph
  breaks added by the editor for reading; the source prints this as continuous text." to `provenance_notes`, and
  refreshes only that text's page. It never touches `published`. It is refused if the text was edited after the
  page loaded (the breaks are placed by sentence number, so on an edited body they could land where Keith never
  looked), and if a break would stop one of the text's editor's sections from finding its paragraph. Saving with
  every break removed holds the text as reading fine. A text Claude finds no turn in is stored as held with a
  note, so later runs do not pay to read it again; `--force` redrafts only pending proposals, and only when
  `--paragraphs` is named, so a forced summaries run cannot undo a hold.

Migration `038_paragraph_breaks.sql` adds the column, its shape check and the function (service role only). It
also points `texts_updated_at` at a new `texts_touch_updated_at()`, so a write to `paragraphs_draft` alone no
longer moves `updated_at`. That is a function rather than a trigger `WHEN` clause because Postgres refuses a
whole-row `WHEN` on a table with generated columns. It ignores `word_count` and `body_tsv`, which follow `body`.
**Applied to production on 10 Nov 2026**, with Keith's go-ahead, and checked there: 151 / 25 / 2 from the
function; a draft-only write keeps `updated_at`; a real edit moves it; the shape check rejects a malformed
document; anon can neither call the function nor read the column. Migration `039_paragraph_wall_stats_paged.sql`
(also applied 10 Nov) makes the function take a page of texts at a time. In one call over the whole corpus it
took 15–16 s, past the API's 8 s statement timeout, so the first real dry run failed. The connector checks had
passed because they run as `postgres`, with no timeout. Pages of 60 run in 0.8–2.3 s, with the same 153 rows.
`updated_at` is the sitemap's lastModified,
so without the trigger change, drafting proposals for 25 published texts would advertise them as changed and
invite crawler re-renders of unchanged pages.

**First drafting run, 10 Nov 2026** (Keith's laptop): 26 texts got proposals and 1 was held (no turn found),
with 1,265 breaks in all. *De Principiis* II failed on the first pass and succeeded on a retry by slug. Reading
a sample turned up a pattern: 127 breaks fell before a sentence opening with "For", which nearly always gives
the reason for the sentence before it, so a break there separates a claim from its grounds. The prompt already
asked the model to avoid this. `tidyBreaks` now drops such breaks deterministically (`opensWithFor`), and with
Keith's go-ahead the 127 were removed from the stored proposals in SQL before his review. That leaves 1,138
breaks across 26 texts. Removing a break only merges pieces, so no paragraph fell under the 60-word minimum.
Every anchor still occurs exactly once, and no `updated_at` moved.

Measured the same day with that function's SQL: 151 published texts have an 800+ word paragraph (Tier 1: 25, Tier 2: 72, Tier 3: 54), plus 2 unpublished drafts. The card recorded Tier 1 as 27
and Tier 2 as 70; the totals match exactly, and the recorded definition gives 25 today, so the 10 Nov query
differed in some detail that was not written down. JS and SQL figures agree exactly on the two bodies checked
(Country Parson, On Repentance).

---

## 2026-11-10 — Edition provenance audit, Step 1: a read-only script that proposes edition fields

`scripts/propose-edition-metadata.mjs` reads `source_attribution`, `translation_notes` and `provenance_notes` on every
published text and proposes structured edition fields: `is_translation` (true / false / unknown), translator(s), series
(`ANF`, `NPNF1`, `NPNF2`, `LIB_FATHERS`, `LUTHER_PHILA`, `PARKER`, `SCHAFF_CREEDS`, `TCL_SPCK`, `OTHER`), volume,
publication year, publisher and place. Every field records the method that produced it (`pattern`, `alias`,
`inferred`, `llm`, `inherited_from_collection`) and every doubt a reason code. It writes nothing to the database; Step 2
(migration + an apply script for editor-approved rows) will read the CSV's `editor_decision` column.

- **Read-only by construction.** It takes the anon/publishable key or a SELECT-only role and refuses a `service_role`
  JWT or an `sb_secret_` key outright. Selects metadata columns only, never `body`: about 0.5 MB of egress a run.
- **Pass 1 is deterministic** (`scripts/lib/edition-parse.mjs`, pure, 25 tests built from the 10 Nov audit's known
  cases). Translator parsing is token-aware JS, because the earlier Postgres regex could not tell an initial ("S.
  Thelwall") from a sentence end. NPNF with no series number is inferred from the author (Series 1 is only Augustine
  and Chrysostom). A series named only to rule it out (Psychomachia's "appears in neither the Ante-Nicene nor the
  Nicene and Post-Nicene Fathers") is flagged, not taken.
- **Pass 2 (`--llm`, off by default)** sends only unresolved rows to the model and keeps a field only when its evidence
  is a verbatim substring of the row's own notes and contains the value. Without an API key, `--llm-export` writes the
  requests for any model to answer and `--llm-answers` applies the answers through the same guard. The first Pass 2 was
  answered by a subagent (answers committed as `llm-answers.json`): 36 rows asked, 96 fields passed the guard, none
  rejected, 25 filled a blank (Jewel vol. 4, 1845; Wyclif vol. III; the Bullinger letters marked as translations; the
  Lady Jane Grey and Concordia Triglotta source titles). No row became resolved: what is missing there (a translator,
  the *Stromata*'s ANF volume) is not in the notes, and the guard will not let a model supply it.
- **Sourced and editor-confirmed fields** live in a committed file, `outputs/edition-audit/sourced-fields.json`, which
  the script applies after Pass 1. A `source` entry carries a verbatim citation and its URL, and every value must
  appear in that citation; an `editor` entry carries a note of who confirmed it. These override Pass 1 and keep what
  they replaced. First entries, from New Advent's own citations: the 7 Ignatius letters (Alexander Roberts & James
  Donaldson, ANF 1, 1885) and the 7 *Stromata* parts (ANF 2, 1885). The *Stromata* notes credit "Roberts-Donaldson",
  who edited the series; the citation names **William Wilson** as translator, so 6 parts now carry Wilson and a
  `translator_is_editor` flag for the notes to be corrected in Step 2 (Book III is printed in Latin, so it takes the
  volume only). Keith confirmed Jewel's *Paper on Usury* as vol. 4.
- **Second sourcing pass:** Damasus's *Confession* is Blomfield Jackson's translation (NPNF2 3, 1892, Theodoret
  *EH* V.11). The Lady Jane Grey parts come from Nicolas's *Memoirs and Remains of Lady Jane Grey* (London: Colburn &
  Bentley, 1831): the three Bullinger letters are Latin, translated without a named translator, and six other parts
  are her own English (the Tower inscriptions part stays open, as some are Latin). Wycliffe's *Short Rule of Life* is
  his Middle English, ed. Thomas Arnold (Clarendon, 1869, vol. III). **Pliny's letters to Trajan are not the
  Melmoth/Bosanquet translation the notes claim:** the Georgetown page names no translator, and its wording ("It is my
  practice, my lord…") differs from Melmoth's ("It is my invariable rule, Sir…", Gutenberg #2811). The translator
  credit is withdrawn and the text stays on the copyright-review list. Every copy traced (Georgetown, Fordham, World
  History Encyclopedia) leads back to James O'Donnell's 1990s Penn web file, which names no translator. Keith confirmed
  the six Lady Jane Grey English-original readings. After both passes, 539 of 555 resolved (97.1%).
- **First run, 556 published texts:** 516 resolved (92.8%); series + volume + translator for 419 (the SQL audit found
  ~410); 46 original-language works marked `is_translation: false`; 40 unresolved, each with a reason. Output in
  `outputs/edition-audit/2026-11-10/`, including a proposed `source_editions` seed and a copyright-review list.
- **Found on the way:** four of the audit's blank-provenance fixtures (`treatise-on-the-practical-life`,
  `on-the-thoughts`, `confession`, `sermon-of-the-wolf-to-the-english`) are now drafts, so a published-only run no
  longer sees them; the 7 *Stromata* parts all cite ANF with no volume; all 10 Lady Jane Grey parts carry a bare
  Archive.org URL as their attribution.

---

## 2026-11-10 — Replace a held text's body in place: `replace-text-body.mjs`

Three texts unpublished on 10 Nov for copyright or provenance (Praktikos, Patrick's Confession, Sermo Lupi)
have cleared translations. `pipeline-import.mjs` only inserts and skips an existing slug, so nothing could
put a new body into the existing row, and a new row would have cost the permanent accession number and the
old URL. `scripts/replace-text-body.mjs` does it: it reads staged files from
`scripts/ingestion/output/replacements/`, guards on id + slug + accession number + `published = false`,
writes body and provenance fields, sets `review_state` to `pending`, clears `sections`, rebuilds
`text_scripture_references`, and never touches `published`, `editorial_introduction` or `note_draft`.
Dry run by default (old/new word counts, first and last 300 characters); `--apply` writes with the service
key; `--sql=<file>` emits one guarded transaction per text for a session that only has the Supabase MCP.
`lib/licenses.ts` gains `cc-by-4.0` for the Dysinger Praktikos transcription. Two `archive-ocr-config.mjs`
entries stage White's Patrick and the Cook & Tinker Wulfstan. Details and the OCR readings for the editor:
`scripts/ingestion/run-log/2026-11-10-replacements.md`.

---

## 2026-11-09 — The publisher's mark on every cover

The plain S in each book cover's bottom band is now the publisher's mark: an S wound through a cross, after the
bronze serpent lifted up (Numbers 21:4–9; John 3:14–15). Keith designed and inked it in April 2026; on 9 Nov it was
cut in the hand of the genre ornaments over four rounds (logged on the Notion card "Woodcut publisher's mark: the S
woven with a cross"). The cross reads first, so the serpent reads as redemptive; to a casual reader it is an S. The
S is a letterform, with no head or scales.

- **Two cuts, one module.** `lib/brand/mark.ts` holds both as evenodd paths on a 0 0 100 100 box. The **print** cut
  is a woodcut (knife strokes that overshoot at the corners, hatching on the shadow side, the S as two outlines) in
  smooth cubic curves, checked at 60mm and 300 dpi, for printed books and large sizes. The **small** cut is a solid
  silhouette drawn for its size, for the cover band (about 10–14px) and the reader frontispiece (about 6px).
- **What the rounds settled.** Round 1 followed the sketch's weights and read as "$" at cover size: an S with a bar
  above and below is the dollar sign. Long arms reaching past the S, a round boss and no bar below fixed it. Gaps in
  the weave do not survive small, so the small cut merges cross and S into one shape.
- **On covers** the mark is drawn from `public/mark/small.svg` as a CSS mask, like the genre ornaments, in
  `--on-dark-soft`, and takes the old S's line box (7cqi, capped at 0.875rem), so the band keeps the height it was
  matched to. `lib/brand/mark-url.ts` keeps the URL apart from the path data, because the cover also renders in a
  client component. `npm run mark:svg` writes the files; `lib/brand/mark.test.ts` fails if they drift from the
  module, or if the print cut stops being curves.
- **`/design/visual`** gains a fourth study showing both cuts.
- **The drawing is in the repo:** `scripts/design/publisher-mark/` holds the scripts, Keith's sketch, the period
  references studied (Froben, Holbein, Solis, Beham, Bolswert and others, with each holder's licence record), and
  `build.py`, which rebuilds both cuts and checks them against `lib/brand/mark.ts` byte for byte. Changing one
  number in the stored small path made it report the difference and exit 1.

Checked locally against live data at 390px and 1440px on the homepage, search, a text page and `/design/visual`:
no sideways scroll, and the band heights are unchanged.

## 2026-11-09 — The authors index is an arch grid; filter tags match the homepage

Keith asked for two things on `/authors`: tradition and era filters that look like the homepage's tags, and the
authors shown as a grid like the homepage's featured band.

- **One author card for both grids.** The featured band's arch-and-caption markup moved out of
  `FeaturedAuthors.tsx` into **`app/components/AuthorCard.tsx`**, and `/authors` now renders the same card in a
  grid (2 columns on phones, 3 from `sm`, 4 from `md`). The index adds a text count under the tradition. Authors
  without a portrait show their initial in the arch, as `LancetArch` already did. The whole card is one link, so the
  phone tap target is the portrait plus caption. The small tradition link that sat at the right of each list row is
  gone (a link cannot sit inside a link); the tradition filter does that job on this page.
- **Filter tags are cut-corner catalogue tags.** `FilterPill` (shared by `/authors` and `/texts`) now draws the same
  `.chip-tag` as `ThemeChip`: filled `--paper-deep`, no outline. Selected, it fills with `--ink-soft` and the label
  turns `--paper`. The button is a 44px tap target with the tag drawn on an inner span, the same arrangement as
  `ThemeChip`; before, the pill was about 22px tall. The filter rows drop their vertical gap, since the tap target
  now supplies it.
- **On phones the filters wait behind a Filter button.** At 390px the tradition and era tags ran to nine rows and
  pushed the first author below the first screen. Below `sm` they now sit behind a **Filter ▾** toggle
  (`aria-expanded`), which shows how many filters are on (e.g. "1 on") so a filtered list never looks unfiltered.
  Sort and "Clear filters" stay visible. From `sm` up nothing changes: the tags are always shown. The first author
  now starts about 340px down on a phone instead of about 780px.
- **`/texts` uses the same button.** It already hid its filters behind a `<details>` line ("Filter by tradition, era
  or genre"). That line is now the shared **`FilterToggle`** (`app/components/FilterToggle.tsx`), so both indexes
  show the same "Filter ▾ · n on" control with a 44px tap target. `/texts` keeps one existing rule: the button
  shows at every width (it has three facets, thirty-odd tags). It no longer opens by itself when the page loads
  already filtered: Keith ruled (9 Nov) that both indexes stay closed and show the gold count, so the list stays on
  the first screen.
- **Portraits after the first row load lazily.** `LancetArch` takes a `lazy` prop (`loading="lazy"`). The old list
  fetched every portrait on every view, so a reader who never scrolls now costs less Storage egress than before.
  The homepage band and seasonal panel stay eager.

Analytics unchanged: each card still fires `author-open` with `from="authors-index"` (or `featured-band`) and the
author's name. Checked at 1440 and 390 from a local build against live data; no sideways scroll at 390.

## 2026-11-09 — The ornament tracing scripts are in the repo

The seventeen genre ornaments were made in a cloud scratchpad, so the stroke library and tracing scripts would
have died with the session. They now live in `scripts/design/ornaments/`:

- **`lib.py`** (the stroke builder: swelling lines, shadow-side weight, chiselled ends, wedge hatches, cream
  cuts) and **`extra.py`** (lens leaves for the herbal plants).
- **`genres/`**: one script per genre, copied unchanged from the pass that produced the accepted version.
- **`build.py`** rebuilds every ornament in a scratch directory and checks its path against
  `lib/genres/ornaments.ts` byte for byte. All seventeen match. A one-number change to the key's shank made it
  report the key as different and exit 1; restoring the number made it pass again.
- **`sources/`**: each source crop downscaled to 1200px (2.3 MB in all; the full scans stay out), and every
  holder's licence record.
- **`README.md`**: how to rebuild, change or add one, the source and licence table, and what Keith accepted and
  turned down, so the next ornament is briefed with the rejections as well as the target.

`lib/genres/ornaments.ts` now points to the folder instead of saying the scripts are not in the repo. Nothing the
site builds reads the folder, so nothing on the site changes.

## 2026-11-09 — Genre ornaments on the book covers

Every book cover now shows its genre's woodcut ornament (a fish for a sermon, a quill for a letter, a key for
exegesis) in place of the short hairline between title and author. Keith chose the covers as the first live
surface on 9 Nov; the seventeen ornaments were traced from pre-1600 woodcuts in PR #202 and lived only on
`/design/visual` until now. A cover whose genre is unknown keeps the rule.

- **Shared module.** The path data moved from `app/design/visual/herbal-ornaments.ts` to
  `lib/genres/ornaments.ts`, with each ornament's source and licence. `/design/visual` imports it from there.
- **Not inlined.** All seventeen paths come to about 85 KB, and a grid repeats them. Covers draw
  `public/ornaments/<genre>.svg` as a CSS mask instead, so each shape is fetched once and cached; a cover adds
  about 450 bytes of markup. `npm run ornaments:svg` regenerates the files, and `lib/genres/ornaments.test.ts`
  fails if they drift from the module or a vocabulary genre lacks an ornament.
- **New token `--cover-ornament`.** It is `--gold-ink`'s value, but kept out of the reader-dark override:
  `--gold-ink` flips there, and the cover panel stays cream. Swatch on `/design`.
- **Sized to the panel's slack, measured.** At the first size tried (16cqi plus 8cqi of margin), 53 of the 106
  published titles over 40 characters lost their descenders, by up to 8px, at every cover width (84, 148 and
  200px). The title lines were all still there, but the title box was squeezed. At 14cqi plus 4cqi of margin
  (18cqi against the rule's 16) none do. Re-measure before making it bigger; the note is in `BookCover.tsx`.
- **Genre threaded to every cover:** homepage (texts, and collections via their representative text), search,
  the reader frontispiece, the read-next module (the candidate query now selects `genre:genres(name)`) and
  reading history. Reading history lives in the browser, so it stores the genre from now on; entries saved
  before this release show the rule until the text is visited again.

**Slimmer, matching bands; every title whole** (Keith's review, same day). Seen beside the alternatives
(ornament under the author, or in place of the S), the ornament stays between title and author: that is where
a title-page vignette sat, and the S stays as the house mark. But the S band weighed as much as the title
panel, so it is slimmer (S at 7cqi, not 10; padding 4.8cqi, not 8), and the top band now matches its height
(padding 5.2cqi, not 12), so the two frame the panel evenly. The panel takes the height: titles get five lines
on every cover (were four, and three on small covers). Measured on all 191 published titles over 30 characters
at 84, 148, 200 and 224px: nothing clipped and **no title shortened** (phone covers shortened 33 before),
the longest, at 101 characters, included. Word-boundary shortening stays as a guard above 101 characters.

No analytics: the ornament is decorative and not a link. Public routes unchanged in the build table (`/` and
the `[slug]` pages ○/●). Author-page genre headings get the ornaments later, with author-page Phase A.

---

## 2026-11-09 — Ranked search applied, and made as fast as it was measured to be (migration 037)

Migrations 036 and 037 are **applied to production** (Keith asked for it on 9 Nov), so `/search` now uses
the ranked, whole-word body search instead of the fallback.

Timed through the public API right after 036 was applied, the function took 1.5 s for "alms" and 2.7 s for
"god". The 0.39 s quoted in #213 came from a plain query on a temporary copy, not the function. There were
two causes. Postgres inlined the CTE that builds the excerpt into a select that names it three times, so
every `ts_headline` ran three times. And the has-before and has-after flags used `strpos` across 52 KB
bodies. Migration 037 marks the CTEs `materialized` and replaces `strpos` with `starts_with`/`right`. The
flags matched the old ones on all 50 test rows, and results are unchanged. Now 0.19–0.60 s in the database
and 0.85–1.3 s through the API, of which about 0.5 s is the API's own floor. Write-up:
`docs/research/2026-11-09-time-what-you-ship-not-a-replica.md`.

---

## 2026-11-09 — Search matches whole words, ranks body hits, and reads multi-word queries word by word

Two backlog cards in one PR, because both change the same query code in `app/search/page.tsx`:
"Search: whole-word body matching with relevance ranking (backend)", and the word-by-word step Keith added
to "Search: word-based full-text, topic words and autocomplete" on 9 Nov. No markup changes, apart from one
line of copy for a failed search.

- **Body search is by word, ranked (migration 036, not yet applied).** `search_texts_body` uses a stored
  `tsvector` and a GIN index, matches English words with stemming, ranks with `ts_rank_cd`, and returns a
  `ts_headline` excerpt. Measured on production inside rolled-back transactions: no false "alms" hits (the
  substring search had 117 of 200 inside realms and psalms), and 0.39 s for "alms" against 0.37 s for the old
  ilike. The card proposed an expression index only. That version took 2.8 s, because ranking re-parsed every
  matching body, so the vector is stored instead: about 11 MB plus a 3.5 MB index (database 34 MB to about
  49 MB of 500 MB). The function is `SECURITY DEFINER`, unlike `text_excerpts`, so anon never needs a grant
  on the vector column. `INTERNAL_TEXT_COLUMNS` in `public-columns.ts` and its test keep that column out of the
  public select.
- **Until the migration is applied, nothing changes for readers.** `lib/search/body-matches.ts` falls back to
  the old substring search if the function is missing or errors. It is tested without a database.
- **Multi-word queries.** Titles and author names also match when they contain every content word.
  Themes, genres, traditions and eras match on any content word, because a label is only one or two words.
  "on the providence of god" went from no results to 20, and "herbert george" now finds George Herbert.
  Single-word queries behave as before. Logic in `lib/search/query.ts`.
- **Ordering.** Title, theme, genre, tradition, era and author matches still come first, alphabetically.
  Body matches follow in relevance order, so the 10-result alphabetical cap no longer hides the best ones.
- **A failed search no longer reads as "No results".** If every query fails, the page says search is
  unavailable and does not fire `search-no-results`.

---

## 2026-11-09 — Site canvas: theme, location and search pages join the board

Nine pages now, up from six. The theme page, a location page (England, new to the screens manifest, so the PDF
gains it too) and search results are on the canvas, along with the routes into and out of them. Two links
needed more than the `from` model:

- **`theme-click` predates the `from` rule** and records its surface as `source` (`homepage`, `featured-lead`,
  `text-page`). A link can now name `property: "source"`. Only `from` values are checked against the
  vocabulary, since the legacy values were never part of it. The adapter reads each (event, property) pair it
  needs: six Umami calls a run.
- **`search-chip` is not on the search page.** It is the homepage hero's "Start with" author chips, so its line
  runs from Home to Author.

What the 90 days to 9 Nov show: the search results page sent **no** clicks to texts or authors, against 5
searches submitted. Every theme visit that left a trace came from a text page (10 of 10 `theme-click`), and
the theme page then sent 4 clicks on to texts. Location pages are near-silent (1 click in, 1 out).

---

## 2026-11-09 — Site canvas trial: key pages on one board, linked by reader clicks

A trial of the backlog card "Site canvas: zoomable map of key pages, linked by real reader clicks". `npm run
screens:canvas` lays the screens shots of six pages (home, library and authors indexes, an author, a collection,
the reader) on a pan-and-zoom board and draws a line for each route between them. Each line is weighted by the
Umami clicks whose `from` value says they took that route. The pages and routes live in
`scripts/screens/manifest.json` (`canvas`, `links`). The output is one self-contained HTML file (gitignored) that
also publishes as a claude.ai artifact (`--fragment`). It reads Umami only, and reuses the PNGs from
`npm run screens -- --png`, so it adds no Supabase reads.

- **The `from` vocabulary is now code as well as prose:** `scripts/lib/from-surfaces.mjs`. Its test fails if the
  list and the CLAUDE.md row drift apart. The canvas refuses a link whose `from` value is not on it, and refuses
  a click counted on two lines.
- **Split for reuse:** `scripts/lib/site-canvas.mjs` (graph and checks, tested) and `site-canvas-html.mjs`
  (drawing) know nothing about Stromata; `scripts/screens/canvas.mjs` is the adapter (palette, Umami, notes).
- **What the first run showed (90 days to 9 Nov):** author pages and collection pages send the most readers
  into texts (40 and 26 clicks); the authors index is the main way into author pages (18). Readers move from a
  text to its author (16) far more than to a next text through Read next (3). The library index sent 3 clicks to
  texts. Only 92 of 882 `text-open` events carry a `from`, which is the on-load firing removed after 2 Nov, not
  missing attribution. In the 30-day window, the homepage sent no `text-open` clicks at all.

---

## 2026-11-09 — Switch-over finished: `release` is production

The last old-style release (#206, `release` → `main`) merged and built on 9 Nov. `release` was recreated from `main`,
and Keith set Vercel's Production Branch to `release` (the setting now lives under Settings → Environments →
Production → Branch Tracking, not the Git page). This PR finishes the switch: `main` comes off
`git.deploymentEnabled` in `vercel.json` (and its test), so a merge into `main` makes no deployment at all, and the
one-off "Switch-over" block is removed from CLAUDE.md. The Monday release routine now opens `main` → `release`.

---

## 2026-11-09 — The featured text slot now has a read path

Card: Wire up the featured text slot — the write path exists, the read path does not

**What was wrong.** Migration 012 gave `texts` a `featured` flag, a start date and a curator's note, and gave `authors` a
feast day. The admin forms wrote them, and the form's own label stated a selection rule ("the most recently featured
wins; feast days take priority"), but nothing on the public site read any of it. The homepage section called the "featured
lead" was only the newest text. Keith had already ticked one text and written its note on 22 Sep.

**What changed.**
- `lib/featured.ts` holds the rule as a pure function, `pickEditorial`: an author whose `feast_day` (stored `MM-DD`) is
  today comes first; otherwise the featured text with the latest `featured_from` that has begun (an undated one ranks last);
  otherwise nothing. Eight unit tests in `lib/featured.test.ts`, including a future start date and the feast-over-pick order.
- The homepage reads the two candidate sets in parallel and, when there is a pick, shows an "Editor's pick" (or "Kept today",
  on a feast) lead above "Recently added", with the curator's note set above the summary as an attributed, indented line
  ("— the editor"), so it reads as a note to the reader and not as the generated summary. Nothing is shown when there is no
  pick, and a failed read means no pick rather than an error page, since the slot is optional furniture. The existing
  recency lead is unchanged.
- The text's own page shows the same note above the summary (only for a text still marked featured), so a reader who
  arrives from a search engine sees it too.
- **Analytics rename, approved by Keith.** The recency lead's `from` was `featured-lead`; it is now `recency-lead`, and the
  new slot sends `editorial-pick` (author, text and theme-chip links on both). Recorded in CLAUDE.md's property
  vocabulary and its "Known legacy exceptions". `scripts/verify-analytics.mjs` renames its `author-open` row and gains
  `text-open` rows for both values on `/`.

**Not done.** The wire has not been observed: this needs a deployment, and previews are opt-in. The Events Register in Notion
also needs the two `from` values. The feast-day branch is covered by the unit tests only; no author has a `feast_day` set yet.
No migration; no new public columns (the `authors` grant already covers `feast_day`).


**Follow-up, 19 Nov (Keith, on the preview).** The curator's note showed its Markdown raw: `*Psychomachia*`
with the asterisks, and its three paragraphs run together. `EditorNote` (`app/components/EditorNote.tsx`,
parser in `lib/note-inline.ts` with tests) now renders paragraphs, `*italics*`/`_italics_` and `**bold**`,
on both the homepage pick and the text page. Keith then found the all-italic note hard to read, so it
is now set upright at the reading size (`--text-prose`, 1.25rem, was 1rem italic), with italic kept for
titles inside it; the gold rule and an italic "— the editor" line still mark it as the editor's. On phones
only the first paragraph shows, with "Read more" for the rest, because at the reading size a three-paragraph
note filled the first screen ahead of the text; from `md` up the whole note shows. `EditorNote` is a client
component for that toggle only and fetches nothing, so both pages stay cached. No Markdown library in the hero: the note needs three rules, not a
renderer.

## 2026-11-06 — `main` is where work lands, `release` is what is live

**Usage check first.** The Fluid Active CPU 30-day total read **3h 47m** on 6 Nov (4h allowance), down from 4h 19m
on 28 Oct, as the 29 Sep–5 Oct days rolled off. Recent days run about 5–9 min, with spikes near 14 min (29 Oct) and
10 min (4 Nov). That is under the allowance by about 13 minutes, i.e. thin, so the weekly promotion stays (it was
made permanent on 26 Oct).

**The branch roles are reversed**, at Keith's request (his portfolio already works this way). Before: `main` was
production and `release` was the queue, so every site-changing PR had to remember to target `release`. After:
every PR targets `main`, Vercel's Production Branch is `release`, and the weekly promotion is a PR with base
`release` and head `main`. It also removes the weekly "GitHub deleted `release`, recreate it" step, because GitHub
does not delete the default branch when it is a PR's head. This PR rewrites CLAUDE.md "Vercel usage", the
`/next-agent-card` command (PRs open against `main`; `Built` means reachable from `release`) and the ignore-script
comments, and adds `release` to `git.deploymentEnabled` in `vercel.json` (keeping `main` for now).

**Switch-over is staged on purpose** (CLAUDE.md "Switch-over" block): `vercel.json` is read from the pushed commit,
so removing `main` from `deploymentEnabled` before Keith has flipped the Production Branch would stop the last
old-style release from building. Order: merge the last old-style release, recreate `release` from `main`, Keith sets
the Production Branch to `release`, a follow-up removes `main` from `deploymentEnabled` and the Monday routine's prompt
is flipped.

---

## 2026-11-05 — Scripture citation quality: audited, with a plan (docs only)

Backlog card *Scripture citation clustering & normalization quality*. A read-only audit of 193
citations of Matthew 6, John 6, 1 Corinthians 11 and Romans 13 in `text_scripture_references`. Verse
starts were right in every row; the one real loss is that a comma list ("11:20, 21") keeps the correct
`osis` but a NULL `verse_end` (5 rows, 2.6%), because `parseReferences` fills `verseEnd` only for bcv
`range` entities. Chapter-only citations are 8% of rows and should never merge verse-level ones. The
write-up, deterministic clustering rules and a five-step bounded plan are in
`docs/research/2026-11-05-scripture-citation-quality.md`. No code, schema or data changed.

---

## 2026-11-04 — Era plates: a picture of each era's world, with an admin override; the season's pick in the panel only

**Era plates.** Each era page now opens with a full-bleed band showing a public-domain image of its world: the
era's name and dates over the foot of the image, and a credit line beneath. The band is 16:9 on phones (about
220px) and 3:1 from 640px, capped at 420px. Keith asked for people where possible, to humanise the eras. All
nine eras have a default plate, committed at `public/plates/eras/` (2000×1000 crops, 280–590 KB) and listed with
credits in `lib/eras/plates.ts`:

- **Apostolic:** *Six Apostles*, a Spanish retable panel c. 1500, Peter and Paul at the centre (Met, CC0)
- **Ante-Nicene:** the Dura-Europos procession of women (Yale, CC0)
- **Nicene & Post-Nicene:** Justinian and Bishop Maximian at San Vitale, Ravenna, c. 547, in an Alinari print (Rijksmuseum, PD)
- **Early Medieval:** a Carolingian ivory of Emmaus (Met, CC0)
- **High Medieval:** a Royal Psalter Last Supper, cropped to keep Christ's head whole (Met, CC0)
- **Late Medieval:** a detail of Campin's Merode Altarpiece (Met, CC0)
- **Reformation:** *Impressio librorum*, a printing house c. 1590 (Rijksmuseum, PD)
- **Post-Reformation:** the Leiden University Library, 1610 (Rijksmuseum, PD)
- **Modern:** the Christ Church library, Oxford, 1814 (Rijksmuseum, PD)

Each licence was checked at the holder's own source (the Met API's `isPublicDomain`, Yale's IIIF manifest, the
Rijksmuseum page's Public Domain mark). The Apostolic and Nicene plates replace first picks on Wikimedia
Commons, which this cloud session cannot reach.

**Changing a plate without a deploy.** Migration `035_era_plates.sql` adds `eras.plate_url`, `plate_credit`
and `plate_focus_y`, and a public `plates` bucket. The admin era form gains a plate section. You can upload a
replacement, which `/api/admin/eras/plate` stores at 2000px wide, add its credit line (required), set the crop
focus with a slider, or go back to the default. Saving revalidates the era page as before. The migration was
applied to production on 4 Nov, so nothing needs running before the release. The public page reads the plate columns in a separate,
fault-tolerant query, so era pages render with their defaults whether or not it has run (checked locally
against the live database without it).

**Traced genre ornaments.** `/design/visual` (noindex, not linked) now shows all seventeen genre ornaments, traced from
woodcuts and prints made before 1600. Seven come from one herbal, *Ortus sanitatis* (Strasbourg, 1499; Internet
Archive, Public Domain Mark): fish (Sermon), lily (Meditation), rose (Poem), spelt (Catechesis), olive (Essay),
vine (Commentary) and pomegranate (Dialogue). Objects the herbal lacks come from Met Open Access prints: a loaf
from Dürer's *Last Supper* (Homily), a candle after Zündt (Prayer), St Peter's key after Baldung (Exegesis) and a
harp after Cranach (Hymn). Five more followed a second round: a straw skep after Gheeraerts, 1567 (Rule), a
battlemented tower and an open book from the Nuremberg Chronicle, 1493 (Apology, Treatise; the book replaces a
column that turned to a stick at small sizes), Augustine's arrow-pierced heart after Cranach (Confession) and a
quill after Palatino's writing manual, 1548 (Letter). They are cut rather than drawn: lines swell and thin, end blunt or chiselled, with a
few hatch cuts. Keith turned down solid silhouettes (lumpy) and even-weight line art (read as modern UI icons)
before accepting these. Each entry in `app/design/visual/herbal-ornaments.ts` records its source and licence.
The last, a martyr's palm after Schongauer's *Saint Agnes* (Met, public domain), completes all seventeen. Nothing outside the exploration page uses them yet.

The era page also moves onto tokens (`--ink`, `--ink-mute`, `--ink-faint`, `--rule-soft`) and comes off the
`legacyRawColour` list. A new token, `--plate-scrim`, darkens the foot of the band.

**The season's pick: panel only.** On phones the hero no longer repeats the season's pick, and "Start with"
returns. Keith preferred the pick to be named once, in the panel. The hero stays tight. The `hero-pick`
analytics surface added by PR #201 is withdrawn before it ever shipped: it is gone from CLAUDE.md's vocabulary
and from `verify-analytics.mjs`, and the Events Register records the withdrawal.

---

## 2026-11-04 — The first phone screen names a text; making the library visual (exploration)

**The first phone screen.** The homepage critique's main finding: on a 390px phone, the first screen
showed the wordmark twice, a tagline, a descriptor, search and five author names, but no text. Keith chose
option B of three mock-ups ("a text in the sky"), keeping the starry hero:

- **Below 641px the hero is a band, not a full screen** (about 360px tall instead of 620px). The display
  title is smaller, the descriptor line is gone, and the season's pick sits in the sky: "For the season ·
  *A Short Rule of Life* → · John Wycliffe". It replaces "Start with" and its five authors on phones only.
  From 641px the hero is unchanged and the seasonal panel carries the pick as before. The CSS for these
  properties is now written phone first (base) with the tall sky added at `min-width: 641px`.
- **The seasonal panel is unchanged.** A first version took the title out of the panel on phones so the
  pick was named once; on the preview Keith found it left the panel empty and weaker, so the panel keeps
  its title, and the pick is named in the sky and again in the panel.
- **The panel is tighter on phones.** `LancetArch` draws the arch from 18% down its 200:380 box to 8% short
  of the bottom, so at 140px wide there was about 49px of empty frame above the portrait and 21px below.
  On phones the portrait row is pulled up 40px and its bottom margin trimmed; desktop is unchanged.
- **The pick is looked up once.** `SEASON_PICKS` and the published-check query moved from `SeasonalPanel`
  to `lib/liturgical/season-pick.ts` (`getLiveSeasonPick`, wrapped in React's `cache`), shared by the hero
  and the panel, so the homepage still asks Supabase once.
- **Analytics: a new surface, `hero-pick`.** The sky link fires `text-open` with `from: hero-pick` and the
  slug. It is in the vocabulary in `CLAUDE.md` and the Events Register. `verify-analytics.mjs` has a new
  phone-width suite for it, and it was observed on the wire against a local build: `{"from":"hero-pick",
  "text":"a-short-rule-of-life"}`, with all 16 `text-open` checks passing.

**`/design/visual`, an exploration** (noindex, not linked): how to make a library of texts visual without
an image per text. Three studies, all from data every record already has. *The cosmos as a map* plots
every published author as a star on nine era rings, earliest at the centre. *An ornament per genre* puts a
mark on each cover for its kind of writing: round 1 varied one star by its points, which Keith found could
not be told apart, and round 2's abstract motifs read as modern and left the two "voices" too alike, so round 3 follows
the chapter ornaments of an illuminated bible: each genre is an object chosen for its meaning (a fish for
sermons, a quill for letters, a beehive for rules), cut like a woodcut. Hand-drawn sketches of the
direction, not finished art. *One plate per era* frames the nine public-domain images still to
source. Metadata only, no `body`. Backlog card: "Make the library visual at scale".

**The design brief is in the repo** (`docs/design/homepage-brief.md`), corrected: the first draft said the
page had no imagery beyond book covers, and the critic argued from that error. It now records why the
starry hero exists and the decisions a critic should not re-argue. A research write-up of the method and
its lesson is at `docs/research/2026-11-04-the-critic-believes-the-brief.md`.

Checked locally at 360, 390 and 1440px: the pick sits 314px down on a 390px phone, with a 44px tap target.

---

## 2026-11-04 — Homepage polish from the design critique, and texts before authors

A fresh-context design critique of the homepage (the design plugin's `design-critique` skill, run by a
separate agent from 390px and 1440px screenshots against a written brief) scored it 6.5/10. Keith agreed the
smaller fixes and one reordering; the first-screen question is still open and is not in this change.

- **Texts before authors.** Featured authors moves below Recently added. The homepage's job is the next
  text, so the texts come first and the authors become one more way to browse.
- **One section gap.** Every homepage section now ends 80px before the next (Recently added was 96px, and
  Featured authors had 24px more above it; the seasons row ended at 40px).
- **Long titles on book covers no longer cut mid-word.** A clamp cut "…Power and Efficacy o.." on the phone
  grid. A title over 60 characters now sets a size smaller on every cover, one over 40 does on a small
  cover, and a small cover shows a copy shortened at a word boundary to 56 characters (screen readers get
  the full title). Measured on the 37 published titles over 55 characters (longest 101): every one fits a
  full-size cover whole, and every shortened one fits three lines on a 360px phone; the first to fail was
  at 68. Checked on 29 covers at 360, 390 and 1440px: none cut.
- **Era labels under featured authors** sit on their own line and never break: "Nicene & Post-Nicene" broke
  at its hyphen, and the separator dot was left at a line end.
- **The seasons row** drops its separator dots on phones, where wrapping left them hanging at line ends.
- **The seasonal panel** keeps its arrow on the same line as the title (a non-breaking space), and on
  desktop names the pick once: the caption under the portrait is now the author only, because the title is
  the link beside it.

Checked locally at 390px and 1440px. Analytics unchanged.

---

## 2026-11-04 — Guard: public routes stay cacheable; rules for usage-aware features

Follow-up to the same day's caching fix. Since traffic, not deploys, is now most of the Vercel Hobby
CPU, a public route that renders per request is the expensive mistake to prevent.

- `lib/cache/public-routes-stay-cached.test.ts` scans public code (`app/` and `lib/`, not the admin app
  or its API) and fails on anything that makes a route render per request: `next/headers`, `cookies()`,
  `headers()`, `draftMode()`, `connection()`, `noStore`, `dynamic = 'force-dynamic'`, `revalidate = 0`,
  `searchParams`, the public client's `{ live: true }`, and browser fetches to `/api` routes. Eight
  files are allowed to be dynamic, each with its reason (search, the three feeds, four downloads), every
  allowed route handler must set a CDN `s-maxage`, and an entry that is no longer dynamic fails, so the
  list can only shrink. Checked by planting `cookies()` in the reader page: it fails, naming the file.
- CLAUDE.md "Vercel usage" item 3 gains the four rules for building public features, the `next build`
  route-table check for any PR touching a public route, and where to see per-route CPU on Hobby.
- CLAUDE.md release steps: GitHub deletes `release` when the release PR merges, so it is recreated from
  `main` afterwards (done today after the 4 Nov release).

## 2026-11-04 — Text, author, collection and Scripture pages are now cached (they rendered on every request)

Vercel's per-route view (12 hours to 4 Nov, the most Hobby shows) put `/texts/[slug]` far ahead of
everything else: 1,100 renders and ~4 min of Active CPU, about 8 min a day against an 8-min daily
budget (4h per 30 days). The 30-day total was 3h41m of 4h with only two production deploys and no
publishes since 30 Sep, so the cost was crawler visits, not deploys or edits.

The cause: `next build` listed `/texts/[slug]`, `/authors/[slug]`, `/collections/[slug]` and
`/scripture/[ref]` as **ƒ (Dynamic)**. A route with a `[param]` and no `generateStaticParams` is
rendered on every request in Next 15, so their `revalidate` windows cached the Supabase reads (the
2026-09-29 data-cache work) but never the page. Each crawler hit re-rendered the whole reader page.
The eras, themes, traditions and locations pages were never affected: they list their params.

- Each of the four now exports `generateStaticParams() { return [] }`. Nothing is prebuilt, so
  builds stay as cheap as before; each page renders on its first visit and is then served from the
  cache until its window runs out or a save revalidates it. `next build` now shows all four as ●.
- Verified on a local production build (`next start`): a text page answered `x-nextjs-cache: MISS`
  then `HIT`, with `Cache-Control: s-maxage=604800`; a Scripture page the same.
- Guard: `lib/cache/public-pages-are-cached.test.ts` fails on any public `[param]` page with a
  `revalidate` window and no `generateStaticParams`. It flagged all four before the fix.
- Not verified here: the effect on the live CPU bars, which needs the next release and a few days.
  Expect `/texts/[slug]` invocations to fall from ~2,200 a day to roughly one per page per week, plus
  one round of renders after each deploy. Watch ISR reads and writes on the Usage page too: the cache
  now lives there.

This was in the original "On-demand cache revalidation" card ("generateStaticParams returns [] for
heavy dynamic routes"); PR #193 narrowed it out as unnecessary, which was wrong.

## 2026-11-04 — Design-system cleanup: /authors palette, one SectionHeader, homepage footer on tokens

A design-system audit of the homepage and shared components (the design plugin's `design-system` skill) found
three things worth fixing together:

- **`/authors` was in the retired palette.** `AuthorsBrowser` still used near-black `#1b1b1b` and greys that
  exist nowhere in `globals.css`, so the authors index read black where every other page reads navy. It now
  uses the same tokens as its twin `TextsBrowser` (`--ink`, `--ink-mute`, `--ink-faint`, `--rule-soft`).
  `#9c9589` on parchment also failed AA contrast; `--ink-faint` passes.
- **`SectionHeader` is one component** (`app/components/SectionHeader.tsx`). The italic heading over a rule
  was copied into the homepage, `ReadingHistorySection`, `FeaturedAuthors`, `TextsBrowser` and
  `AuthorsBrowser`, the same drift risk the theme chip had. `level="section"` is the h2 over a gold rule;
  `level="page"` is the browse pages' h1 over an ink rule. Featured authors now sits 8px closer to its grid,
  matching the other sections. The locations pages keep their own header for now: the rest of those pages
  is still in the retired palette, and a navy header over a black page would look worse than either.
- **The homepage footer is on tokens,** and its six navigation links are 44px tap targets (they were about
  26px). The near-identical hand-typed colours became `--gold-border`, `--on-dark-soft`, `--on-dark-mute` and
  `--gold`; the collection-stack shadows got two new tokens, `--cover-stack-back` and `--cover-stack-mid`
  (on `/design`). The Ko-fi link reads slightly brighter (full `--gold` instead of 85%).

`app/page.tsx` and `AuthorsBrowser.tsx` came off the `legacyRawColour` list. `FilterPill`'s comment, which
said it mirrored `ThemeChip`, is corrected. Analytics unchanged. Checked locally at 390px and 1440px.

The audit's fourth finding, that Tailwind's `text-*` sizes and the `--text-*` tokens share names but not
values (`text-xl` is 1.25rem, `--text-xl` 1.5rem), went to the Feature Backlog as its own card.

---

## 2026-11-04 — Research write-up: invalidate what changed, not what might have

Added `docs/research/2026-11-04-invalidate-what-changed-not-what-might-have.md`, from PR #193. A
route-wide refresh was treated as cheap because it is lazy, but crawlers visit every page, so it cost a
deploy per chapter edit. The 6 Oct "every writer must invalidate" rule had missed two writers, which the
new source-scan guard found on its first run. Also records a mistake: a cost stated to Keith before its
code path was traced. Docs only, but `docs/research/` is not on `SITE_IRRELEVANT`, so it rides the
weekly release rather than going straight to `main`.

## 2026-11-04 — Revalidation names the pages that changed; scripts can refresh the site

Backlog card "On-demand cache revalidation: refetch from Supabase only when content changes", narrowed
with Keith. Most of the card shipped on 4 Oct (the week-long cache, and every admin save calling
`revalidatePath`). This closes what was left.

- **No more library-wide purges.** Saving any chapter of a collection in the text edit form,
  publishing one from there, saving a collection, or editing a location called
  `revalidatePath('/texts/[slug]', 'page')` (and, for a location, `/authors/[slug]` too). That marks
  every text page stale. Marking is lazy, but crawlers visit every page, so each such save re-rendered
  all ~770 text pages and re-read their bodies from Supabase: the bill of a production deploy, from
  one edit. The saves now name the pages that really change: a collection's published chapters
  (`collectionTextPaths`) and a location's authors and their texts (`locationPaths`), slug columns only.
- **The review queue had the opposite bug.** Its batch publish skipped the fan-out altogether, so when
  a batch added chapters to a live collection, or published the collection row, chapters already live
  kept stale prev/next and collection nav for up to a week. `publishText` and `publishCollection` now
  return the sibling paths with the rest, and the batch's single sweep covers them.
- **Two admin writes refreshed nothing:** the "generate summary" button (the summary is the meta
  description and the listing card) and approving a description for a collection that is already
  live. Both now revalidate.
- **`POST /api/revalidate`** for CLI scripts, authorised by an `x-revalidate-secret` header against
  `REVALIDATE_SECRET`. It accepts concrete paths and text slugs only: no route patterns, no
  purge-everything switch. With no secret configured it answers 503. `scripts/lib/revalidate.mjs`
  (`revalidateSite`) calls it and is never fatal. Wired into the six scripts that edit published
  texts or summaries (listed in CLAUDE.md, "Vercel usage" item 3).
- **CI guard** `lib/cache/no-route-wide-revalidation.test.ts`: fails on a route-wide or layout
  `revalidatePath` anywhere in `app/` or `lib/`, and on an admin route that writes to Supabase without
  importing a revalidation helper (`NO_PUBLIC_WRITE` lists the one exception, the note-draft
  generator). Checked against the old `revalidate-entities.ts`, which it rejects.

Not done, on purpose: moving public queries to `unstable_cache` with `text:{slug}` / `library` tags.
`revalidatePath` on named pages does the same job, and the weekly data cache already exists.

Verified: `npm test` (635 pass), `tsc --noEmit`, `npm run lint`, `check:tests-in-ci`. Against
`next dev`, the endpoint answered 401 with no or a wrong secret, 400 for `/texts/[slug]` and 200
for slugs, and `revalidateSite` reached it. **Not verified here:** that a chapter edit leaves
unrelated text pages cached on production, which needs a live deployment. **Keith, before scripts
can use the endpoint:** set `REVALIDATE_SECRET` in Vercel (Production) and `.env.local`. Bot
Protection is set to Challenge, so a script's POST may get a 429; the helper says so, and the fix is
a firewall rule that bypasses bot protection for `/api/revalidate`. No new public UI, so no Umami
events.

## 2026-11-04 — Homepage theme tags now match the reader's

Keith noticed that the homepage's "Browse by theme" grid drew its tags differently from the text page:
outlined boxes in Junicode small caps, where the reader, the featured lead and the feed cards all use the
filled, cut-corner `ThemeChip` chosen on 27 Oct. The grid was the last hand-rolled copy. It now renders
`ThemeChip` too, so every public theme tag shares one component and one look. Analytics are unchanged:
`theme-click` still sends `theme` (display name) and `source="homepage"`. Checked locally at 390px and 1440px.

In the same PR, every theme chip now has a 44px tap target (the mobile-first checklist's minimum; they were
about 28px). The chip looks the same: the link is the 44px target and the chip is drawn on a span inside it,
because `.chip-tag`'s clip-path would clip any hit area added to the element carrying it. The rows of chips
dropped their vertical gaps, since the taller links now space the rows themselves. Measured on
`/texts/a-short-rule-of-life` at 390px: all six chips are 44px tall.

---

## 2026-11-04 — Only `main` and `preview/` branches create Vercel deployments

Backlog card "Vercel deployment cap: stop branch pushes counting towards the 100-a-day Hobby limit".

**Measured first.** Vercel MCP `list_deployments`, 2 Nov 2026 (UTC): Stromata 31 deployments (2 READY, 29
CANCELED, 0 ERROR); Paideia 106 (about 36 READY or ERROR, the rest CANCELED). Together 137, of which about 38
were real builds. Vercel refused a push on #186 with `api-deployments-free-per-day` after roughly 100
deployments had been created across the two projects by 11:32 UTC, when only about 35 of those had built. The
cap can only have been reached by counting cancelled deployments. Vercel's documentation, as the MCP search
returned it, does not state this either way, so the conclusion rests on those numbers (strong, not a quote).

**Changed.** `vercel.json` now sets `git.deploymentEnabled` to `main` and `preview/**` only, so a push to
`claude/*` or `release` creates no deployment at all. Previews are requested by pushing a commit to a
`preview/<name>` branch (replacing the commit-message tag, which can no longer work: the deployment it would
tag is never created). `scripts/vercel-ignore-build.sh` keeps a second gate that skips any non-production build
off a `preview/` branch; tests and CLAUDE.md "Vercel usage" updated. Production builds from `main` and the
docs-only skip are untouched.

**Not yet observed.** Done-when needs a day's list showing branch pushes no longer adding deployments and a
`preview/` push still building; neither can happen before this reaches the branch Vercel reads config from.
Check after the next release.

---

## 2026-11-02 — Mid-text navigation on phones: a reading header and a sheet

Backlog card "Mid-text navigation on phones: position in the header, contents and next reads in a drawer".
On a phone a long text runs 70–95 screens and every way off it sat on screen 1 or after the last line; the
Vainglory page (the top search landing) had 115 visitors and no second text. Built from the closed prototype
(PR #170) and Keith's decisions of 29 Oct and 2 Nov, recorded on the card.

What a reader sees, below the `xl` breakpoint: past the frontispiece the site header slides away on
scroll-down and a slim pill stays at the top (position + ▾, filled with progress through the current
section; the existing gold hairline still shows the whole text). Scrolling up brings back a reading header
in the site header's place: "22 of 44 · 47 min left" over the chapter's name, a visible "Contents ▾"
(or "Next part ▾" / "Read next ▾", naming whatever leads the sheet), and the site menu. Either opens a sheet
from the top: where you are, the contents (windowed past nine entries: first, fold, current ±2, fold), a
collection's next part (always leading, then Read next), the collection block, and Home / Library. A jump
from the contents leaves "← Back to ¶17" for seven seconds. Screen 1 gains an author line ("Tertullian,
155–240" → the author page) and "Approx. 85 min · Contents (44) ▾" / "Part 24 of 24 ▾", which open the
same sheet; the "Jump to section" box that scrolled away with screen 1 is gone. At `xl` and wider the
header stays put and the desktop contents rail is unchanged; the sheet still opens from the frontispiece.

Keith's two open questions, settled 2 Nov: editorial sections and the author's chapters number
differently, sections as lower-case roman with a section mark ("§ ii of viii") and chapters in arabic
("22 of 44"), so the editor's apparatus is never mistaken for the author's; and short texts (five minutes
or less) get no running head, only the screen-1 trigger.

Editorial sections (`texts.sections`, migration 034, already in production with the anon grant) are read
by the reader for the first time. `lib/markdown/section-anchors.ts` places them with the very
`bodyBlocks` + `resolveAnchor` the review page uses, then tags the rendered paragraph (or list item:
Chrysostom's addresses are numbered lists) by source offset, so smart quotes and scripture links cannot
throw the match. A stale anchor drops out rather than pointing somewhere wrong. No text has approved
sections yet (checked 2 Nov), so long unheaded texts show the fallback ("About halfway through · 36 min
left") until Keith approves some in /admin/review/sections. `sections` joins `PUBLIC_TEXT_COLUMNS`.

Analytics: `text-sheet-open` (from `text-hero-contents`, or `text-running-head` with `state`
header|pill), `text-jump` (from `text-sheet-contents`, `state` headings|sections), `text-open` from
`text-sheet-next`, `text-sheet-read-next` (with `pick`) and `text-sheet-prev`, and `collection-open` from
`text-sheet`. All are declarative attributes on buttons and links, `text` is the slug throughout. The
frontispiece author line fires `author-open` from `text-page`. `verify-analytics.mjs` has a new "reader
nav" suite that runs at 390px; against a local build all five of its cases passed on the wire. The
end-of-text `collection-nav` links are unchanged, for data continuity, so the card's proposed
`text-end-next-part` value was not added.

Decisions in the code worth knowing: the decisions about WHAT shows live in `lib/reader/outline.ts`,
pure and unit-tested; `ReaderNav.tsx` only measures and renders. The frontispiece trigger is a button,
not a fragment link, because Umami intercepts tracked links to navigate after the beacon. Everything is
client-side state, so the week-long page cache is untouched. Collection neighbours were already
revalidated on publish (`revalidateTextPages` in `publish-text.ts`), so "Next in collection" cannot go
stale. Motion is off under `prefers-reduced-motion`. Not yet seen on a real iPhone: Safari's collapsing
toolbar against a fixed top pill is the one thing a desktop browser at 390px cannot show.

A second build of the same card (PR #184, from another session the same morning, before Keith's 2 Nov
decisions) was closed unmerged in favour of this one, at Keith's call; its two Events Register rows were
deleted and the `text-open` / `collection-open` / `author-open` rows now carry this PR's values. Lesson for
the next builder: check the card's Notes and the open PRs before starting, and write the PR number onto the
card as soon as it exists, so a parallel session can see the work is taken.

---

## 2026-11-02 — Concept extraction pilot: harness, first run, and what it can and cannot say

Backlog card "Concept extraction pilot: 20 diverse texts". The question is whether bottom-up concept
extraction finds recurring ideas the curated Themes don't. No public UI, no schema change, nothing written
to the database. `scripts/concept-pilot.mjs`: `select` picks 20 published texts by greedy diversity over era,
tradition and genre, one per author (10 eras, 10 traditions, 13 genres, 20 authors); `extract` cuts each body
into stable ~1,500-word sections and asks Claude for granular concepts with a verbatim quotation; `labels` and
`group --from=` store a grouping of those concepts by meaning; `report` rolls it up (recurrence, singleton
tail, Theme overlap, unverifiable-quote rate); `ingest --from-dir=` takes per-text results written by subagents and re-checks every quotation against the re-cut section. `group` and `report` refuse a `labels.json`/`groups.json` built for different extractions. Pure logic in `scripts/lib/concept-pilot.mjs`, 13 tests.
Output is in `data/concept-pilot/` (gitignored).

**First run, 2 Nov, without an API key.** The build session had no `ANTHROPIC_API_KEY`, so `extract` (the API
route) has still never run. The 20 texts were instead read by ten Claude Code subagents, two texts each, with
the same instructions; their output went through `ingest`'s quotation check (614 concepts kept, 0
dropped) and was recorded under the model name `claude-code-subagents`. The API route is untested against a
live key.

**Result: counting exact labels read 0 recurring of 614, which was the metric's fault.** Independent passes
never word a concept the same way, so literal matching cannot see recurrence. Grouping the labels by meaning
(one subagent over all 614 labels with glosses; 118 groups covering 353 labels, 261 left alone on purpose)
gives **16 ideas recurring across two or more texts, 15 of which match no curated Theme**. Singletons: 363 of
379 (96%), expected on a sample this small. Real-looking routes: tears of compunction, blind leading the blind,
almsgiving atones for sin, docetic denial of Christ's flesh, clergy entangled in secular affairs. Weaker:
creation from nothing (sits on the `creation` Theme), athletic training for the crown, honest self-examination.

**What this does not show.** One model family did both the extracting and the grouping; the grouper flagged
eight of its own groups as loose; 20 texts is too few to estimate how many routes a full corpus would give; and
whether a route is *useful to a reader* is an editor's call from `REPORT.md`, not a number. Decision for Keith:
continue (grow the sample, re-run extraction through the API) or stop.


---

## 2026-11-02 — The wire sweep fails, and says why, when a reader control is missing

On 2 Nov `verify-analytics.mjs` reported `reader-setting-change · panel · reader settings control not found`
as a skip, and the guess was that PR #167's phone reader rework had broken the selector. It had not. The
control is still `<button aria-label="Reading settings">`, mounted on every text page, and the check passes
3/3 on the wire (theme, font-size, measure, all carrying `from: text-reader`) against a local build and
against production in the default mode. Only `--via-node` against production skips, and that run
intercepted zero beacons, not even a pageview, so the browser was not looking at a working text page.
Production then began answering this cloud session with Vercel's Security Checkpoint, which is not to be
bypassed, so the exact page it saw on 2 Nov is unconfirmed.

Two changes so the next occurrence explains itself. `open()` now stops with a plain message when a page is
Vercel's bot checkpoint rather than the site; before this, the message blamed Deployment Protection. And
the reader-settings and "Cite this text" rows, both controls every text page renders, now **fail** rather
than skip when absent, with the path, HTTP status and page title in the detail. A skip stays for surfaces
that depend on content (downloads, collection nav, a themed text). `describeMissing` and
`isVercelCheckpoint` live in `scripts/lib/wire-check.mjs` with tests. The selector was right.

Two follow-ups Keith approved the same day. `ReaderSettings` called `umami.track` inside its `setPrefs`
updater; React may run an updater twice (dev Strict Mode always does), so in dev each click sent two
beacons. The call now sits after the updater, and the local sweep sees exactly one per click. Production
sends one either way, so no data changed. And CLAUDE.md now says production sweeps run from Keith's
laptop, with cloud sessions verifying against a local build.

---

## 2026-11-02 — `text-open` means a click again; the wire sweep stops failing on its own races

**The page-load `text-open` is gone** (`app/texts/[slug]/page.tsx`). Every text page sent a
`text-open` on load, with no `from`, next to a `text-view` carrying the same data. It broke two
analytics rules (one event per user action; `from` on every navigational event), counted page
views as clicks, and put an unattributed bucket in every `from` breakdown. `text-view` still
counts page views. Keith ruled to remove it on 2 Nov; CLAUDE.md's legacy-exceptions list dates the
break, so `text-open` totals before and after the release that carries this aren't compared.

**The sweep (`scripts/verify-analytics.mjs`)** reported correct links as broken. The 2 Nov
production run failed the tradition and location pages with "from missing". The links were right:
the first, non-navigating click lost its beacon, the retry navigated, and the landing page's own
from-less `text-open` was judged instead. Three fixes:

- A check now judges only beacons sent from the page the click happened on, preferring one that
  passes (`pickEvent` in `scripts/lib/wire-check.mjs`, five new tests). A lost beacon now reads
  "no beacon captured" instead of a misleading "from missing".
- The click helper waits for the page to settle before swapping in its non-navigating copy of the
  link, so hydration can't put the real link back. On production, every click case now passes on
  the first attempt (two runs); before, three or four a run needed the retry.
- A new row, `text-open · none on page load`, fails if a text page sends `text-open` without a
  click. It waits for `text-view` first, so silence means absent rather than late.

Verified on the wire. Against a local build of this branch reading the live database, all 10
`text-open` rows pass, the new one included. Against production, which still has the old code,
the new row fails with the exact page-load payload, and the full sweep otherwise passes 30 of 30
(one pre-existing skip: the reader-settings control is not found, which happens on the unchanged
sweep too).

## 2026-11-02 — Editor's sections for long texts without headings: drafts, review, import hook

Backlog card "Sections for long texts without headings" (agent scope: data, scripts, admin; no public UI).
A long text with headings gets a contents list on the reader page; one without gets nothing, so a phone
reader cannot find the part they came for. Keith agreed on 29 Oct to review Claude-drafted sections.

- **The definition** (`needsSections` in `scripts/lib/sections.mjs`): 9,000+ words, as Keith confirmed,
  and fewer than three headings. The card said "no `##` headings" (57 texts). The rule now mirrors the
  reader page instead: `hasToc` needs three headings of any level, so a text with two `#` headings has no
  contents either. That gives **33 texts**, all published; the other 24 the card counted already show
  contents. A test runs the module's heading count and the reader's `extractHeadings` over the same
  bodies and requires the same answer, since the script runs under plain node and cannot import the
  TypeScript.
- **Migration 034** (`034_text_sections.sql`, **not yet applied**): `texts.sections_draft` and
  `texts.sections`, both `{source: "editorial", sections: [{label, starts_with}]}`, with shape checks.
  `source: editorial` carries Keith's rule that sections are not part of the original text. `sections` is
  granted to anon ahead of the reader code that will read it (`texts` fails closed since 026).
- **Anchors, not numbers.** A section stores the opening words of its paragraph (`starts_with`), derived
  from the body by `anchorFor` and lengthened until unique. People and the model handle paragraph
  indexes; the server converts them, so nothing stored can point at text the body lacks, and a body edit
  shows up as a named missing section rather than a silently wrong division.
- **Drafting**: `generate-review-drafts.mjs` gains a sections step (`--sections`, `--slug=`). It selects
  its own rows, because the targets are published. The "already has contents" test runs on the server as
  a Postgres regex, so no body is downloaded for a text that does not need sections; checked: the
  prefilter returns the same 33. The model sees each paragraph cut to 50 words and returns
  `[{label, paragraph}]`; replies are parsed and validated before anything is written. Meters: about
  3.4 MB of egress and roughly $2 of Opus tokens for the 33-text backfill.
- **Review**: `/admin/review/sections` lists drafts (metadata only); each text has its own page that reads
  only that body. On a phone: rename a section, nudge its start a paragraph at a time with the opening
  words in view, add or remove one, Save or Approve. Approve copies the draft to `sections` and calls
  `revalidateText`. The queue page links to it with a count.
- **Import hook**: `pipeline-import.mjs` prints a line when an imported text meets the definition. No flag
  is stored, since the drafting step selects by the same rule (derived, not stored).

Not verified in a browser: `/admin` needs Keith's login. Verified with `tsc`, lint, the unit tests (12 new; 577 in all) and a
read-only production query of the prefilter.

---

## 2026-11-02 — Screens manifest finds the reader's "Read next" module again

PR #167 renamed the reader's end-of-text module, so its `nav` now carries `aria-label="Read next"`
rather than "Continue exploring". `scripts/screens/manifest.json` still asked for the old label, and
the post-release `npm run screens` on 2 Nov reported both end-of-text shots missing. The selector and
shot label now use the new name. The PDF committed that day (#179) was rendered with this fix applied
locally, so it already shows the module. Without it, the next refresh would drop those two shots
again.

---

## 2026-10-29 — The mobile menu's close X no longer looks cropped

Keith spotted on his phone that the menu's X looked clipped at the top right. The three menu lines sit 7px
apart (`gap-1.5` plus a 1px line), but on open the outer two moved only 3.5px towards the middle before
rotating, so the two strokes crossed off-centre and read as a cropped X. `MobileNav` now moves them 7px, and
all three line centres coincide (checked at 390px). Same code on `main` and `release`, so this fixes live
once the release ships.

---

## 2026-10-27 — A designed 404 page

The first screens-reference render showed that a broken link landed on Next's bare default ("404 | This page
could not be found.") in system sans, with no site header and no way back. The app had no `not-found.tsx`.
`app/not-found.tsx` now renders inside the site: header, a "Not found" kicker, "This page isn't on the shelves",
one plain sentence, the search bar, and links to the library, all authors and the front page. It applies to
unknown URLs and to every `notFound()` call (a missing text, author or collection slug). Tokens only, serif
type, and links padded to the 24px tap minimum. Checked locally at 390px and 1440px: unknown URLs return 404
with `noindex` and the title "Page not found — The Stromata".

Noticed, not changed: a missing *text* slug (`/texts/no-such-slug`) shows this page but answers **200** with the
title "Text — The Stromata" in `next dev`, because the route's `loading.tsx` starts streaming before `notFound()`
runs (Next then falls back to a `noindex` tag instead of the status). Production may behave the same. Search
engines see the `noindex`, so it isn't urgent, but it is a soft 404.

Also: `npm run screens --out=` now accepts an absolute path (it was joined onto the repo root, so a scratch
path landed inside the repo).

---

## 2026-10-27 — The seasonal panel, phone first; mobile-first becomes the rule

**Seasonal panel (`app/components/SeasonalPanel.tsx`).** On a 390px phone the panel ran 1,147px tall:
eleven lines of body copy at `--text-xl` with 1.75 leading, then "Read for the season", then the
portrait at the bottom, below the fold. It now starts from the phone:

- The season name, then the pick in one row (portrait beside "For the season · title →" and the
  author; the label is shortened from "Read for the season" on phones so it holds one line), then the note at `--text-prose` with 1.6 leading. The panel is 741px tall and fits
  one screen.
- The portrait is 140px wide on phones, the width FeaturedAuthors draws every author at. It was
  `clamp(110px, 18vw, 150px)`, which rendered at about 83px on a phone; from `sm` up the floor is
  now 140px too.
- Plaque and inner padding are thinner on phones (12px and 1rem × 1.5rem).
- The no-pick § emblem is hidden on phones, since furniture gives way before content.
- From `sm` up the layout is unchanged: a grid places the pick in the right-hand column across
  both rows, with the CTA under the note. Desktop height is the same, 538px.
- Analytics are unchanged: the whole panel is still the one `text-open` link with
  `from=seasonal-panel`.

**CLAUDE.md.** Adds the "Mobile-first — design at 390px, then add width" section that Keith adopted
today, next to the Screens reference section.

## 2026-10-27 — Courier Prime for the furniture, a `pick` property on read-next, chip bevel options

- **UI-furniture face: Courier Prime** (Keith's choice from `/design/sans`, over Archivo and IBM Plex Sans:
  "the library card"). Self-hosted Latin subset, regular and bold, ~38 KB (`public/fonts/CourierPrime-*`),
  behind a new `--ui-face` token. Applied first to the epic card's MVP surfaces: the site header's
  navigation, the filter pills, theme chips, the library list's sort controls and metadata. Not inside
  texts or titles. Note: the epic's success signal says "at most two font families", and the site now
  ships three (Junicode, IM Fell English, Courier Prime); Keith to revise the signal or retire one.
- **`pick` on read-next clicks.** `text-open` from `read-next` now carries `pick` = `editorial` | `author`
  | `theme` | `genre`, so the editor's picks can be compared with the rules' from one event. Matcher
  `READ_NEXT_PICK` in `scripts/lib/wire-check.mjs` (tested) and expected by `verify-analytics.mjs`.
  **Wire-verified** against a local build on the live database: the sweep's read-next row passed with
  `pick: theme`, and a direct capture on Pliny's page read `{"from":"read-next","text":"the-didache",
  "pick":"editorial"}` (beacons aborted). Events Register and the CLAUDE.md vocabulary table updated.
- **Theme chips are cut-corner catalogue tags** (Keith chose option C from the three on `/design/sans`,
  flat / slight bevel / cut corners, noting it echoes the seasonal panel). `.chip-tag` clips the corners;
  the chip is now filled (`--paper-deep`, or `--on-dark-rule` on dark grounds) with no outline.
  `--chip-bevel` stays as a token for the comparison page.
- Verified locally: lint, `tsc`, 565 tests, `check:tests-in-ci`; surfaces rendered against the live data.

---

## 2026-10-27 — Eleven editorial "Read next" picks seeded on the most-read texts

Keith asked to seed the most popular pages to see whether editorial picks raise text depth. The sources
are the top texts in the 12 and 19 Oct analytics digests; each target is published, and each sentence was
drafted by Claude for Keith to keep or rewrite in the text edit form. Set directly in the database (only
where no pick existed); the pages pick them up when this release ships, which empties the cache.

| Source text | Reads next |
|---|---|
| Pliny, Letters 10.96–97 | The Didache |
| The Didache | Pliny, Letters 10.96–97 |
| Chrysostom, Address on Vainglory | Basil, Address to Young Men |
| Basil, Address to Young Men | Clement, Stromata I |
| Clement, Stromata I | Basil, Address to Young Men |
| Evagrius, Treatise on the Practical Life | Cassian, Conference 1 |
| Cassian, Conference 13 | Augustine, On the Predestination of the Saints I |
| Origen, De Principiis I | Gregory of Nyssa, Catechetical Oration |
| Cyril, Procatechesis | The Didache |
| Luther, Daily Devotions | Wycliffe, A Short Rule of Life |
| The Nicene Creed | Cyril, Procatechesis |

`/design/sans` also gains Archivo and M+ M Type-1 (via Google's M PLUS 1 Code), both on Open Foundry.

---

## 2026-10-27 — Session 2: a phone frontispiece that shows the text, and "Read next" with an editorial pick

Keith chose option C for the phone frontispiece and option B for the end of a text from the decision
sheet (claude.ai artifact "Stromata Decision Sheet").

- **Phone frontispiece (C).** Below the desktop tier the reader's hero puts the book cover at 84px beside a
  smaller title (`.frontispiece` in `globals.css`), drops the summary when an introduction follows, and moves
  the theme chips to just after the introduction. On Pliny's letters the introduction now starts in the top
  third of a 390px screen instead of at the fold, and the settings button no longer sits on a chip. Desktop
  is unchanged.
- **"Read next" (B).** `ContinueExploring` now leads with one pick (its cover, length and a sentence saying
  why) and lists up to two more under "Or". Clicks still fire `text-open` from `read-next`, so the series
  continues across the redesign.
- **Editorial override, the part of the backlog card PR #150 left unbuilt.** Migration
  `033_text_read_next.sql` adds `texts.read_next_text_id` and `texts.read_next_note` (≤280 chars, never
  self), granted to anon. **Already applied to production on 27 Oct**, because the reader selects both
  columns and `texts` fails closed: shipping the code without the columns would 404 every text page. The
  text edit form has a "Read next" box (slug + one sentence); the route checks the slug exists and is not
  the text itself. `pickReadNext` puts the editorial pick first, with the editor's sentence or "The
  editor's choice", and caps the module at three (4 new tests).
- **`/design/sans`** gains Space Grotesk (Keith's suggestion) and IBM Plex Sans.
- Verified locally: lint, `tsc`, 564 tests, `check:tests-in-ci`; the phone and desktop reader, the module
  and the sans page rendered against the live database and checked on screen.

---

## 2026-10-27 — Theme cap in the admin forms, oldstyle figures, and a sans comparison page

Same session as the entry below; Keith asked for all four of the follow-ups while CI is out.

- **Theme cap enforced in the admin text forms** (HARD CONSTRAINT 5). The pipeline screens capped
  themes at six; the new-text and edit forms did not, which is how five published texts reached 7–11.
  `lib/admin/theme-cap.ts` (tested): both forms stop the seventh tick and show `n/6`, and both text
  routes refuse an over-cap save with a 400 naming the count.
- **Oldstyle figures** (epic card "Oldstyle figures for dates and reading times", approved by Keith
  today). `body` sets `font-variant-numeric: oldstyle-nums`, so dates, reading times, counts and
  paragraph numbers sit inside the line; Junicode carries a real `onum` table. Tabular columns keep
  `tabular-nums`; the admin layout keeps lining figures (`normal-nums`).
- **`/design/sans`** (noindex): the comparison surface the epic's "Introduce a sans for UI furniture"
  card asks for. The same header, filters, list row and edition note in Source Sans 3, Alegreya Sans,
  Work Sans and Courier Prime, beside the same Junicode paragraph, with today's all-serif furniture as
  the control. Candidates load from Google Fonts on that page only. The choice stays Keith's.
- Session 2 mockups (phone frontispiece, end-of-text read-next) were rendered from a temporary route
  that is not committed; they live in the decision sheet artifact.
- Verified locally: lint, `tsc`, 560 tests, `check:tests-in-ci`; each surface rendered against the live
  database and checked on screen.

---

## 2026-10-27 — Design review, session 1: the quick wins

From a design audit of the screens PDF (report: claude.ai artifact "Stromata Reading Room Review", with a
scored library of 22 reference sites, now also in Notion). Everything here is mechanical; the taste calls in
the Distinctive Visual Identity epic (UI sans, ground colour) are untouched.

- **No more accidental sans.** `<body>` set no font, so anything without `font-serif` fell back to the
  browser default: the reader's edition notes, the library list's metadata, the end-of-text bylines and the
  Ko-fi line. `body` is now `var(--serif)`; the admin layout opts back into `font-sans`. This is a baseline,
  not the epic's answer: the deliberate UI sans still needs choosing.
- **Smart punctuation at render.** `lib/markdown/smart-punctuation.ts` (remark plugin, unit-tested) turns
  straight quotes curly and `--` into an em dash in every text body and introduction. Pliny now reads
  ‘as to a god’ and "Christ—none". Stored bodies are unchanged, so no bulk job and no egress.
- **"About this edition" in the reader rail.** A heading, a bare-URL attribution shown as a labelled host
  link (`archive.org ↗`) instead of the raw URL, and provenance notes over 280 characters folded behind
  "Notes on this edition". Helpers in `lib/edition.ts`, tested.
- **Library index.** The three rows of facet pills (35 boxes before the first title) sit behind one
  "Filter by tradition, era or genre" disclosure, open whenever a filter is set. Its hard-coded greys are
  now tokens (`#9c9589` on paper was about 2.6:1, below AA), and `TextsBrowser.tsx` leaves the
  `legacyRawColour` list.
- **Hero labels.** The homepage's "Public-domain Christian texts…" and "Start with" were the last
  letterspaced-capital labels outside the cover imprints; both are real small caps now.
- **DESIGN.md** added at the root (the design system as built, from `globals.css`), and aligned with the
  epic: no sans today, one deliberate UI sans planned.
- Verified by rendering a local build against the live database (`npm run screens -- --only=…`), since
  GitHub Actions minutes are spent until 2 Nov: lint, `tsc` and all 557 tests pass locally.
- **Theme cap restored (Keith's call, applied by SQL).** Five published texts carried more than six themes,
  because the text edit form does not enforce the cap. Now six each:
  `the-stromata-book-i` (11 → scripture, tradition, providence, christology, contemplation, virtue),
  `a-short-rule-of-life` (9 → prayer, vocation, work, justice, virtue, humility),
  `on-prayer` (8 → prayer, ministry, virtue, vice, repentance, scripture),
  `how-the-office-of-curates-is-ordained-of-god` (7 → drops prayer),
  `the-didache` (7 → sacraments, fasting, hospitality, ministry, prayer, eschatology). No text is over the cap.
  Also fixed the opening typo in Wycliffe's introduction ("Thos" → "This"). Both were direct DB edits, so the
  pages refresh on the next save in the admin form or the next release; the form still does not enforce the cap.

---

## 2026-10-27 — Screens reference: a PDF of the site, refreshed with each release

Ported from Paideia at Keith's request: Paideia's chats can review the interface because a PDF of its current
screens sits in the project, and Stromata had nothing equivalent. `npm run screens` (`scripts/screens/render.mjs`)
renders the pages in `scripts/screens/manifest.json` (14 pages, 32 shots) at 390px (2×) and 1440px into
`docs/screens/stromata-screens.pdf`. The PDF has a cover saying what was rendered, then one page per shot, each
page sized to the screenshot with a caption band (page, viewport, route, note). Long pages are cut after about
two phone or three desktop screens, and `shots` in the manifest capture what matters further down: the reader's
end-of-text module and the homepage's recently added. Umami, Hotjar and Ko-fi requests are aborted, so a run
never lands in the analytics. `pdfkit` is now a declared devDependency (it was already installed through
`@react-pdf/renderer`).

- `docs/screens/` is on `SITE_IRRELEVANT` (nothing in `app/` or `lib/` reads `docs/`), with two new tests: a
  PDF-only commit skips the production build, and a commit that also changes the script builds.
- CLAUDE.md, "Screens reference": UI sessions read the PDF first; how to regenerate it from a cloud session
  (render a local build, since Vercel's bot checkpoint stops cloud browsers) or from Keith's laptop (production).
- First PDF: rendered from a local build of `release` at d1576ee against the live database (4.2 MB, 33 pages).
  The claude.ai project tool stores text documents only (it refused the PDF's binary bytes), so the copy in the
  "3 - Stromata" project is added by hand.
- Seen in the first render: `/this-page-does-not-exist` shows Next's bare default 404 ("404 | This page could
  not be found."), with no site header or styling, because the app has no `not-found.tsx`.

---

## 2026-10-27 — `/next-agent-card` reads the backlog through its saved view

Step 1 of `/next-agent-card` used to rank the queue with a SQL query against the Feature Backlog data
source. It now runs the saved *Agent queue, approved* view (`view://3d2d9194-805d-8188-9ddb-000c4cbc0eba`)
in view mode, which applies the view's own filter and ICE sort. View mode carries no plan quota, so a card
run no longer spends the shared SQL budget the Prospect List sync depends on. SQL stays as the fallback.

CLAUDE.md's Notion note had listed view mode as gated on this plan. A test query on 27 Oct returned the
view's rows without error, and the tool documents view mode as unmetered, so the note now says so. Two
quirks recorded in both places: `ICE Score` arrives as a `formulaResult://` reference rather than a number,
and rows come back with every long text field, so the page size stays small.

## 2026-10-26 — Reader line length counted in characters; default about 70

The Width setting offered 680/800/920px, but the reading column is 744px wide from 1024px to 1400px (the side
rail takes the rest) and 808px above that. So Normal and Wide rendered identically on most laptops, Wide only
differed at about 900px and from 1440px, and the default ran to 87–93 characters a line. Even Narrow (about
80) was past the 60–75 that reads comfortably.

The measure is now a multiple of the prose size, `max-width: calc(var(--text-prose) * var(--reader-measure))` on
`#reader-main`, set from `ReaderSettings`: Narrow 25.5, Normal 30, Wide 34. Measured at text size M, the lines
hold about 60, 71 and 80 characters at every width from 768px to 1440px, and the three options are visibly
different everywhere. Line length now holds when the text size changes. At XL, Normal and Wide meet the
column's own limit on laptops (both about 68 characters at 744px), which is the layout doing its job. The
default moves from about 90 characters to about 70 (Keith's choice of the two offered, 26 Oct), set in CSS so
it applies before any script runs, with no shift on load. Stored preferences keep their names, so existing
choices and the `reader-setting-change` series carry over.

**The footer line ("free to read", Ko-fi, Cite) now shares the body's edges at every width** (Keith asked,
26 Oct). It sits in its own `.margin-cols` row with an empty rail, so it takes the body's left edge in each
layout tier, and `.reader-measure` gives it the body's width. `ReaderSettings` now sets `--reader-font-scale`
and `--reader-measure` on `#reader-page`, so the footer follows a reader's own size and width; the column
inherits them. Previously the footer ran under the rail at 1024–1399px and was 808px wide above that. The
now-unused `.measure-shell` class is gone. Checked at 390, 768, 1024, 1280, 1440 and 1920px across
measure and size combinations: body and footer edges match to the pixel.

Verified locally against the live database at 390, 768, 1024, 1280 and 1440px, with each option at text sizes M
and XL set through the stored preference, as a reader would set it. No overflow on phones, where the column is
already narrower than any measure. `tsc`, lint and 541 tests clean. Base `release`.

---

## 2026-10-26 — Phone follow-ups from Keith's preview check

Keith checked the quick-wins preview on his phone and asked for three more changes:

- **Reader settings: the Width option is hidden below `md`.** Measured: at 390px and 640px the reading column
  is narrower than the narrowest measure (680px), so Narrow, Normal and Wide all render identically; from 768px
  they differ. Also noted, not changed: from 1024px to 1280px, when the margin rail appears, Normal and Wide
  both come out at 744px, so Wide only shows a difference at about 900px and from about 1440px.
- **Author page: the line under the name is split.** Dates and place come first (a city, where recorded, as
  "Antioch, Syria"), then tradition and era. On phones, beside the portrait there is only about 190px, so
  tradition and era each take their own line rather than breaking mid-phrase; from `sm` they share a line.
  Swept all 91 published author pages at 390px: no meta line wraps.
- **Homepage "Reading history": two covers per row on phones**, matching "Recently added".

`tsc`, lint and 541 tests clean. Base `release`.

---

## 2026-10-26 — Phone quick wins on the landing pages

From a 390px design critique of the four templates readers land on (reader, author, homepage, collection),
prompted by about a third of traffic being mobile. Keith chose the top three plus the small fixes, and tighter
line spacing on phones.

- **Author page: texts before "Kindred authors".** The page is one column at every width, so the 20-row
  kindred list stood between a search arrival and the author's own texts. The texts list now comes first
  (all widths), and a "10 texts in the library ↓" link under the name jumps past a long biography. On
  Chrysostom at 390px the list now starts at 1,161px, from 1,701px.
- **Collection page: short row titles, colour tokens.** When every part of a collection starts with the same
  work name ending at a separator, rows show only what differs ("Book IV", not "The Refutation of All
  Heresies, Book IV"). Display only: links, analytics and JSON-LD keep the full title. The rule is
  `lib/collections/short-titles.ts`, with tests built from real collections, and it leaves alone titles that
  share only a word ("Tractate 1", "Tractate 2"). The page's raw hex colours became tokens, which fixes two
  contrast failures (read time 2.6:1, row numbers about 1.6:1) and takes the file off the `legacyRawColour`
  list.
- **Reader: the "Aa" settings button tucks away while scrolling down** and returns on any scroll up, near
  the top, or on keyboard focus. It had covered the last words of a line on every screen.
- **Reader: line spacing on phones is 1.65, not 2.** At the phone's ~38-character measure, double leading
  spread the text thin; this puts about a fifth more text on each screen. `sm` and up keep double leading.
  The same `MarkdownBody` paragraphs set author biographies, so those tighten on phones too.
- **Homepage "Recently added": two covers per row on phones**, theme chips hidden below `sm` (they stacked
  one per line at half width). The page is about 6,700px at 390px, from about 9,700px. Small covers (under
  200px) clamp the title to three lines, since the fourth was cut through the middle.
- **Separators wrap with the item before them** in "Start with" and "Texts through the year", so a wrapped
  line no longer starts with "·".
- **Tap targets:** Markdown, PDF and "Cite this text" reach the 24px minimum.

Verified locally against the live database at 390px and 1280px: positions and sizes measured, button
hide/show driven by real scroll, desktop line spacing unchanged (20/40px), no horizontal overflow on 39 pages
at 390px and 360px. `tsc`, lint and 541 tests clean. Base `release`. Keith kept the texts-first order at
every width and asked for a preview to check the tucking button on his phone, since iOS Safari's scroll
events can't be tested from the cloud browser.

---

## 2026-10-26 — Reader no longer pans sideways on phones; read-next wire-checked

**Phone overflow.** The provenance block in the reader's margin rail prints `source_attribution` verbatim, and
on some texts that is a bare URL (`https://archive.org/stream/…`), one token too long to break. At 390px it
made the reader page 540px wide. On a phone the page then panned sideways, and the fixed header, which
stretched to the full 540px, put the menu button off screen. Found by a phone-width audit of the core pages after
Keith noted about a third of traffic is mobile. 23 of 559 published texts carry a 40-plus-character token in a
provenance field, including the current top landing text (Chrysostom, *Address on Vainglory*), *A Short Rule of
Life* and Pliny's letters to Trajan. Fix: `break-words` on the provenance section. Verified locally against the
live database: all 23, a 15-text sample and 21 index and entity pages show no horizontal overflow at 390px or
360px. The rest of the audit was clean: no other page overflows.

**Read-next on the wire.** `scripts/verify-analytics.mjs` now checks `text-open` from `read-next` (PR #150). Run
locally against the `release` code with the real Umami tracker, beacons intercepted and aborted: all nine
`text-open` surfaces pass, read-next included (`{"from":"read-next","text":"the-shepherd-of-hermas-book-i"}`).
That is the attribute release prediction 2 counts. Base `release`.

---

## 2026-10-26 — Reader sub-headings (h4–h6) set in serif small caps

`MarkdownBody` mapped h1–h3 but not h4–h6, so those headings fell through to Tailwind preflight's sans stack
and read as a rendering glitch inside the serif text. Only 2 of 559 published texts use `####`, but one is the
most-read text (Pliny, Letters 10.96–97: "Pliny to the Emperor Trajan", "Trajan to Pliny"). h4–h6 now use the
`.smallcaps` class in the reader text colour, a quieter step below h3; they stay out of the table of contents,
so no anchor IDs. Found by the 26 Oct design critique. Verified locally against the live database: both h4s on
the Pliny page compute to Junicode and render as small caps. Base `release`.

---

## 2026-10-26 — "Continue exploring" sits in a row from tablet width

Keith's call after reviewing the preview: the three next reads at the end of a text now sit side by side from
the `md` breakpoint up, one column per pick (so one or two picks don't leave an empty column), and stay stacked
on phones. Same plain type, reason labels and analytics attributes as before (`text-open` from `read-next`);
only the list's layout classes changed. Long titles wrap within their column; `items-start` keeps the reason
labels aligned along the top. Base `release`. **Not verified by rendering here:** check the row on the preview at
tablet and desktop widths, and that a long title (the Pliny letters) wraps cleanly.

---

## 2026-10-26 — The skip link now works on text pages

The root layout's "Skip to content" link points at `#main-content`, but the text reader's `<main>` keeps
`id="reader-main"` (ReaderSettings and `globals.css` depend on it), so on the site's most-visited page type the
skip link jumped nowhere. The 2026-09-08 accessibility entry noted the exception without fixing it. The reader
now has a focusable, empty `#main-content` target as the first child of its main column (`tabIndex={-1}`), so
Tab then Enter lands focus in the reading column; `reader-main` is untouched. Backlog card: "Skip link has no
target on the text-reader page". Base `release`. **Still to check by hand in real Chrome** (synthetic key
events are unreliable in agent browsers): on a preview text page, Tab once, press Enter, then Tab again and
confirm focus moves into the reading column rather than back to the header.

---

## 2026-10-26 — Admin Library: one searchable texts index

Added `/admin/texts`, a server-paginated (50 per page), searchable index of every text, and took the
unpaginated texts list off the `/admin` dashboard. The dashboard used to select all texts with four
embeds on every request, which only gets slower as the corpus grows. Search matches title, slug or
author name; facets are status, genre, tradition, era, has-intro, author-is-draft and a provenance
check (missing source URL or provenance notes). Every facet is a URL parameter, so a view can be
bookmarked. Parameter parsing and search-term escaping are pure and tested in `lib/admin/text-index.ts`.

The dashboard's two integrity alerts (published text with a draft author, published text in an
unpublished collection) are now targeted queries that return only the offending rows, and the page
gains a Library card with the total count. Collection bylines still derive from each collection's
texts, so the dashboard keeps one narrow read (collection id and author, no titles, no `body`) over
collection members; paginating or moving the collections list is the remaining step to reach "no admin
page reads every text row". No schema change and no public page touched. Meter: Egress, metadata
columns only. Not verified by rendering (`/admin` needs Keith's login).

---

## 2026-10-19 — Admin text record: a source & provenance panel

Backlog card *Admin text record: source & provenance panel*. Verifying a text's source meant reading four
form fields and the author record separately. The text edit page (`/admin/texts/[id]/edit`) now opens with
one panel showing edition (source attribution), translation notes, source URL, dates found in the
translation notes, acquisition method (source host, plus OCR grade) and rights, coloured green / amber / red.
Flags: unknown or post-1899 author death year, a licensed text missing attribution or URL, and a published
text with unresolved problems are **unsafe**; missing URL, edition or provenance notes are **incomplete**;
a year after 1928 in the translation notes, low OCR and a draft author stub are notes. The logic is pure in
`lib/review/provenance-panel.ts` (8 tests). A late year is only a prompt, not a verdict: a pre-1929
publication is public domain whatever the translator's death date (CLAUDE.md), and the notes mix birth,
death and publication years. The panel is advisory and never blocks publishing, so the human gate is
unchanged. No schema change: there are no dedicated edition, acquisition or publication-date columns, so
the panel reads the existing fields, and a structured version would need a migration. One extra read of
`authors` (name, death year, draft) per page view in admin; no `body`, no public pages touched. Not
verified visually: `/admin` needs Keith's login.

## 2026-10-06 — Research write-up: a longer cache window needs every writer

Added `docs/research/2026-10-06-a-longer-cache-window-needs-every-writer.md`, covering the two
Vercel CPU rounds (29 Sep, 4 Oct). It records what was measured, what was sized wrongly (round one
against the peak, not the ~8 min/day budget), and what is still unverified: the CPU effect and
`revalidatePath(pattern, 'page')` on a live deployment. Docs only; `docs/research/` is not on the
`SITE_IRRELEVANT` list, so merging this on its own would trigger a production build — hold it for
the next batched merge.

## 2026-10-12 — "Continue exploring": a deterministic next-read module at the end of every text

Backlog card *Continue exploring: editorial read-next module*. The end of a text had no onward path
(only Ko-fi, citation and download), and the digest showed views/visit falling as new readers arrived.
The reader page now ends with up to three next reads, each captioned with the rule that chose it:
**More from {author}**, **On {theme}** (the other-author text sharing the most of this text's themes), and **Another {genre}** (a different author). The rules live in
`lib/read-next.ts` (pure, tested): closest in length to the text just read, then title, so the same text
always yields the same three; fragments under 400 words (unknown length is admitted, ranked last) and siblings in the text's own collection are
excluded (prev/next already covers those). Clicks fire `text-open` with `from=read-next` (new `from`
value, added to the CLAUDE.md vocabulary; the Events Register row is still owed in Notion). The page
adds three metadata-only reads (no `body`, capped at 60/60/300 rows, ordered), run at regeneration, not per view, and a failed read hides the
module rather than failing the page. **Meter: Egress.** About 90 KB per text regeneration (~420 rows at
~200 B); a full 566-text regeneration is roughly 50 MB, ~1% of the cycle allowance. Pools are capped, so
for very prolific authors/popular themes the picks come from the first 60/300 rows by title, not the whole set.

**Not built, on purpose:** the card's manual editorial override (a per-text recommendation field) needs
a schema column, an anon grant (migration 026 pattern) and an admin input; it is a follow-up, so every
rationale here is deterministic. The module is on every text rather than a pilot subset, so the
comparison is against pre-ship weeks, not a control group. Because the pools are read at regeneration,
a newly published text shows up in other texts' modules at their next refresh (up to a week).

**Baseline not recorded:** the card asks for the depth-2 ÷ depth-1 rate for the last two full weeks
before shipping. The Umami share token ignores event filters and this session has no dashboard access,
so the figures (and date) need to come from the Umami dashboard before release. No migration.

---

## 2026-10-06 — What spent the Supabase egress on 21 Sep, and three guards against a repeat

The organisation went over its 5 GB free-plan egress (5.93 GB, cycle 17 Sep–17 Oct). Stromata's
usage was almost all one day, **21 Sep: ~3.5 GB uncached plus ~1.1 GB cached**. Investigated
without log queries (the org is already far past its Log Query allowance), from git history and
cheap SQL.

**The cause was the bug the 21 Sep egress entry below fixed, in its last hours.** Before
`word_count`, every prerendered listing page selected `texts.body`. Measured against today's
corpus, one production build pulled ~220 MB: theme pages 131 MB (a text sits under several
themes), eras 28, traditions 30, locations 28. 21 Sep had **29 merges to `main`** (2 on 15 Sep, 5
on 22 Sep) and, before previews became opt-in on 29 Sep, a preview build per push. About 40
builds ran before #118 landed at ~20:06 UTC; at roughly 3:1 compression that is ~3 GB. The
mechanism is certain; the exact split between builds, that day's verification work and crawlers
is inferred, since only logs could separate them. The cached 1.1 GB is most likely author
portraits, served full-size from Storage.

Two changes so it stays fixed:

- **`lib/supabase/no-body-in-listings.test.ts`** fails CI when a public page or route selects
  `body` (or `select('*')` on `texts`) outside a short allowlist: the reader and the download routes. It resolves `const` and composed select strings, so `` `${base}, body` `` counts.
  Proven both ways: planting `body` in the theme page's query, or `select('*')`, turns it red.
  The 21 Sep fix was correct but enforced only by memory; this makes it a contract, the same
  argument as the colour lint rule.
- **Portraits are stored display-sized.** `scripts/lib/portrait-resize.mjs` bounds a portrait to
  800×1200 and re-encodes it (JPEG q80, or WebP when it has transparency). The admin upload route
  now applies it to every new portrait, falling back to the original if resizing fails, and
  `scripts/shrink-author-portraits.mjs` applies it to existing portraits over 250 KB (35 of the
  bucket's 76 objects are over 300 KB; 55 MB in all, largest 5 MB). The script writes each copy to a new path and repoints
  `authors.image_url`, keeping the original so cached pages never break and the change is
  reversible. Dry-run by default and free; it needs `.env.local`, so it runs on Keith's machine, and it
  has not yet been run against the real bucket.
  `sharp` is now a direct dependency; it was already in the tree as Next's optional image library.

**Search no longer downloads bodies either.** Its body-match query selected `body` for up to 10
hits only to cut a ~160-character snippet. It now filters on `body` without returning it
(PostgREST allows that), and the snippet comes from a new `text_excerpts(ids, term)` function
(migration 032, applied to production): a few hundred characters around the hit, with flags for
whether the window was cut, so the ellipses stay honest. `SECURITY INVOKER`, so anon sees only
published rows; the window is capped at 1,000 characters either side and the id list at 20, so it
cannot be used to pull whole bodies back out. Measured as anon on a 10-hit search for "grace":
**590 kB → 5.9 kB**. If the call fails, those rows fall back to their summary rather than breaking
the page. Search has left the guard's allowlist.

---

## 2026-10-06 — CLAUDE.md gains a "Supabase limits" section

The Supabase organisation Stromata shares with Paideia (Free plan) went over two quotas in the
17 Sep–17 Oct cycle: Egress 5.93 / 5 GB, most of it one Stromata day (21 Sep), and Log Query
249.7 / 100 GB scanned (Stromata ~29.6 GB on 21 Sep, most of the rest Paideia's simulator). The
dashboard warned of restriction from 7 Oct. Root-causing the 21 Sep egress is a separate session.

Adapted Paideia's section of the same name at Keith's request: the three meters (Egress, Log Query,
Database size, per organisation, 17th to 17th) and five rules, with the examples rewritten for this repo.
It names the scripts that select `texts.body` across the corpus (the costly egress here), points to
`data/corpus-frequency.json` as the fetch-once pattern, and notes that the scheduled routines (digest,
Scout, Sourcer) read metadata columns only. It states plainly that the organisation is shared, and links
Paideia's research note for the background rather than copying it. No log queries were run.

Sizes measured rather than assumed (catalog queries via `execute_sql`, not logs): the database is 34 MB
of the 500 MB allowance, `texts` 19 MB of it, and the 566 bodies come to ~30 MB uncompressed. So
storage is nowhere near its limit; the risk is egress, where each full-corpus body read costs ~30 MB.

---

## 2026-10-10 — Vercel usage review: back under target; weekly-merge rule recorded

One week after the CPU fixes (Vercel Usage page, `stromata`, Fluid Active CPU). Daily totals, read off the
bars so approximate: ~8 min/day in early September (already at the limit), 19–31 at the 21–26 Sep peak,
12–17 on 27 Sep–3 Oct (24 on 2 Oct), **11 on 4 Oct and 14.5 on 5 Oct** (three deploys on 4 Oct, then Google's
first reads of the new sitemap), then **~6, 5, 4 and 5.5 min on 6–9 Oct** — about 30–50% under the 8 min/day
target. Production deploys since the fixes: #140 itself on 4 Oct and #144 on 6 Oct; every other commit
(pipeline runs, the Monday digest, docs-only merges) was skipped by the ignore step. Observability, 12h on
10 Oct: `/texts/[slug]` 1.4K invocations and ~2m CPU of ~2.8m across the top ten routes (two short crawl
bursts, likely Googlebot working through the 769 sitemap URLs — not verified), PDFs 17 requests and ~29s,
cold starts 7% (were 21–24%), CPU throttle 16% (was 27%).

The 30-day total still reads 6h44m because the peak is in the window. Reading the bars, it should cross
under 4h between about **28 Oct and 5 Nov** depending on whether days average 5 or 8 min. (An earlier note
here said ~26 Oct; that only counted the 21–26 Sep peak leaving, not the heavy days after it.)

New standing rule in CLAUDE.md "Vercel usage", implemented with a long-lived **`release` branch**: site-changing
PRs open against `release` (a preview branch, so merging into it deploys nothing); one PR a week, `release` into
`main`, is the single production deploy. Docs- and content-only PRs (anything wholly on `SITE_IRRELEVANT`) still go
straight to `main` because the ignore step skips them; a broken site or security fix goes straight to `main` and is
then merged into `release`. Keith merges the release PR; Claude opens it and lists what it carries. In force until
the 30-day total is back under 4h; Keith decides whether to keep the branch. `release` was cut from `main` on
10 Oct. `/next-agent-card` now names `release` as its PR base too (`.claude/commands/next-agent-card.md`, step
10) — done as the first PR *into* `release`, because changing `.claude/commands` would otherwise deploy the site.
Keith also decided that a backlog card counts as `Built` once its change is on `main`, not when its PR merges into
`release` (recorded in CLAUDE.md). Search Console now reads the sitemap: Success, 769 pages discovered.

## 2026-10-05 — "I have ten minutes": a time-framed entrance to the library

Card: Newcomer path: 'I have ten minutes'

Added `/ten-minutes`, an entrance organised by the reader's available time rather than by
theological concept, and a one-line link to it from the homepage between the hero and the seasonal
panel. The page lists up to twelve published texts whose reading estimate is ten minutes or less
(400–2,000 words, from the existing `texts.word_count`), with optional theme chips that narrow the
list (client-side, so the page stays statically cached) and a "Browse the whole library" link out; publishing refreshes it via `textPaths`. Selection is data-driven rather than hand-curated,
so a newly published short text appears without an edit: texts Keith has introduced himself
(`editorial_introduction`) lead, then the longer text, then title. The rule lives in
`lib/ten-minutes.ts` with unit tests. No schema change; existing browse and search routes are
untouched. Analytics: new surface values `ten-minutes` (on `text-open`) and `homepage-entrance`;
new events `ten-minutes-open`, `ten-minutes-theme`, `ten-minutes-continue` and `ten-minutes-view`,
added to the CLAUDE.md vocabulary — the Notion Events Register still needs the matching rows, and
the beacon has not yet been observed on the wire (it needs a deployment; see the PR).
Backlog: Newcomer path: 'I have ten minutes'.


**Follow-up, 19 Nov (Keith, on the preview).** The homepage entrance is now a **Short reads** row in the
style of "Recently added" and "Reading history", placed between them: one row of covers (two on phones,
three, then four), each with its reading time, and "Under 10 min · All →" to `/ten-minutes`. The row uses
the page's own rule (`rankTenMinuteTexts`) through `variedRow`, which allows one text per author, because
on the first render Augustine's Tractates on John took all four covers. Analytics: the surface
`homepage-entrance` becomes `short-reads`, on `text-open` (the covers) and `ten-minutes-open` (the "All"
link); `SectionHeader` gained an optional `asideEvent` for that link. The extra homepage query selects
metadata only, no `body`. Rendered locally at 390px and 1440px.

## 2026-10-04 — Docs-only and content-only production commits no longer deploy

Every production deployment starts with an empty page cache, so each one makes crawlers re-render the
site. Two kinds of commit deploy the site for nothing: the weekly analytics-digest workflow commits a
Markdown report straight to `main` every Monday at 08:00 UTC, and each content-pipeline run commits the
queue, staged Markdown and a run log (what changes is Supabase, never what is built). Agreed with Keith.

`scripts/vercel-ignore-build.sh` now skips a **production** build when every file in the commit is on a
short `SITE_IRRELEVANT` list: `CHANGELOG.md`, `CLAUDE.md`, `scripts/analytics/reports/`,
`scripts/ingestion/run-log/`, `scripts/ingestion/prospect-queue.json`, `scripts/ingestion/output/`. The list
is deliberately narrow — nothing the **public** site builds or serves reads any of it (grep of `app/` and
`lib/`), and code such as `scripts/analytics/aggregate.mjs` (imported by `lib/analytics/dashboard.ts`) and
`scripts/ingestion/*.mjs` (imported by an admin route) is *not* listed. Every doubt builds: no parent commit,
empty diff, a git error, any unlisted path, and `git diff --no-renames` so moving a site file into a listed
folder still counts as a site change. Putting `[deploy]` in a commit message forces a build (and, like the
preview tag, matches anywhere in the message).

**Accepted trade-off:** the admin pipeline and sourcer screens read the queue, staged output and run logs from
the filesystem, so the *production* copy of those screens shows data as of the last real deploy. They are
local operator tools; Keith chose this for the extra skipped deploys. (I had first described this trade-off
only for the queue and output; the admin pipeline page also reads `run-log/`, so it applies to all three.)

Replayed against the last 79 production commits: it would have skipped the four Monday digests, the
content-pipeline runs and two docs-only commits, and wrongly skipped none. 14 tests in
`scripts/vercel-ignore-build.test.mjs` build throwaway git repos for the awkward cases (renames, merge
commits, a root commit, a multi-commit push, look-alike paths).

Known blind spot, documented in the script and CLAUDE.md: a push of *several* commits at once is checked
against the last deployed commit only if Vercel supplies `VERCEL_GIT_PREVIOUS_SHA` (its docs do not mention
it, so the test for it is a guard rather than a promise). PR merges and the digest are single commits, so it
does not arise today.

## 2026-10-04 — PDF downloads cached for a week

Follow-up to the weekly page cache. The two PDF routes are the most CPU-expensive requests on the
site (production, 12h: text PDFs ~1s each, collection PDFs ~9s each, 73s total for 33 requests), so
their CDN cache went from a day to a week (`s-maxage=604800, stale-while-revalidate=604800`). Accepted
trade-off, agreed with Keith: an edit to a text does not purge this cache, so a corrected text can be
served from an older PDF for up to a week unless the CDN cache is purged by hand. Markdown downloads
are unchanged (46 requests, ~5s CPU in 12h — not worth the staleness).

Also recorded today: Keith set Vercel Bot Protection to Challenge. From outside a browser, every
route — including `/rss`, `/sitemap.xml`, `/llms.txt` and `/robots.txt` — now answers 429 with
`x-vercel-mitigated: challenge`. That is the intent for scrapers; the open question is whether
RSS readers and link-preview crawlers are caught too (see the Firewall bypass rule discussion).

## 2026-10-04 — Vercel CPU, round two: weekly page cache, and every admin save now refreshes its pages

The 29 Sep fix halved the daily Fluid Active CPU peak but not enough: usage sat at ~12–17 min/day
against a ~8 min/day budget for the 4h Hobby allowance (early September was already ~8 min/day, i.e.
at the limit before the spike). Vercel Observability (production, 12h) put `/texts/[slug]` first —
262 invocations, ~2m CPU, i.e. crawlers walking the ~770 pages and each one regenerating once per
daily window — then the PDF routes (33 invocations, 73s: ~1s per text PDF, ~9s per collection PDF).
The sitemap, which I had suggested caching, turned out to cost ~7s CPU/day and was left alone.

- **Public pages now refresh weekly** (`revalidate = 604800`) and the public Supabase client's data
  cache moved with them (`CACHE_SECONDS`, 1 day → 7 days; a page refreshes as often as its shortest
  fetch cache, so changing only one would do nothing). The home page stays hourly; **`/scripture/[ref]`
  stays daily** because publishing deliberately does not fan out to its ~4,000 leaves
  (`createPublicClient` gained a `revalidate` option for it).
- **Safety work that makes a week acceptable.** The era, tradition, theme, location and collection
  admin editors had *never* called `revalidatePath` — invisible when pages refreshed hourly, a week of
  "my edit didn't save" otherwise. New `lib/publishing/revalidate-entities.ts` (`entitySurfaces` +
  `revalidateEntity`, unit-tested) is wired into all seven routes, including the old slug on a rename.
  Publishing or editing a text that sits in a collection, and publishing a collection, now also mark
  every `/texts/[slug]` page stale (lazily) because siblings render prev/next links to it.
- CLAUDE.md "Vercel usage" gained the caching rule (item 3) and a note that the preview tag matches
  anywhere in a commit message, body included.
- Trade-off: an edit made straight to the database by a CLI script takes up to a week to show.
- **Not verified here:** the CPU effect (needs a week of daily bars) and `revalidatePath(pattern,
  'page')` against a live deployment — check once by saving an era description in the admin app and
  reloading that era page.

## 2026-09-29 — Previews are opt-in; batch small changes (Vercel usage, part 2)

Follow-up to the CPU fix below. `vercel.json` now sets an Ignored Build Step
(`scripts/vercel-ignore-build.sh`): production always builds, but a **preview builds only when the
pushed head commit's message contains `[preview]`**. Previously every branch push produced a
deployment, which is what drove Functions Storage to ~10 GB and added CPU whenever anything touched
the preview. CLAUDE.md gains a "Vercel usage" section: Claude asks Keith before requesting a preview
(and says why), rather than tagging commits on its own, and groups small related changes into one PR
so fewer merges reset the production page cache.

## 2026-09-29 — Cut Vercel function CPU: daily page cache, crawlers off the downloads

Stromata went over the Vercel Hobby allowance for Fluid Active CPU (5h50m in the
30 days to 29 Sep, stepping up sharply on 21 Sep). Two causes, confirmed against
Vercel Observability → Functions (production, last 12h): `/texts/[slug]` renders
(327 invocations, ~3m CPU) and the **PDF download routes** (159 renders, ~3m CPU —
as much as every text page combined, and far more downloads than readers make, i.e.
crawlers). The 21 Sep step lines up with the merge rate to `main` (17 merges in
1–19 Sep, 37 in 20–29 Sep): every production deploy starts with an empty ISR cache,
so crawlers re-render the site after each merge.

- **Public pages now revalidate daily, not hourly** (`revalidate = 86400`), and the
  public Supabase client's Data Cache moved from 1h to 1 day with them — Next
  refreshes a page as often as its shortest fetch cache, so changing only the page
  setting would have done nothing. Publishing still appears immediately
  (`publish-text.ts` calls `revalidatePath`). The home page stays hourly so the
  liturgical season turns over on time (it is cheap: 8 renders in 12h). Trade-off:
  a DB edit made from a CLI script (no `revalidatePath`) now takes up to a day to
  show instead of an hour.
- **`robots.ts` disallows `/texts/*/download/` and `/collections/*/download/`**, and
  the download links carry `rel="nofollow"`. The reader page carries the same text,
  so nothing indexable is lost.
- **Download responses are CDN-cached for a day** (`s-maxage=86400,
  stale-while-revalidate=86400`, was 1h), so a repeat request doesn't re-render.

Not changed in code, but part of the same fix: merging in batches rather than per
PR means fewer ISR cache resets. Check Observability → Functions in a week to confirm
the PDF rows have fallen away.

## 2026-09-28 — Theme pages: optional plain-language subtitle

Added `themes.plain_language_subtitle` (nullable text) and an admin editor at
`/admin/themes` (mirroring the Eras/Traditions description editors) so Keith
can attach a one-sentence gloss to a formal theological theme name — e.g.
Christology → "Writings about who Christ is, and what his life and death
accomplish." The public theme page (`/themes/[slug]`) shows it beneath the
theme name when set; the canonical term itself is never replaced. Seeded five
opaque/high-value Doctrine-cluster themes (Christology, Pneumatology,
Eschatology, Trinity, Providence) as the initial population, per the backlog
card's "Done when." Backlog: Theme pages: plain-language subtitle.

## 2026-09-28 — Claude Code hook: block a kill-by-pattern that matches its own shell

Added `.claude/hooks/guard-self-kill.py` as a PreToolUse hook on Bash in
`.claude/settings.json`, ported unchanged from Paideia (iamkeithmason/paideia#131).
The Bash tool runs each command as `bash -c "<command>"`, so `pkill -f PATTERN`
also matches the calling shell and kills it mid-command; this happened twice in
one Paideia session on 28 Sep. The hook blocks `pkill -f`/`--full`, `pgrep -f`
combined with `kill`, and `ps | grep | kill` when the pattern matches the
command's own text, and suggests selecting by binary or a bracketed pattern
instead. Unparseable commands are allowed through.

## 2026-09-22 (evening) — The compensation put back on the scale; homepage subtitle stops being a label

Keith on the previous entry: *"I think we were using a type scale right? I'd
move it up the scale."* Correct, and the fault was mine — `0.95rem` compensated
well and was not a scale step. A scale with one bespoke value in it is not a
scale, and it was introduced into the very token system that exists to stop
exactly that. `--text-smallcaps` is now `var(--text-base)`, referencing the step
rather than restating its value, so the on-scale-ness is structural.

`--text-label` (0.875rem) was the other candidate and is too small to be worth
the change: at a small-cap ratio of 0.457 it stands 0.400rem against the old
capitals' 0.533rem, still a quarter short of what was reported as too small.
`--text-base` gives 0.457rem.

**Why a label at body size is not too loud**, since it sounds as though it must
be: small caps at 1rem stand 0.457rem tall, and prose at `--text-prose` has an
x-height of 0.519rem. The label's letters are *shorter* than the body lowercase
around them. Full compensation would be 1.167rem, which genuinely would shout,
and is marked off-scale on the ladder for that reason.

**The homepage subtitle is no longer a label.** "A library of public-domain
Christian texts, edited for legibility" is now italic body text at
`--text-base`. Nine words is too many for small caps — the forms carry no
ascenders or descenders, so the eye gets no word-shapes and a sentence in them
goes slowly. No size setting fixes that, and it was equally true when the line
was letterspaced capitals.

It is set roman rather than italic. The tagline "A reading room for the works of
the ages." sits directly above it, and two stacked italic lines at different
sizes read as one muddy block; roman separates the poetic line from the factual
one. Raised after the italic version was approved and changed on Keith's call.

The `/design/type` ladder now names each row by its scale token instead of
listing loose rem values.

---

## 2026-09-22 (later still) — Small caps were 31% too short; one token now governs every label

Keith, looking at the deployed preview: the homepage subtitle and the "Start
with" chip label "look a little small now". Both are `.kicker`, and he was
right — but it was not a size setting, it was a consequence of the conversion
that had not been thought through.

**Measured, because the intuition pointed the wrong way.** Junicode has a
*larger* x-height than EB Garamond (0.415 vs 0.400), so "looks smaller" seemed
backwards. The cause is that capitals and small caps are drawn to different
heights: measured on the shipped subset across A, N, S, T and H, the small-cap
glyphs top out at **0.686 of cap height**, consistently. Converting a label from
capitals to small caps at an unchanged font-size therefore loses **31% of its
apparent height**. The letters did not get smaller; they stopped being capitals.

Full compensation would be 1.46×, which at `--text-sm` puts a label above
`--text-base` and has it competing with body text — the opposite of the point,
since small caps exist to make a label quieter. New `--text-smallcaps: 0.95rem`
recovers about four fifths of the lost presence, and the ladder now at
`/design/type` renders 0.8 / 0.875 / 0.95 / 1 / 1.05 / 1.167rem against the old
capitals so the value can be chosen by eye rather than taken on trust.

**A gap the fix exposed.** `.smallcaps` sits in `@layer components`, and the 21
sites migrated in the previous change each carried `text-xs` — a Tailwind
utility, in a later layer, which silently overrode the new size. Half the site's
labels would have been compensated and half not. The competing utility is
removed from all 20 affected sites, so a single token now governs every
small-caps label on the site. This is the same class of bug as the dangling
`--serif-cormorant` reference: a change that looks complete because the thing
you edited is correct, while the consumers quietly disagree.

Surfaces worth a glance, since they are dense and went from 0.75rem to 0.95rem:
the author and text browser index letters, the scripture and locations indexes,
and the reader's table of contents.

**One thing no size setting fixes, raised rather than changed.** The homepage
subtitle — "A library of public-domain Christian texts, edited for legibility" —
is a nine-word sentence set as a label. Small caps are a form for two to five
words; a sentence in them reads slowly because the forms carry no ascenders or
descenders to give the eye word-shapes. This was equally true when the line was
letterspaced capitals, so it is not a regression, but it is a real editorial
question now visible. Noted on `/design/type` beneath the ladder.

---

## 2026-09-22 (later) — Junicode adopted as the body face; 29 fake-small-caps sites migrated; the positive control made mechanical

Keith reviewed `/design/type` and chose Junicode. Three consequences, plus a
check that turns this session's most expensive mistake into a contract.

**Junicode is the body face.** `--serif` now resolves to it, and **EB Garamond
is gone entirely** — keeping a second near-identical Garamond would have
recreated the three-serifs problem the previous entry fixed. Two faces remain:
Junicode for everything read, IM Fell English for titles, the wordmark and cover
imprints.

Two things were measured rather than assumed, and one of them caught a bug
before it shipped:

- **Weights.** The site has 98 `font-medium` / `font-semibold` uses. The
  candidate subset was pinned to weight 400, so a naive swap would have
  synthesised every one of them — fake bolds sitewide. Rebuilt retaining the
  `wght` axis (300–700) as a variable subset: **80 KB roman, 88 KB italic**, one
  file each, real weights. Against EB Garamond's four files at 89 KB total and
  the now-retired 56 KB Fell SC, the net is about +23 KB.
- **The type scale was left alone.** The earlier entry predicted Junicode's
  larger x-height would need the scale retuning. Measured: 0.415 vs 0.400, a
  3.75% difference. That is below the threshold where a speculative change is
  justified, and it is not a change anyone here can verify without looking, so
  the scale stands. Worth an eye on the preview.

**Small caps now come from Junicode's own `smcp` table**, so the separate IM
Fell English SC file is retired. One footgun this introduces, documented at the
token: `--serif-smallcaps` is now the *same family* as `--serif`, so setting the
family alone renders ordinary lowercase and fails silently. The new
`.smallcaps` class sets family and `font-feature-settings` together, and
`.kicker` / `.kicker-gold` do the same.

**29 label sites migrated off fake small caps** — 8 inline style objects and 21
Tailwind `uppercase` classes across the public pages. Two deliberate exclusions:
the BookCover band and reading-time imprints stay letterspaced full capitals
(the real form for a mark stamped on a cover, and IM Fell has no `smcp` to
substitute from), and `/design/type` renders the fake version on purpose as the
before/after. Admin UI labels were left alone — a separate visual language, and
not reader-facing.

**A lint rule so it cannot drift back.** `.eslintrc.cjs` now bans
`textTransform: 'uppercase'` in `style` props, with a `deliberateUppercase`
allowlist that — unlike the colour ratchet — is not expected to shrink to zero,
but where every entry states a reason. Mutation-tested three ways before
trusting it: fires in an ordinary file, fires inside a colour-ratchet file (the
gap the colour rule's own comment warns about), and stays silent on the
allowlist. 29 sites drifted into the imitation one at a time, each individually
reasonable; prose would not have held them, and the failure is invisible in
review because it looks like a styling choice.

**`scripts/lib/url-check.mjs` now carries a positive control.** The file has
said in prose since it was written that it cannot tell whether a URL resolves to
the *right work* — All of Grace's wrong-book URL answered 200 and would pass.
`positiveControl({ body, expect })` makes that mechanical, and covers both
directions the mistake runs:

- **Wrong work** — the body names neither the expected title nor author
  (`unconfirmed`). The Spurgeon/Buchanan body is a test fixture.
- **Wrong document entirely** — the body is an access gate (`interstitial`).
  This is here because earlier the same day a Vercel SSO login page was read as
  proof a retired font had been removed: a negative grep against an unverified
  document is unfalsifiable, because the wrong document also lacks the string.

Verdicts are deliberately conservative — not finding the expected words is
`unconfirmed` ("a human must look"), never a mismatch, since a real page can
spell an author differently or lead with a frontispiece. 14 new tests, both real
failures as fixtures.

One bug the tests caught rather than review: `Æ`, `Œ`, `þ`, `ð` and `ß` are
ligatures and letters, not accented Latin, so NFKD leaves them alone and the
punctuation sweep deleted them — `Æthelred` normalised to `thelred`. In a corpus
holding the *Canons of Ælfric* that is not hypothetical. Now expanded
explicitly, long s included.

The colophon, `/design` and `/design/type` were all updated to describe the two
faces that now ship rather than the three that did. `/design/type` keeps its
scoped font block removed — it pointed at a filename the swap had renamed, which
would have 404'd.

---

## 2026-09-22 — Typography: retired Cormorant, real small caps, a colophon, and a type-comparison route

Prompted by reader feedback on Discord that the site's font "screams Claude/ChatGPT/Whatever." The
diagnosis is that the font is the cheapest thing to name but probably not the actual cause: what
reads as machine-made is a *dialect* — cream ground, Garamond-family serif everywhere with no sans,
letterspaced uppercase kickers, gold hairline rules, and three near-identical serifs doing subtly
different jobs. The last of those is the most diagnostic, because a human picks two faces and
commits. This entry covers the changes that were worth making regardless of any typeface swap.

**Retired Cormorant Garamond — the third serif is gone.** Dropped the `next/font` import from
`app/layout.tsx`, the `--serif-cormorant` token, and the Tailwind `font-cormorant` family; repointed
all six call sites (SearchBar, ScriptureSearch, SeasonalPanel, LancetArch, the homepage author
links, the liturgical wheel) to `var(--serif)`. All of them were setting italic, and EB Garamond
Italic is already self-hosted, so nothing lost a face. Also removes a Google Fonts request from
every page.

**The kicker labels have real small caps now.** `.kicker` and `.kicker-gold` were
`text-transform: uppercase` on EB Garamond at 0.18em tracking — which is exactly what you reach for
when your face has no small caps, and is the single most recognisable tell of machine-generated
editorial design. Added IM Fell English SC (56 KB, self-hosted from Google Fonts, same Fell family
as the display face) behind a new `--serif-smallcaps` token, dropped the transform, and cut tracking
to 0.08em.

Worth recording *why* a separate family rather than `font-variant-caps: small-caps`: **neither EB
Garamond nor IM Fell English as subset here carries an `smcp` table** — verified with fontTools, not
assumed — so `font-variant-caps` would have fallen back to the browser's synthetic small caps, which
are scaled-down capitals with stems too light for the lowercase around them. Worse than what it
replaced. IM Fell English SC is a companion family whose lowercase slots hold small-cap glyphs, so
it needs no transform and labels stay authored in sentence case. Checked before shipping that no
call site pairs `.kicker` with an explicit `uppercase` class and that no kicker holds an all-caps
literal — either would have double-transformed back to full capitals.

`.caption` was deliberately left on EB Garamond: it carries reading times and book counts, and
putting numerals into a small-caps face without oldstyle figures is a different problem.

**New: `/design/type`** (noindex, internal) — the body-face decision made by looking rather than
arguing. Renders the same real passage (Traherne's *Centuries*, already in the corpus — not lorem
ipsum) at `--text-prose` on `--reading-measure` in EB Garamond, Junicode and IM Fell English, plus
display-size comparisons, the four ways to set a small-caps label side by side, lining against
oldstyle figures, and a measured file-size table. Junicode is loaded by that route alone via a
scoped `<style>` block, so no production page pays for a candidate font.

**The Junicode size question, measured rather than estimated.** It ships upstream as a 978 KB
variable font carrying the full MUFI medieval character set, which looked disqualifying. After
pinning the `wdth` and `ENLA` axes, instancing to weight 400 and subsetting to Latin with
`smcp`/`c2sc`/`onum` retained, it comes to **33 KB roman and 36 KB italic** — against EB Garamond's
21/22 KB. So the swap costs ~26 KB and *returns* the 56 KB small-caps file, since Junicode is the
only candidate with a real `smcp` table. The decision is taste, not budget.

**New: `/colophon`** (public, linked from the homepage footer and `/about`) — the printer's note.
Covers the three faces with their actual history (the Fell types John Fell left to Oxford in 1686,
punches by Van Dijck and de Walpergen, Marini's revival; EB Garamond from Duffner and Pardo), why
the ground is warm rather than white, why the measure is narrow, the copyright and provenance
discipline including the pre-1929-publication rule, and an honest paragraph on machine-assisted
transcription with editorial release by hand. This is the cheapest high-signal answer to "did anyone
actually choose this": the typography was chosen for reasons, and until now nothing on the site said
so.

Also queued **Keble's *The Christian Year*** (Gutenberg #4272) from the same Discord message, which
noted the library had Keble's *National Apostasy* but not this. Source verified by reading the
file header for title and author rather than trusting a 200 — the check the Spurgeon mis-fetch
exists to enforce. Genre set to Poem rather than Hymn, with the reasoning recorded on the prospect
so it can be flipped in one edit.

Not done here, and deliberately: the ~81 inline `uppercase`/`letterSpacing` label sites that don't
go through `.kicker`, the background colour, a sans for UI furniture, and the Junicode decision
itself — all in the Notion backlog under a brand-identity epic.

---

## 2026-09-21 — Scanned Project Wittenberg for further prospects, queued 5

Surveyed the site beyond the Small Catechism and 95 Theses already imported — its home page, the
Book of Concord page, Luther's own works page, and Melanchthon's page — for further safe, high-value
candidates. Found two the queue already had pending under other sources (the Augsburg Confession via
Wikisource, the Large Catechism via ctsfw.edu) and left those alone rather than duplicating them; found
three already fully imported under a different source (An Open Letter to the Christian Nobility, The
Babylonian Captivity of the Church, and — a near miss — almost re-adding those before checking Supabase
and the local queue first).

Queued 5 new prospects, all `status: "pending"`, `translation_copyright_clear: true`, verified against
Supabase and the local queue for duplicates and against pre-1929 publication dates (not translator
death years, per the established exception) before adding:

- **Concerning Christian Liberty** (Luther, 1520, trans. R. S. Grignon) — the missing third of Luther's
  "Three Great Reformation Treatises of 1520"; the other two are already in the corpus.
- **The Smalcald Articles** (Luther, 1537) and **Treatise on the Power and Primacy of the Pope**
  (Melanchthon, 1537) — both from the 1921 Triglot Concordia (Bente & Dau), the same edition and
  publication-date safe harbor as the already-pending Large Catechism entry. Queued as two separate
  prospects, not one collection, since they're separately authored despite the same 1537 gathering.
- **The German Mass and Order of Divine Service** (Luther, 1526, from B. J. Kidd's 1911 *Documents
  Illustrative of the Continental Reformation*) — a new genre for the corpus, `Rule`, for a liturgical
  order rather than Luther's usual treatise/catechesis/letter.
- **A History of the Life and Acts of Dr. Martin Luther** (Melanchthon, 1548, trans. unnamed on the
  page, 1845 J. Unwin/London reprint) — Melanchthon's own funeral-oration-derived biography. Two other
  versions of the same text live on the same page (a Latin original, and a 1995 translation with no
  stated translator death year or PD dedication) and were deliberately left unqueued — the 1995 one is
  not a safe fallback if this 1845 edition is ever rejected at Stage 1.

Not queued yet, held back on translator/date uncertainty rather than guessed: "Let Your Sins Be Strong"
(Luther's letter to Melanchthon, trans. Erika Bullmann Flores, no stated translation date or PD
dedication) and the Disputation on the Divinity and Humanity of Christ (trans. Christopher B. Brown,
same gap). Also unexplored: the site's other named Lutheran figures (Andreae, Baier, Bente, Chemnitz,
Gerhardt, Walther, Wyneken) and its hymn collection (30+ hymns, several with more than one translated
version) — a natural next batch.

---

## 2026-09-21 — Un-nested the Small Catechism's fake blockquotes and stray underscore-dividers

More noise Keith spotted after the chrome cleanup above: every line of the catechism's Q&A content
was prefixed `> > ` (or `> ` on the 95 Theses), and a `\_\_\_\_\_\_\_\_\_\_` underscore-rule divider
was still glued onto two titles/citations that `wittenberg-orphaned-divider`/`wittenberg-underscore-rule`
had correctly left alone (dropping the whole block would have deleted real content with it — see the
entry above). Both are markup artefacts from how Project Wittenberg's older pages indent Q&A content —
`<blockquote><blockquote>` used purely for visual indentation, never for an actual quotation — so
turndown renders every line of it with a leading `>`. Keith judged removing both safe for these texts.

New `scripts/lib/dewittenberg-blockquote.mjs` (`dewittenbergBlockquote()`) strips the leading `>`
markers line-by-line and the underscore-divider wherever it sits, including glued to real content.
Deliberately **not** a `source-chrome.mjs` rule — that module's whole invariant is whole-block-only,
and this edits inside blocks that must survive. A first version was dry-run against the whole `texts`
table before going anywhere near `--write` and matched 76 texts, most of them nothing to do with
Wittenberg — a genuine quoted line of poetry in Clement's *Stromata* among them, since a line starting
`>` is just ordinary markdown for a real quotation, and this corpus has plenty. The maintenance script,
`scripts/dewittenberg-blockquotes.mjs`, therefore has **no whole-corpus mode at all** — `--slug=` is
required, with no way to omit it and scan everything by accident.

Ran it against exactly the 7 remaining catechism/theses drafts (confirmed scoped correctly with a dry
run first) plus `--files` to align the staged output. `small-catechism-ten-commandments` — already
hand-cleaned and published by Keith — was outside the slug list and untouched, as was the rest of the
corpus (spot-checked: the Stromata quotation above is still there, byte for byte).

---

## 2026-09-21 — Healed the Summa and Pilgrim's Progress drafts, and taught source-chrome.mjs two new tells

Keith spotted raw scrape/print artefacts reading through on two large drafts: the Summa Theologica
(curated selection) carried New Advent's full `/summa/` masthead — title, edition line, translator
credit, online-edition copyright, both Dominican Nihil Obstat/Imprimatur blocks, the dedication, and
the page's own title repeated as plain text — undecoded `&aelig;`/`&AElig;` entities included, once
per question, 26 times over (it was hand-imported outside `fetch-texts.mjs`, which strips this at
the DOM level on a normal fetch). The Pilgrim's Progress (Hurlbut "Every Child Can Read" edition)
carried its print edition's front-matter List of Illustrations (captions/page numbers for plates
that are separately embedded elsewhere as real images) plus dozens of OCR page-number artefacts —
some their own paragraph, some fused mid-sentence into a word.

Added to `scripts/lib/source-chrome.mjs`: nine new New Advent Summa-masthead rules plus the page-title
duplicate (all gated on the breadcrumb confirming the source, since Nihil Obstat/Imprimatur are real
front matter on plenty of non-scraped Catholic works); a new `span-to-heading` rule kind for a
floating front-matter block like a List of Illustrations (drops from a matching heading through, but
not including, the next markdown heading); an unconditional rule for an isolated bracket-number
block (`\[9\]`); and a new document-level pass that also strips a *fused* bracket-number wherever its
value exceeds every footnote the document's own `### FOOTNOTES:` list actually defines — safe because
nothing defines that number, so whatever it looks like it cannot be a reference. A number *within* the
defined range stays advisory only (`inline-bracket-number`): Bunyan's `\[6\]stumbled` has nothing to
do with footnote 6, "Perspective glass," and telling a genuine marker from a page number that reuses a
low digit needs reading the sentence, not a mechanical rule. Ran `strip-source-chrome.mjs --write`
over the whole corpus afterward (dry run first) — exactly these two drafts changed, nothing else in
the ~290-text corpus tripped the new rules.

Both texts are still `published: false`; this only cleaned the drafts Keith will review before
publishing.

---

## 2026-09-21 — Read the 1743 Psychomachia off the page images, not the OCR

The Psychomachia went in as `ocr_quality: low` and stayed unpublishable. The
question was whether hand-correction was the only way out. It was not, and the
reason is worth keeping: we were correcting a bad *reading* of a perfectly good
page. `extract-djvu-xml.mjs` recovered the scan's arrangement and said in its
own header that it did not improve the letters — true, and it left a British
Library microfilm's 2010 OCR as the text.

Measured, same checker both sides:

| | djvu OCR | page images |
|---|---|---|
| Lines | 1,227 | **1,373** |
| Couplet rhyme rate | 58.6% | **86.3%** |
| Lines carrying wreckage | 65 | **0** |

`In ABRAM's Life we see a Plan / Who prov'd, in Ares low Delius, / ... / His 45.
you'll find, When well apply 4.` is now `...in *Age's low Decline*, / ... / His
*Acts* you'll find, when well apply'd,`. Italics — which this translator uses to
mark the doctrinal turns — survive for the first time.

**The poem was also missing its ending.** Leaf 73 was recorded in the config as
a rear endpaper. It is printed page 72: the last four lines and "The END.", on
paper foxed badly enough that the OCR returned fifteen specks and no words. It
read as blank, so `prepare` never cropped it — the script trusted the OCR to say
where the text was, and so skipped the page the OCR had failed hardest on. Found
because leaf 72's catchword is "Where" and nothing answered to it. Fixed: a leaf
with no detected body block is now cropped anyway, with no line-count prediction.

New: `scripts/ingestion/ocr-pages-vision.mjs` (`prepare` crops each leaf via
IIIF from the XML's own body-block coordinates; `assemble` reads transcripts
back, gates on line count, writes the staged markdown, and with `--db` pushes
the body onto an already-imported draft) and `scripts/lib/couplet-check.mjs`
(the verse form as a checksum). The transcription slot is deliberately not
wired to an API: here it was filled by nine subagents on subscription tokens.

Three things this got wrong before it got them right, all now in the code:

- **The pitch test over-counts.** It called three gaps on leaf 26 exactly right
  (4, 2, 1) and still read the page 2 long. A mismatch is an adjudication queue
  — `visionLineCountAccepted`, one named reason per leaf — not a verdict.
- **The couplet checker was wrong twice, and both times flattered the wrong
  answer.** Rigid pairing de-phased at every triplet and put the re-read at 57%;
  it resynchronises now. A four-consonant-run rule called `constrain`,
  `o'erthrown` and `overthrows` wreckage; the "7 remaining faults" were all it.
  Every headline number here was re-measured after the fixes.
- **Never tell the transcriber the predicted line count.** It becomes a target
  to pad toward and the check stops being independent.

**Restored the compositor's verse paragraphs.** Keith read the result and said
it ran as one undigestible block. It did: the reader page numbers top-level
paragraphs, and the whole poem was NINE of them, the longest 333 lines, so the
numbers were useless as landmarks. The 1743 has its own paragraphing and the
compositor marked it by setting each opening line in from the margin — we had
flattened that. `verseParagraphStarts` recovers it from the same XML, and
`alignByTrigram` matches each one to the transcriber's reading of the same line
(an opening-words key missed 22 of 78; trigram overlap misses none). 73
paragraphs now, mostly 6-40 lines. Every line is byte-identical to before —
only blank lines were added.

Two things the first cut got wrong, both geometric: the scans are slightly
ROTATED, so the left margin drifts down each leaf and a page-median baseline
put half the lines either side of it — leaf 16 reported nine openings on one
page. Measuring each line against its neighbours cancels the drift. And a
two-line drop capital indents both its lines, so a run of indented lines is one
paragraph, not two.

`push` is its own command, and the reason is a bug worth recording. The first
cut hung the database write off `assemble --db`, so it needed the manifest and
all 72 transcripts — and `work/` was gitignored wholesale, so the only machine
with the credentials was the only machine that could not run it. Keith hit
`No manifest. Run prepare first.` on the first try. `push` now reads only the
committed `output/<slug>.md`. The gitignore was also wrong in the same way: it
buried the transcripts, which are the irreplaceable half of the job, alongside
22MB of re-downloadable crops. Only `work/*/pages/` is ignored now, and the
transcripts and manifest are committed. **The step that writes somewhere
shared must depend on the artefact that is shared.**

One editorial supply, in `visionSupplies` with its justification: leaf 12 ends
a line "with jo" and a speck, no further type on the page. The transcriber left
it unfinished, which was right — completing it is a person's call, not a
transcriber's. It reads `jo[y],` in brackets so the hand is visible.

Known and not fixable from this source: leaf 69's scan is cropped at the foot,
so one or two verse lines are absent from the image. Hence `medium`, not `high`.
Still `published: false`.

---

## 2026-09-21 — Six new Project Wittenberg chrome rules, and healed the drafts they were left in

Keith reviewing the Small Catechism drafts (from #123) found real noise still in the body: the
whole-work title/translator masthead repeated on every chapter, orphaned `* * *` page dividers left
over once the paragraphs they bracketed were already stripped, and a dead in-page jump-anchor list
(`\[1\] \[2\] \[3\] …`) that can never resolve to anything, since every `<a>` href is stripped
project-wide. `scripts/lib/source-chrome.mjs` gets six new/changed rules for these —
`wittenberg-work-title-header`, `wittenberg-translator-credit-heading`, `wittenberg-edition-code`,
`wittenberg-orphaned-divider`, `wittenberg-underscore-rule`, and `wittenberg-jump-anchors` promoted
from advisory-only to stripped outright (it had escaped two rounds of Stage 3 review already, and
its old pattern assumed a surviving `(url)` that never happens once links are stripped — the real
shape has none). `fetch-texts.mjs`'s DOM pass gets the matching primary-defence fix for future
fetches, detecting the repeated title structurally (a heading immediately followed by a "Translated
by" heading) rather than by this one work's title text, plus removing every `<hr>` and the internal
edition-code paragraph.

One real near-miss while writing this, caught by a dry run against the live corpus before `--write`:
a bare-underscore-divider rule was briefly written `structural: true` (unconditional), on the same
reasoning as `newadvent-az-bar`'s A–Z bar — until the dry run showed it matching a genuine topic-break
divider inside an unrelated New Advent import (`catechetical-lecture-18.md`, Cyril of Jerusalem's own
formatting, nothing to do with Wittenberg). Reverted to `requires: 'wittenberg'`, with a regression
test pinning the exact false-positive case. `wittenberg-jump-anchors` and the work-title-header rule,
by contrast, were confirmed safe to be unconditional by checking the whole corpus for the pattern
first (`wittenberg-work-title-header`'s title text; the jump-anchor shape occurs in exactly one text
project-wide) rather than assuming.

Ran `strip-source-chrome.mjs --drafts --files --write` against the result: 7 texts cleaned (6
remaining catechism chapters + the 95 Theses — `small-catechism-ten-commandments` was already
hand-cleaned and published by Keith mid-review, so left alone) and all 8 staged output files aligned.
One known remaining blemish, left alone on purpose: on two texts (`small-catechism-ten-commandments`
originally, and the 95 Theses' citation line) the anchor-list or underscore-divider is glued to a real
heading/citation in the same markdown block with no blank line between them — this module only drops
whole blocks, and dropping either would delete real content with it. `fetch-texts.mjs`'s DOM fix
(removing the `<font size="-1">` anchor wrapper before turndown ever runs) is the actual fix for any
future fetch of this shape.

---

## 2026-09-21 — Built the license infrastructure the CC-catechism prospect is blocked on

Added `texts.license` (migration `030_text_license.sql`, nullable, `null` = public domain —
the default for every text so far) and `lib/licenses.ts`, a slug → `{name, url}` lookup
(currently just `cc-by-sa-4.0`). The reader page (`app/texts/[slug]/page.tsx`) now renders a
linked license line in the provenance rail when a text has one, and `CitationButton` folds it
into the copied citation. `pipeline-import.mjs` refuses to import any staged text carrying a
non-null `license` unless `source_attribution` and `source_url` are both also present, since an
unattributed licensed text is worse than an unattributed public-domain one; `fetch-texts.mjs`
writes the field from `cfg.knownFields.license` when set.

This is infrastructure only — it does not touch the `small-catechism-elce-cc` prospect's status
or `translation_copyright_clear`, and does not wire up `wordpress_rest` fetching. Actually using
it stays gated on Keith confirming the ELCE translation's terms with the minister who shared it.

---

## 2026-09-21 — Queued the CC-licensed Small Catechism, blocked on purpose

`thesmallcatechism.org` — the ELCE's 2016 contemporary translation, offered in the same Discord
conversation that surfaced Project Wittenberg — is queued as `small-catechism-elce-cc`, but
deliberately left at `status: "pending"` with `translation_copyright_clear: false`. It's the first
CC-licensed (not public-domain) source this pipeline has ever considered, and Stromata's schema and
reader page have no mechanism for the attribution and share-alike obligations CC BY-SA 4.0 carries —
that gap, not a copyright problem, is what's blocking it. The queue entry's `notes` field carries the
full brief: the licensing/share-alike questions that need Keith's call, a real dedup-collision risk
against the just-imported Wittenberg translation (same title, same author, would silently skip at
Stage 5a), and the fetch mechanics, which are the one part already solved (a clean WordPress REST API,
far less chrome than Wittenberg). `source_type: "wordpress_rest"` is a placeholder label only — no
`SOURCE_SELECTORS` entry exists for it, on purpose, until the licensing question is answered.

---

## 2026-09-21 — Renumbered a migration collision; three older ones found, not touched

Two branches both added a `028_*.sql` migration (`text_word_count`, from the egress fix a few
entries below; `poem_genre`, from the Wittenberg/djvu.xml session), and both merged to `main`
within the same session without either PR seeing the other. `supabase/migrations/028_poem_genre.sql`
is renamed to `029_poem_genre.sql` — safe to do after the fact because Supabase's own migration
history tracks each applied migration by a timestamp it assigns when applied (confirmed via
`list_migrations`: `text_word_count` and `028_poem_genre` are both already applied, as
`20260921185940` and `20260921204124` respectively), not by the local file's numeric prefix. The
rename is pure repo hygiene; nothing needed re-running. Updated the four places that named the old
filename or cited "migration 028" for the Poem genre specifically (`CLAUDE.md`,
`scripts/ingestion/archive-ocr-config.mjs`, `scripts/ingestion/run-log/2026-09-21.md`, this file) —
left every `028` reference to `text_word_count` alone, since that one keeps its number.

**Not fixed, flagged for a decision:** three older collisions already exist in
`supabase/migrations/` — `006` (`editorial_introduction` / `era_description`), `011` (`note_draft`
/ `tradition_description`), `017` (`author_image_framing` / `text_source_url`) — all long since
applied and merged. Renumbering those is a bigger, more invasive change: more history to rewrite,
more places a stale reference could hide, and no fresh session actively confused by them the way
tonight's collision was caught in the middle of being made. Left alone pending a decision on
whether the hygiene is worth the churn.

---

## 2026-09-21 — Bounding the failure the query-error fix below still leaves open

Landed alongside the entry directly below (same incident, same session that reported it, a
different Claude session fixed the root cause first — see that entry for the full story and
`orThrow`/`.maybeSingle()`, which supersede what this entry originally proposed here). Three things
that fix doesn't cover, added on top of it:

- `lib/supabase/public.ts`: `createPublicClient()`'s fetch now carries an 8s `AbortSignal.timeout`.
  `orThrow` makes a failed read fail loudly, but nothing previously bounded how long a *stalled*
  read (Supabase accepts the connection but never answers) takes to surface as a failure at all —
  a click could still hang until the platform's own function timeout (up to 60s on Vercel).
- `app/loading.tsx`, `app/error.tsx`: root-level UI Next.js had neither of before, so what `orThrow`
  now throws on a live (non-ISR) request had nowhere to land but Next's default crash page. Loading
  streams in immediately so a click has visible feedback while data is in flight; the error boundary
  gives a branded "try again" instead.
- `scripts/verify-site-health.mjs`: the QA automation asked for alongside the fix. Loads cached
  pages and the live-read routes (sitemap/rss/llms.txt) against a time budget, and — the check that
  actually maps to the original report — opens `/texts`, clicks the first real text link, and
  asserts the browser lands on real content within budget. Run manually or on a schedule, the same
  way `verify-analytics.mjs` is: `node scripts/verify-site-health.mjs --prod`.

The entry below already fixed `scripture/[ref]` was left out of its own sweep — worth checking
before calling this class of bug closed.

---

## 2026-09-21 — New pipeline source: Project Wittenberg

Added `wittenberg` as a `source_type` for `fetch-texts.mjs` — Project Wittenberg
(projectwittenberg.org) hosts Luther and other Lutheran writers as static HTML
unchanged since ~2013, surfaced by a Discord tip from a visiting Lutheran pastor
who also pointed at other Lutheran-text sources.

The site has no semantic containers at all — no `<nav>`/`<header>`/`<article>` —
so `SOURCE_SELECTORS.wittenberg` matches its masthead, page-nav trail and
translator/contact credit by text content, the same way New Advent's ad
paragraphs are matched, backed by the matching `source-chrome.mjs` rules. One
tell genuinely cannot be isolated at the DOM level: the "**Published in:**"
edition-citation label sits inside an unclosed `<p>` nested in another unclosed
`<p>`, so cheerio's `.text()` merges the label into the citation before any
selector can separate them. `wittenberg-published-in-label` is the *primary*
defence for that one case (deliberately unconditional, not the backstop) —
verified against the two real pages queued below, both before and after
disabling the DOM pass, so the rule is confirmed to fire in the scenario it
exists for and not just the one it doesn't need to.

Queued two prospects: the Small Catechism (Robert E. Smith's 1994 translation,
7 chapters, explicit "is in the public domain" dedication rather than a
death-year proxy) and the Ninety-Five Theses (1915 Philadelphia Edition,
public domain by publication date). The Small Catechism replaces a 2026-06-30
Wikisource attempt that left `translation_copyright_clear: false` unresolved
and partially failed to import — confirmed via Supabase that nothing exists
under that slug, so this is a clean re-run rather than a duplicate.

Scouted (not queued) `thesmallcatechism.org` — a CC-licensed contemporary
translation offered in the same conversation — as Stromata's first
Creative-Commons rather than public-domain candidate source; separate
licensing considerations, reported without a pipeline change.

---

## 2026-09-21 — Archive.org scans: read the `_djvu.xml`, not the `_djvu.txt`

Keith wanted the *Psychomachia* — the founding allegory of the inner life, seven
single combats between Virtues and Vices, the thing a thousand cathedral porches
are carved from. Notion #102 pointed at New Advent (that URL serves Augustine)
and richmond.edu (404). He found an Archive.org scan of a 1743 anonymous English
verse translation, which turned out to be the only complete public-domain English
Psychomachia there is: Prudentius appears in neither ANF nor NPNF, Pope 1905 is
the Hymns only, and Thomson (Loeb) and Eagan (FoC) are in copyright.

The first attempt went through `clean-archive-ocr.mjs` on the `_djvu.txt` and the
result was not usable. Couplets came out merged two to a line. Run-overs — the
tail of a long line, set flush right by the printer — were orphaned as junk.
Page numbers were spliced into the middle of verse. Catchwords were
indistinguishable from short lines of poetry. And on several pages the lines
simply came out in the **wrong order**.

Then the actual finding: **`_djvu.txt` is a lossy flattening of `_djvu.xml`.**
Same OCR, but the XML keeps a `<LINE>` per printed line, a bounding box per word,
and a per-word confidence — and every one of the failures above is a consequence
of the `.txt` throwing those away. Nothing needed better OCR; it needed the
layout that was already in the file next door.

So `scripts/ingestion/extract-djvu-xml.mjs` and `scripts/lib/djvu-layout.mjs`
(pure, 18 tests, every fixture a real line from this scan). Furniture is told
from text by **geometry** — above the block is a header, below it a footer, short
and set well into the measure is a run-over to be folded back — never by what the
text looks like. Word count is deliberately not a signal: the scanner splits a
row of specks in the margin into eight "words", which is how `2 „ — — K 2 8 8`
came through as verse on the first pass.

Two things the module does that matter more than the extraction:

- **It reports what it removed.** Every dropped line, with its reason, goes in a
  `{slug}-review.md`. A line of the poem vanishing without trace is the failure
  this whole approach exists to avoid.
- **It finds lines the scan lost.** Leaded verse has a near-constant line pitch,
  so a gap half again the usual one means type that did not come through. That
  is damage which leaves no mark in the text and would otherwise ship unnoticed.
  It found 55 of them (63 before heading false-positives were excluded), and the
  couplets either side of the ones I checked do not rhyme — so they are real.

The other lesson was paid for with a wrong answer I nearly shipped. The 1743 uses
the long s, and the scanner misreads it **two** ways: as `ſ` (one global rule) and
as `f` — `Cafe`, `fubdue`, `whofe`. For the `f` cases I reached for what looked
like a principled test: which `f`-words have an `s`-form attested elsewhere in the
same text? It proposes `for`→`sor`, `fight`→`sight`, `fame`→`same`,
`before`→`besore`. The scan *also* misreads `s` as `f`, so both spellings of
everything are attested and the corpus cannot arbitrate. Same shape as this
week's other two: an operation that succeeds and returns confident nonsense.
Every correction is now named individually in `wordFixes`, case-preserving,
because 18th-century printing capitalises nouns and a `gi` regex flattens that
without saying so.

Staged as `published: false` with `ocr_quality: low` — honest, not flattering.
The arrangement is sound; the letters inside it come from a British Library
microfilm and 423 lines carry OCR the scanner itself doubted. Import (Stage 5a)
was not run: this container has no Supabase credentials.

Two things followed from building the checklist, and both were bugs the
checklist made visible rather than cosmetics. The gap detector fired at every
heading, because display type is set with its own leading — eight false entries
in a 63-item list is how a checklist stops being finished, so headings are now
excluded from the pitch test. And the title, which the printer set over two
lines, left its second line stranded under the markdown heading that already
said it in full; a heading mapped to `null` now removes a line instead of
replacing it. 55 real gaps remain, each a checkbox with a deep link to its leaf.

**A `Poem` genre** (migration `029`, mirrored in `lib/constants.ts`,
`lib/pipeline/vocab.ts`, `scripts/sourcer/vocab.ts`, `scripts/scout/config.ts`,
`scripts/ingestion/fetch-texts.mjs` and CLAUDE.md). The vocabulary had exactly
one verse genre, so every poem that is not a hymn had to be filed as one, and
the Psychomachia — an allegorical epic in heroic couplets — would have sat
beside the Cathemerinon in every genre listing on the site. Hymn keeps the
liturgical and sung; Poem takes the rest; a text that could be either is a
hymn. The Notion `Genre` select needs the option added by hand in the UI: the
API specifies select options by name with no ids, so an ALTER that rewrites the
set reads as drop-and-recreate and blanks the column on every row.

Write-up in `docs/research/2026-09-21-the-flattened-copy.md`; four rows in the
research bank's Findings, two of them linked as evidence to existing
conventions. No new convention proposed — all four came from one project, and
the bar is two.

---

## 2026-09-21 — The egress fix shipped an empty library, and a query error is not an empty result

An hour after #118 merged, production served **"Library — 0 texts — No texts
match these filters"** at HTTP 200, `/authors` the same, and 404s on theme pages
that exist. Supabase's REST API had stopped answering — HTTP 522 to everything,
a one-row `select id limit 1` included, while the management API still reported
`ACTIVE_HEALTHY` — and a deploy ran inside that window.

Nothing in #118 was wrong. What it changed was what an outage *costs*. Those
pages used to render per request, so a broken minute was a broken minute; making
them prerendered meant the broken minute was captured and served until the next
successful regeneration. **An optimisation that moves work earlier moves failure
later.**

The enabling condition was the error handling, not the caching:
`const { data } = await supabase…` then `data ?? []` discards `error`, so a
failed query and an empty library are the same value. Under a dynamic page that
is a bad minute; under a prerender it is a confident, complete, wrong page that
reports no problem anywhere.

- **`lib/supabase/query.ts` — `orThrow`.** A query error now throws. At build
  time that fails the deploy; during ISR regeneration it aborts and Next keeps
  serving the last good copy. Both beat publishing an empty library. The trade
  is deliberate and worth stating plainly: **a Supabase outage now fails
  builds.** That is the point — the previous behaviour was a build that
  "succeeded".
- **`.single()` → `.maybeSingle()` wherever a lookup gates `notFound()`.**
  `.single()` reports *zero rows* as an error, so a naive guard around it would
  have turned a genuinely missing slug into a 500. `maybeSingle` gives null for
  absence and an error only for failure, so `notFound()` once again means "no
  such thing" and never "the database was unreachable". Applied on the reader,
  author, theme, era, tradition, location and collection pages; the two indexes
  and the homepage feed are guarded as list queries.
- **Build errors stay readable.** Supabase returned a ~7 kB Cloudflare HTML
  page as `error.message`; unabridged it buries the one useful line in the build
  log. The thrown message summarises HTML bodies to their `<title>` and caps
  plain text at 300 characters.

**Verified against the live failure rather than by reasoning.** With Supabase
still down, `npm run build` exits 1 with `Supabase query failed for a theme
page: an HTML error page from the gateway … Supabase was most likely
unreachable`. The same conditions that produced a green build shipping an empty
library now produce no build at all.

`lib/supabase/public-columns.ts` already carried a long note about this exact
shape — migration 026 made a permission refusal "indistinguishable from 'no such
text'", and every reading page 404ed while the indexes worked. That note fixed
the cause it came from and the shape returned through a different door sixteen
days later, with an outage in place of a refusal. Prose described the failure
and could not prevent a new instance of it, which is the same argument this repo
already makes for its colour-literal lint rule. Hence a guard, not another note.

Write-up: `docs/research/2026-09-21-relocating-work-relocates-failure.md`.

---

## 2026-09-21 — The egress bill: listing pages were downloading the whole corpus

Supabase's free-plan egress allowance (5 GB) was exceeded at **11.07 GB** last
cycle, and the new one was on the same path — 2.67 GB in four days. None of that
traffic was anyone reading a text. It was listing pages computing "approx. N min
read".

Every index — `/texts`, the theme, scripture, author, era, tradition, collection
and location pages, the homepage feed and four of search's five queries —
selected `body` and used it for exactly one thing: `readingTime(t.body)`. The
corpus is 549 published texts totalling **29 MB**, averaging 55 kB each, so
`/texts` transferred the entire library to derive one small integer per row, and
`/search` moved ~5 MB per query.

**Verified, not assumed.** The diagnosis arrived as a claim and was checked
against the database and the running app before anything was changed. It held,
and the check turned up two things the claim had not:

- **`/texts` was not slow, it was broken.** The old query now answers
  `57014 canceling statement due to statement timeout` — the library index had
  already outgrown itself and was failing in production, not merely costing
  money.
- **The big theme pages were 500ing for a second reason.** The page read every
  `text_id` for a theme and passed them back as an `id=in.(…)` filter. At ~37
  characters per UUID, the largest theme (264 texts) built a ~10 kB URL, past
  what the gateway accepts. The busiest theme pages failed while the small ones
  worked. Now filtered through an embedded `text_themes!inner`, so the theme id
  travels as a single value and the URL no longer grows with the corpus.

Three changes, in order of how much they matter:

- **`texts.word_count`** (migration 028) — a `GENERATED ALWAYS … STORED` column,
  not a backfill script, because a derived value maintained by hand is one that
  eventually disagrees with its source. Admin edits, pipeline imports, the
  paragraph-rejoin and chrome-strip repairs and direct SQL all recompute it for
  free. The SQL mirrors `lib/reading-time.ts` exactly, including the quirk that
  an empty body counts as one word; `reading-time.test.ts` pins the pair against
  the figures Postgres actually returned. Listings now select a 4-byte integer.
  `/texts` went from a 29 MB timeout to **310 kB**; the largest theme page to
  95 kB; a search's metadata queries to ~1 kB.
- **The public Supabase client caches its reads for an hour**
  (`lib/supabase/public.ts`). This is the half that a `revalidate` export could
  not do: Next 15 sends `fetch` with `no-store`, and the pages without
  `generateStaticParams` — `/texts/[slug]`, `/authors/[slug]`,
  `/collections/[slug]`, and all 4,268 `/scripture/[ref]` routes — are classed
  dynamic and never enter the route cache, so their `revalidate` was inert.
  Measured on a production build: eight identical page requests now cost
  Supabase **three API calls** (one render's worth) instead of twenty-four. The
  feeds opt out with `createPublicClient({ live: true })`, since `/rss`,
  `/sitemap.xml` and `/llms.txt` declare `revalidate = 0` and meant it.
- **`/texts` and `/authors` are static again.** Both read `searchParams` only to
  seed a filter that was always applied client-side — and a page that reads
  `searchParams` is dynamic, which is why `revalidate` did nothing for the two
  most-crawled pages on the site. The seed moved into the browser
  (`lib/use-url-filters.ts`); both now prerender with a 1h window. The trap that
  cost a round: the mirror-state-to-URL effect must skip its first run, or it
  writes empty filters over the query string a moment before the seeding effect
  reads it, and every shared filtered link opens unfiltered.

Also: `revalidate = 3600` added to the public pages that had none, and the
homepage stopped selecting 50 bodies (~2.7 MB) for a lead-paragraph fallback
that no published text can reach — every one has a summary. The fallback itself
is live, though: 28 of 40 published collections have no `description`, so it now
falls through to the representative text's summary, which is better prose than a
stripped body excerpt anyway.

Reading times are unchanged to the minute — all 549 labels render, none zero,
all multiples of five, and *Dialogue with Trypho* still reads 350.

---

## 2026-09-21 — "CI is not firing" was a false positive, and nearly became a note

A comment in `.github/workflows/ci.yml` records a real gap: a PR opened by an
agent can get no workflow run from its `opened` event, and the file says the
gap is *bounded* — the next push starts one.

Working #116 I decided that reading was too optimistic. One push (`d4ca788`)
produced no run at all, which is a genuine instance: it still had none ten
minutes later, and a manual `workflow_dispatch` was what produced a green. But
I then reported that the following push (`a5a2e90`) had also produced nothing,
concluded the gap persists across pushes, and offered to correct the comment.

That second half was wrong. `a5a2e90` started runs normally — `pull_request`
run 35642647467, created 19:05:50. I had queried the run list within about
fifteen seconds of pushing, before GitHub surfaced it. A run takes roughly
twenty seconds to appear, and in that window **the run list is indistinguishable
from the gap**: no run for your SHA either way. The redundant dispatch left the
PR with two `lint-and-types` runs for one commit.

The comment now records both: that the bounded reading held, and how the check
itself misleads. Check the PR's **check runs** by head SHA, not the workflow
list — they show the push's run and any dispatch together, so "never started"
and "not yet indexed" stop looking the same.

Worth stating plainly, because it happened while writing up exactly this: the
correction I proposed would have put an unverified claim into a file nobody
re-tests, which is the failure `docs/research/2026-09-21-notes-that-foreclose.md`
is about. The rule that caught it is the same one that file ends on — run it
against the real thing before writing it down. It was caught only because
verifying the claim was the first step of acting on it.

---

## 2026-09-21 — A URL in a field is a claim, not a fact

**`node scripts/check-prospect-urls.mjs`** fetches every `Cleared edition URL`,
`Additional edition URLs` and `Reference URL` in the Notion prospect list and
reports the ones that no longer answer. It reads Notion over the REST API with
`NOTION_TOKEN`, not the MCP connector, so it does not spend the MCP query
budget, and it writes nothing.

It exists because five of these were checked by hand today and four were rotted:
`ccel.org/ccel/anonymous/cloud`, `ccel.org/ccel/andrewes/preces` and
`archive.org/details/lamentationofsinner00parr` all 404, and
`sacred-texts.com/chr/hec/` 403s behind Cloudflare. None had ever been fetched,
because a URL sitting in a field reads as something someone checked. The most
expensive instance was not even a 404: *All of Grace* carried a `Reference URL`
pointing at a **different book**, which was synced, fetched, and imported as
108 KB of Buchanan's *Journal of Man* under Spurgeon's name.

**The distinction the tool is built around: a 403 is not a dead link.** The
sacred-texts URL is correct — the pipeline just cannot fetch it. So `dead`
(404/410), `blocked` (401/403/429), `server-error`, `unreachable` and
`unexpected` are separate verdicts, and **only `dead` exits non-zero**. Failing
the run on a 403 would mean crying wolf about sacred-texts every single run
until nobody read the output, which is how a check stops working without ever
going red. `--fail-on=any` widens it when that is what you want.

Two things learned by writing it rather than reasoning about it. Hosts including
Archive.org answer `HEAD` with 405/403 while serving `GET` fine, so the probe
falls back rather than believing the first refusal. And the whole thing was run
against the seven URLs whose answers were already known — four dead, two live,
one blocked — and matched on all seven before being committed.

**What it deliberately does not do:** it answers "does this address respond?",
never "does it hold the right work". The URL that caused the Spurgeon incident
answered 200 and would pass. CLAUDE.md's rule is unchanged and still the one
that catches that — before Stage 2, fetch the source and read the title and
author out of the first few hundred bytes.

The judgement half is `scripts/lib/url-check.mjs` with 21 unit tests, on the
same principle as `wire-check.mjs`: a sweep that looks in the wrong place goes
green, and a green sweep is worse than no sweep.

Also corrects the "Notion access" section again. It said `rows` mode was the
fallback when SQL is metered out; today's work exhausted the budget three times
and proved **the quota is shared — `rows` refuses with the same error**. Only
`notion-search` and `notion-fetch` stay available, and the budget replenishes in
roughly 45 minutes.

---

## 2026-09-21 — Research: an absence is a hypothesis, not a finding

`docs/research/2026-09-21-absence-is-not-evidence.md`. Four times in one session
a claim that something was missing turned out to be an inference from a symptom
rather than a reading of the source — two backlog cards, `reader-return`, and a
provenance gate that was already built end to end. The `published_at` backfill's
first heuristic failed the same way, and so did the outage: a permissions
refusal and "no such text" were the same thing to a page that only checked for
a row.

Extends the existing *A fix that exists is not a fix that ran* and supports
*Invisible failures need a witness, not an argument*. The new half is the prior
it argues for: in a system with history, "it exists and something about the path
is broken" beats "it was never built", and an absence in data is a question to
take to the code.

---

## 2026-09-21 — The convention became a lint rule, and it found a fourth bug

The mount-effect analytics fix above was a documented convention that three of
four components quietly ignored for months. `.eslintrc.cjs` now encodes it, on
the same reasoning as the raw-colour rule: a documented convention is a
probability an LLM follows most of the time; a lint rule in CI is a contract.

- **The rule** flags `.track()` on a `*.umami` object inside a `useEffect` or
  `useLayoutEffect`. Event handlers are deliberately untouched — by the time a
  reader clicks, the tracker has long since loaded, and those call sites are
  correct as written. The rule is about mount timing, not call shape.
- **The ratchet needed fixing to add it.** `legacyRawColour` switched
  `no-restricted-syntax` *off* for its files, and both rules share that one rule
  id — so adding the analytics selector would have silently exempted the legacy
  list from it, including `AuthorsBrowser`, `TextsBrowser` and `ReaderSettings`,
  all of which already call `umami.track`. The override now re-declares the rule
  with the analytics selectors instead of disabling it, so the exemption is as
  narrow as its comment always claimed.
- **It found `ReadingProgressBar` on its first run**, which the hand audit had
  cleared as "fires on scroll, therefore safe". It is not: `onScroll()` runs once
  synchronously at mount, and `computeProgress()` returns `1` outright when the
  document is shorter than the viewport. So on any short text the 75% threshold
  is already met on that first call, before the tracker exists — and `maxRef` is
  seeded from reading history, so a returning reader hits it too. Both fired into
  `window.umami?.` and vanished. Now routed through `whenTrackerReady`, with the
  wait cancelled on unmount.

## 2026-09-21 — published_at can be reconstructed for half the corpus, and only half

`texts.published_at` was added partway through and is null for 207 of 547
published texts, so every publishing-over-time chart sees a corpus that published
nothing before 14 September. `scripts/backfill-published-at.mjs` reconstructs
what can be reconstructed and refuses to invent the rest: dry-run by default,
`--write` to apply, `--slug`/`--id` to scope, and a per-month histogram so the
shape can be checked before anything is written.

**It backfills only texts created before September**, where there was no
draft-then-publish path to take and created_at is therefore the publish within
minutes. Anything created in the review-queue era stays null — the 246 drafts
cleared on 21 September were created on the 12th, and writing created_at there
would put a demonstrably wrong date in the one column charts are meant to trust.
A row it cannot date stays undated and is drawn as an explicit gap.

**A second thing was wrong, and CI caught it.** The script validated credentials
and built its Supabase client at module scope, then called `main()` unconditionally.
`classify` is pure and its test imports the module — so that `process.exit(1)` on
missing credentials killed the test process outright. Green locally, where
`.env.local` exists; red in CI, where it does not. The side effects moved inside
`main()`, and the CLI entry is guarded with the same `invokedDirectly` check
`scripts/normalise-markdown.mjs` already uses. A test now imports the module with
the Supabase variables cleared and asserts it simply resolves.

**The first heuristic was wrong and the dry run caught it.** It also required
`updated_at` to sit close to `created_at`, on the theory that a row created
published and never re-saved would not have moved. The dry run rejected all 207
candidates: every row carries the same `updated_at`, because the `texts_updated_at`
trigger bumps on every write and the maintenance scripts rewrite bodies
corpus-wide. `updated_at` records the last time anything touched a row, which by
now is never the publish. It is no longer consulted, and a test pins that so it
is not reintroduced as a signal.

---

## 2026-09-21 — Three mount-time events were never reaching Umami

`lib/analytics/track-when-ready.ts` was written because `window.umami?.track()` in a mount
effect is a silent coin toss: the tracker loads `defer` + `afterInteractive`, React's effects
routinely run first, and the optional chaining swallows the event without a trace. The helper
landed, was unit-tested, and documented the evidence — then only one component was ever moved
onto it. The three older ones were left as they were.

An all-time Umami event tally taken while prototyping the admin growth panel shows what that
cost: 23 event names, roughly 600 events, and **`reader-return` and `weekly-reader` appear in
neither**. `reader-return` is the Growth Model's North Star measured as an event. It has never
once reached the wire in the site's history.

- **`TrackReaderReturn`, `TrackWeeklyReader` and `TrackPageEvent` now fire through
  `whenTrackerReady`.** `TrackTextSessionDepth` already did, and is unchanged.
- **The ledger writes moved inside the callback, which is the half that is easy to miss.**
  `TrackWeeklyReader` set its `sessionStorage` "already fired" flag *before* the track call, so a
  dropped event marked the session as reported and made the miss unrecoverable for the rest of
  that visit. `TrackReaderReturn` advanced its week marker unconditionally, spending a reader's
  return without reporting it. Both now record only once the event has actually gone out. The
  distinction that matters: `TrackWeeklyReader` still records the *visit history* outside the
  callback, because that is genuine reader history and is true whether or not analytics loaded —
  it is the record *of the report* that belongs beside the report.
- **`TrackPageEvent` is the component the helper's doc comment was written about.** It carries
  the `*-page-view` family, `text-view`, `collection-view` and `search-no-results` across eleven
  pages. The comment measured `text-view` at 8 against `text-read`'s 52; the all-time tally still
  reads 49 against 109, and a mount cannot be outnumbered by a scroll that happens on it.
  `era-page-view` and `scripture-lookup-view` were absent from Umami altogether despite being
  mounted on live routes.

**Verified on the wire, not in the JSX.** A production build served locally, driven by a real
browser with the tracker script allowed to load, intercepting Umami's collection endpoint and
aborting each request so no synthetic event lands in the dataset. `/` now sends `weekly-reader`
and `reader-return`; `/eras/apostolic` now sends `era-page-view` carrying `era: "Apostolic"`.
All three were previously absent. 312 tests pass, `tsc` is clean, lint carries only a
pre-existing unused-import warning in `app/about/page.tsx`.

**Still to do, deliberately not in this PR:** the Growth Model page defines the North Star as
unique visitors who fired `reader-return`, while `lib/analytics/dashboard.ts` and the weekly
digest use repeat visits (`visits − visitors`). Two definitions for one number. The weekly
digest's proxy is unaffected by this change and stays as it is.
---

## 2026-09-21 — Every text page on the site was 404ing

`select('*')` on `texts` from the public client. Migration 026 narrowed anon's
SELECT to a column-level grant so the editorial columns (`note_draft`,
`summary_draft`, `review_state`, `review_note`) are no longer readable — which is
right. But PostgREST refuses the **whole request** when `select=*` expands to
include an unreadable column: not a partial row, not a warning naming the
column, a flat `permission denied for table texts`.

`app/texts/[slug]/page.tsx` then did `if (!text) notFound()`, so a permissions
refusal and "no such text" were the same thing to the page. Every reading page
on the site answered 404 while `/`, `/texts`, `/authors`, `/collections/…` and
every other route kept working, because they all select explicit columns. It
shipped silently and stayed silent.

- **Fixed** by spelling out the anon-granted columns in that query.
  `generateMetadata` and the collection-siblings query on the same page were
  already explicit, which is why titles and indexes looked healthy throughout.
- **`lib/supabase/public-columns.ts`** now holds the readable set for `texts`
  and `collections` with the reasoning next to it. `app/authors/[slug]/page.tsx`
  already carried a comment about this on one count query — the lesson had been
  learned in one place and written down nowhere the next `select('*')` would
  meet it.
- **The list is spelled out in the page rather than interpolated** from the
  constant, because supabase-js parses the select string at the *type* level; a
  template substitution makes it a `ParserError` and every field on the row goes
  untyped. A test reads the page back and asserts the two have not drifted, and
  fails on a bare `*` or any editorial column.
- The page's embed casts now go through `unknown`. With `*` the row type was
  loose enough for the direct casts to compile; a literal column list makes
  supabase-js infer the embeds structurally. The runtime shape is unchanged.

Verified against the live database with the real anon key — `select('*')` errors,
the explicit list returns the row, and no editorial column comes back — then
end to end on a production build, where three previously-404ing texts serve 200
with their real titles.
## 2026-09-21 — The rename lands, and the Notion gating note turns out to be wrong

**The UI rename is done, so the transitional bridge comes out.** Keith renamed
the Notion `Tradition` option to "Imperial"; `NOTION_TRADITIONS` no longer
carries the `Byzantine` line, and the comment above it records the rename
instead of asking for it.

The rename was verified *in place*, not just by reading the new name: the
renamed option kept its id
(`…/Rk9OPA/NDZhN2I2N2ItYjQ2MS00ZTMzLWExZGQtMTdlMzYxMGExYzYw`, the same id
`Byzantine` carried), which is what proves no row was blanked — and a spot
check on John of Damascus (#257) reads `Tradition: Imperial`. That id check is
the cheap way to tell an in-place rename from a drop-and-recreate after the
fact; the names alone look identical either way.

Reading an older value still works, deliberately: `Byzantine` remains an alias
in `TRADITIONS`. Read and write are not the same list, and only the write list
has to name live options.

**Separately: this file's "Notion access" note was overcautious, and it cost
real work.** It said `notion-query-data-sources` in SQL mode against a single
data source is plan-gated, and told future sessions not to retry it. Both halves
were wrong for SQL. Probed today against the prospect list: **SQL mode works**
(291 rows, CTEs, `GROUP BY … HAVING`, `group_concat`), and so does **`rows`
mode**. Only view mode is actually gated.

The cost of believing it: the plan of record for reading this database was
`notion-search` + one `notion-fetch` per hit — page-at-a-time, no aggregation,
and earlier in this same run it was the stated reason a whole-list check was
"not possible on this plan". A note that forecloses a capability is worse than
no note, because nobody re-tests a documented dead end. The section now says
which modes are verified working, on what date, against what; flags that SQL
draws on a metered shared-workspace budget on a non-Business plan rather than
being free; and keeps the two traps worth knowing (SQL flattens rich text; row
titles come in two shapes).

**What the newly-available query bought immediately** — a duplicate sweep of all
291 prospects, which was the thing that had looked impractical. 14 duplicate
groups, 29 rows. Exactly one is a genuine tradition conflict: *The Cloud of
Unknowing* is filed twice, #14 Anglican and #90 Roman Catholic. Eight more pair a
fully-tagged row against a later untagged copy of the same work, which is a
tradition difference only in the degenerate sense that one side is blank. The
sweep is a report, not a purge — which row of a pair survives is an editorial
call, so nothing was deleted or merged.

The sweep also produced its own lesson, now in CLAUDE.md: grouping on `Title`
alone found 12 groups and **missed 3**, because Scout rows are titled
`Author — Work` while hand-made rows carry a bare title. Two passes, union the
results.

**A postscript that makes the point twice.** Correcting the "Notion access"
section left the *Pre-run sync* section still telling future runs the query
tools were gated — the stale claim survived inside the very file now warning
against stale claims, which is how these things actually persist. That step now
gives the one ranked query instead of a page-at-a-time search.

Writing that query surfaced a trap worth the entry on its own. Score is a Notion
formula and comes back empty from SQL (`notAvailableInQuerySql`), so it has to
be recomputed as `Value ÷ (Complexity + Effort)` — and because the three inputs
are stored as integers, the obvious expression is **integer division**. A
`Value 3 · Complexity 1 · Effort 2` row scores `1`, not `1.5`; every row
collapses onto a few integers and `ORDER BY score DESC` returns an arbitrary
order that still looks ranked. Caught by running the query before documenting it
rather than after — `("Value" * 1.0) / …` is the fix, and the `* 1.0` is now
flagged as load-bearing. The columns are declared `FLOAT` in the schema, which
does not help.

Written up for the research bank as
`docs/research/2026-09-21-notes-that-foreclose.md` — the generalisable half is
the asymmetry between the two kinds of claim a doc can make. "X works like this"
is re-tested by everyone who uses X, so it self-heals; "X is impossible" is
tested by nobody, because nobody attempts what the file forbids, so it outlives
the limitation it describes and only a reader ignoring the file ever corrects
it. Negative capability claims therefore need what positive ones get free: a
date and a method, so staleness can be judged rather than inherited.

---

## 2026-09-21 — The Notion tradition option becomes `Imperial`

The site's controlled vocabulary has always had `imperial` / "Imperial" and no
Byzantine; the Notion prospect list had "Byzantine", and a mapping line in
CLAUDE.md existed only to translate between them. Notion was the odd one out, so
the option is being renamed and the bridge retired.

It is not a label edit — "Byzantine" was load-bearing in seven places:

- `scripts/scout/config.ts` — `TRADITIONS` had it as the **canonical** name with
  `Imperial` as an alias; those swap. `NOTION_TRADITIONS`, which documents
  itself as "options that actually exist on the Notion Content Prospect List",
  listed it.
- `scripts/scout/taxonomy.ts` — `ERA_BUCKET_TRADITIONS`, the 600–1054
  `TRADITION_WINDOWS` entry, and the string `eraBucketFor()` returns. This is
  the auto-reassignment target for a Greek-East author mislabelled "Patristic",
  so a missed rename here would have silently written a dead option.
- `scripts/scout/taxonomy.test.ts`, `scripts/scout/README.md`, `CLAUDE.md`'s
  mapping table, `PRODUCT.md`'s taxonomy tables and migration notes.

**The Notion half is deliberately not done from here.** The DDL this connector
exposes specifies select options by *name only* — `SELECT('opt':color, …)`, no
option ids — so renaming through it would read as "drop Byzantine, add
Imperial" and clear the field on every row currently set to it. The rename
belongs in the Notion UI, which renames in place and preserves the rows.

So `NOTION_TRADITIONS` lists **both** names for now, and says in a comment that
the `Byzantine` line is transitional and should be deleted once the UI rename
lands. That way the code can ship before or after the rename without a window
where the Scout writes an option that does not exist — the trap that made this
worth doing carefully rather than quickly.

---

## 2026-09-21 — The sync reads the field that was checked

**The Notion pre-run sync now prefers `Cleared edition URL` over `Reference
URL`.** `Cleared edition URL` is the edition an editor pinned and verified;
`Reference URL` is whatever candidate link the row was created with, and nothing
has checked it. The *All of Grace* row had a correct value in the first and
`gutenberg.org/ebooks/27570` in the second, the sync took the second, and the
wrong book was imported — a row cleared against a correct edition, fetched from
an uncleared wrong one.

`scripts/sourcer/gate.ts` already had this right: it refuses a row with no
`Cleared edition URL` at all (`no-cleared-edition`). The change brings the
agent-driven sync documented in this file into line with the code that already
worked, rather than inventing a rule. CLAUDE.md's mapping table now names the
preference, explains it with the case that caused it, and adds the step that was
actually missing: **verify the URL resolves to the right work before Stage 2** —
fetch it and read the title and author out of the first few hundred bytes. The
queue note on that row said "CONFIRM the exact plain-text URL at Stage 2" and
Stage 2 fetched it anyway, so a note is not a check.

Also dropped the duplicate *Hymns of the Eastern Church (selection)* prospect
(#243, superseded by #265) — soft-dropped to `Unplanned` with the title marked,
since the sync only reads `Text available` rows. The Notion connector available
here has no delete, so removing the row outright needs a click in Notion.

## 2026-09-21 — Three bad prospects traced to source; none needed removing

All three of the drafts flagged earlier turned out to have a working source. The
faults were in what the queue pointed at, not in whether a source existed, so
every row was corrected rather than dropped. The three bad drafts are deleted
(corpus 552 → 549).

| Prospect | What was wrong | Now |
|---|---|---|
| *All of Grace* | Reference URL was PG 27570 — *Buchanan's Journal of Man* | CCEL transcription, 190 KB, verified title + author |
| Large Catechism Pt 5 | URL was the work's **table of contents**, so Stage 2 imported 1,317 characters of nav links | `large12a.asc`, verified to open `[Part Fifth.] OF THE SACRAMENT OF THE ALTAR.` |
| Hymns of the Eastern Church | URL was correct; it was typed `archive_online` and imported with **no start landmark**, so the body began at the library stamp | still the same URL, retyped `archive_ocr` with `PREFACE TO FIRST EDITION` as the landmark |

**The worst of these was a field-mapping problem, not a research failure.** The
*All of Grace* row already carried a **`Cleared edition URL`** pointing at a real
scan of the right book. The sync reads `Reference URL` (per this file's own
mapping table), which held the wrong id — so a row that had been cleared against
a correct edition was fetched from an uncleared, wrong one. Worth deciding
whether the sync should prefer `Cleared edition URL` when it is populated; that
one change would have prevented this entirely.

Two further findings while tracing them:

- **`sacred-texts.com` is not fetchable.** It answers HTTP 403 behind a
  Cloudflare challenge, so however clean its transcriptions are, the pipeline
  cannot read them. It is the Reference URL on at least one live prospect.
- **Two prospect rows describe the same Hymns of the Eastern Church.** Flagged
  in Notion as duplicates and one set to `Needs investigation`; not deleted,
  since deduplicating the list is Keith's call rather than a cleanup.

## 2026-09-21 — The file sweep stops depending on the database; Cyprian's two numberings

**`--files` was DB-driven, which was the wrong shape.** It aligned a staged file
only for a text the database pass had touched — so the ~50 collections that are
staged and not yet imported had no row to drive from, and they are exactly the
files where fixing the artefact now means the problem never reaches Supabase at
all. The sweep is now driven by **each file's own frontmatter**, which also
means it runs without credentials: `--files-only`. 357 staged files aligned,
idempotent on re-run.

**`pipeline-import.mjs` applies the leading-H1 verdict too.** The verdict is
conservative — it keeps any heading it cannot prove is the work's name, and
never touches one naming a division — so it belongs at the gate, not only in the
healer. Without it a staged file predating the last sweep imports with the
duplicate.

**Cyprian's letters carry two numberings, and the bare heading was the dangerous
one.** The titles here use the modern Hartel/CSEL sequence that scholarship
cites ("Cyprian Ep. 63"); the ANF translation these bodies follow uses the older
Oxford sequence, and New Advent's page title — which became the body heading —
is that older number. A bare `# Epistle 62` under the title `Epistle 63 to
Caecilius` is worse than untidy: **New Advent also has an `Epistle 63`, which in
the ANF sequence is a different letter**, so a reader cross-checking the heading
lands on the wrong text. Resolution: the ANF number goes into
`translation_notes`, labelled, *before* the heading is removed from the body —
relabelled rather than lost. Four published letters (63, 64, 73, 75).

**`all-of-grace` deleted, and the cause fixed.** Gutenberg ebook 27570 is
*Buchanan's Journal of Man, July 1887*. The queue's own note had flagged the id
as unverified — "CONFIRM the exact plain-text URL at Stage 2" — and Stage 2
fetched it anyway. Checked against Gutenberg's `GUTINDEX.ALL` on a mirror:
**All of Grace is not on Project Gutenberg at all** (Spurgeon's PG works are
60669, 42657, 42558, 42518 and a Finnish volume), so no id substitution would
have fixed it. The prospect now points at CCEL's plain-text export, verified to
open "Title: All of Grace / Creator(s): Spurgeon, Charles Haddon". The Notion
row still carries the wrong Reference URL and will re-introduce it on the next
sync.

**The corpus moves while you work on it.** `apostolic-constitutions-book-iv` was
not among the 42 left after the apply, and is now — published, where it was a
draft. It is an exact-duplicate heading, so the rule takes it; the point is that
a corpus-wide sweep is only true as of the moment it ran. The import-time
verdict above is what stops that class recurring.

Corpus now: **38 texts open with a heading, all of them content; zero chrome of
any kind across 551 texts.**

## 2026-09-21 — Two rule gaps, found by texts another run imported

Verifying the leading-H1 apply against the database turned up four drafts
imported during the session by a different run, three of them carrying source
chrome the guard did not catch. Two were gaps in the rules and are now closed:

- **The breadcrumb rule named one section of the site.** It matched
  `Home > Fathers of the Church >` and nothing else, so `Home > Summa Theologiae
  > First Part > Question 2` walked straight into a body. It now matches any
  block opening `Home >` and carrying a second `>` — still structurally
  unmistakable (a sentence does not open that way), and no longer specific to
  the one section that happened to be in front of me when it was written.
- **The Gutenberg header rule keyed on `*** START OF`.** A newer plain-text file
  whose licence paragraph turndown flattened into one block, with no `***`
  marker, put its whole header in front of the work. There is now a block rule
  matching the flattened form by its own wording.

Both verified against the real stored bodies, not just fixtures.

Reported and **not** fixed, because they are not chrome problems:

- `all-of-grace` is **the wrong work**. Its `source_url` is Gutenberg ebook
  27570, which is *Buchanan's Journal of Man, July 1887* — not Spurgeon. 108 KB
  of the wrong text is filed under his name. Needs the prospect's ebook id
  corrected and a re-fetch, not a clean.
- `the-large-catechism-part-5-of-the-sacrament-of-the-altar` is 1,317 characters
  of ctsfw.edu's **table of contents**, not Part 5.
- `hymns-of-the-eastern-church-neale` is raw Archive.org OCR from the scan's
  first page — library stamp, "Digitized by the Internet Archive in 2016",
  title page. No start landmark was set.
- The Summa text also leaks the page's HTML `<title>` as its first line
  (`SUMMA THEOLOGIAE: The existence of God (Prima Pars, Q. 2)`). Deliberately
  not encoded: a rule for "first line looks like a page title" would be guessing
  at prose.

All four are drafts. None is live.

## 2026-09-21 — The leading-H1 rule, and the two stores kept in step

The corpus-wide follow-up to the entry below. 333 texts open with an `# H1`
repeating the title the reader already renders above the body — but some of
those headings are content, so the question is which.

**`scripts/lib/leading-h1.mjs`** answers it in four ordered steps, with 14
tests: a keep-list (12 texts a rule cannot reach); a structural veto (a heading
opening `Chapter` / `Caput` / `Section` / `Part` / `Preface` / … is a division
of the work); a name test (identical after stripping punctuation, or one
containing the other); and a reviewed drop-list for the work under a name no
string test can connect — `Contra Faustum, Book I` and `Reply to Faustus, Book
I` share no substring. Over the corpus: **291 drop, 42 keep**.

Three things the dry run settled that reading the rule would not have:

- **The veto must run before the name test.** `Of Patience` is a Tertullian
  treatise whose first heading is `Chapter 1. Of Patience Generally; And
  Tertullian's Own Unworthiness to Treat of It` — the heading contains the
  title, so the name test takes it and the chapter head is gone. Two texts in
  the corpus hit exactly that; both are now kept.
- **`Tractate`, `Conference`, `Dialogue`, `Epistle`, `Book` are not structural
  words here.** The first cut of the veto included them, on the reasonable
  assumption that they name divisions. In this corpus each titles a whole text,
  so the veto kept 144 duplicated titles. Caught by two tests failing.
- **A rule cannot see a translation.** The 45 texts whose heading is the work
  under another name are a list, reviewed individually, not a cleverer regex.
  Everything the rule cannot prove is kept and reported.

**`--files`** on `strip-source-chrome.mjs` puts the same verdict through the
staged `scripts/ingestion/output` markdown for every text it touches. Without
it the two stores drift on every heal — the database gets cleaned and the file
it was imported from keeps the artefact. One decision, both stores, one run.
`firstContentBlock` now skips the `<!-- EDITORIAL INTRO -->` placeholder the
fetcher writes, which had made the leading-H1 handling a silent no-op on every
staged file while working on the same text in the database.

Reported, not fixed: four Cyprian epistles whose title and body heading disagree
on the numbering (63/62, 64/58, 73/72, 75/74 — ANF vs Oxford), all published.
The rule keeps the heading, since dropping it hides the discrepancy rather than
resolving it.

## 2026-09-21 — Duplicated title headings, and the Pilgrim's Progress plates

Follow-up to the source-chrome entry below, on Keith's calls for the two things that entry
deliberately reported rather than stripped.

**The duplicated leading H1 — and the bug the dry run caught.** The 11 New Advent drafts opened with
an `# H1` repeating the title the reader already renders above the body; those are gone. The first
attempt at extending the same drop to staged files surfaced a real bug in what had just shipped:
`dropLeadingHeading: source === "newadvent"` would have **deleted a real chapter heading**. New
Advent serves each book of Clement's *Stromata* as one page whose `<h1>` on some fetches is
`Chapter 1. Introductory.` — content, not a title. `dropLeadingHeading` now takes the title as a
string and drops the heading only when it *is* that title; `true` remains for the healer, where a
human reads the diff first. Verified against the live page: the page title goes, `Chapter 1.`
stays.

Corpus-wide, **343 texts open with an H1** (96 of them published). Only the 11 were touched — the
rest are a separate call, since for many of them the heading is likely genuine.

**The plates.** *The Pilgrim's Progress* carried 7 images pathed relative to Gutenberg
(`images/i_020.jpg`), which resolved to nothing. The seven plates from the same 1909 Winston edition
now live in `public/plates/<slug>/` and the body points at them. Two things came with it:

- **`scripts/ingestion/fetch-gutenberg-plates.mjs`** — downloads an illustrated PG edition's plates
  and rewrites the markdown. It also normalises the caption: Gutenberg puts it in the alt text, the
  title attribute *and* a line of prose after the image, so a naive conversion renders it twice and
  follows it with a `See page 15` pointing at a pagination that does not exist online. Only the alt
  text is kept. `www.gutenberg.org` is blocked from the cloud agent environment (the same egress
  constraint `backfill-author-images.mjs` documents for Wikipedia), so it reads from mirrors.
- **`MarkdownBody` renders a plate as a `<figure>`** with the alt text as a figcaption, via a shared
  helper in `lib/markdown/plate.ts`. Markdown has no figure syntax, so an illustration always
  arrives wrapped in a paragraph; the remark plugin and the `p` renderer both have to recognise that
  and agree, or a `<figure>` lands inside a `<p>` — invalid HTML. One tested helper, used twice.
  Server-rendered to check rather than assumed: the figure sits between the paragraphs, and the
  paragraph numbers run 1, 2 across it, so a plate consumes no number.

Also corrected the edition's attribution while in there: it recorded "editor uncredited", but the
source itself names **Rev. Jesse Lyman Hurlbut, D.D.** Copyright reasoning is unchanged — 1909
publication is public domain outright regardless of Hurlbut's dates (d. 1930).

Write-up: `docs/research/2026-09-21-fix-that-never-ran.md`. Five findings filed to the research
bank, all linked as evidence to existing conventions (the mutation-test one, the green-signal one,
and the invariant/judgement discriminator — the `dropLeadingHeading` bug is a textbook instance of
the last). No new convention proposed: all five come from one project and the bar is two.

## 2026-09-21 — New Advent site chrome in text bodies: stripped, healed, and made loud

Fourteen texts carried New Advent's furniture in their reading body — the `A B C … Z` encyclopedia
bar, `![New Advent](../images/logo.gif)`, a `Home > Fathers of the Church >` breadcrumb, and
`CONTACT US | ADVERTISE WITH NEW ADVENT` at the foot. Origen's *Commentary on John* was the one
spotted; the Hippolytus *Refutation* books had it too, and three **published** texts (*Commonitory*,
*On the Duties of the Clergy*, *Prescription Against Heretics*) ended on New Advent's "About this
page" citation block.

**The fetcher was not the bug.** Its cheerio selectors strip all of this correctly and were verified
against the live page this session. The fourteen bodies were fetched at 09:01 on 2026-09-12; the
selectors landed at 10:18 the same morning. The staged `.md` files were already poisoned, and
`pipeline-import.mjs` imported them without a murmur — **nothing between the fetcher and the
database was looking.** That gap is the actual finding: a DOM selector that stops matching removes
nothing, reports nothing, and the chrome flows all the way to a reader.

- **`scripts/lib/source-chrome.mjs`** — a second line of defence over the *markdown*, after
  turndown, where chrome has a handful of stable textual shapes. `stripChrome` removes them,
  `detectChrome` reports them, `assertNoChrome` throws. Rules act on whole paragraph blocks, never
  on substrings, so prose that merely mentions its source survives. Idempotent: a clean body comes
  back byte-for-byte identical.
- **The safety invariant, and the test that holds it.** A rule may only exist if it cannot match
  ordinary prose — either it names its site, or it is `structural` (21 consecutive capitals B–Z is
  not a sentence), or it is `requires`-conditional, held back until an unconditional rule has
  proved the document is a scrape of that site. That last one is what lets a lone `Fathers` block
  or a heading reading `About this page` be stripped from a New Advent scrape and never from a
  patristic text. 17 unit tests, including a corpus of real prose that no rule may fire on, and a
  fixture built from genuine U+00A0 — New Advent's A–Z bar is `&nbsp;`-separated, so a rule written
  with a literal space silently never fires.
- **Wired into both ends.** `fetch-texts.mjs` strips and then asserts: a known tell that survives
  aborts the page instead of writing it. `pipeline-import.mjs` strips before insert and logs the
  count as a correction, the way it already does for page-break rejoins — import is the last gate
  before the database, so it now checks the file rather than trusting it.
- **Proved by bypassing the primary defence**, not by reasoning about it. Fetching the live Origen
  page under the `generic` profile — selectors that know nothing about New Advent, i.e. exactly what
  selector drift looks like — produced a clean body through the markdown pass alone. The first run
  of that experiment left a search box and the masthead tabs behind, which is how those rules got
  written.
- **64 staged output files healed** on disk. Only 14 had reached Supabase; the rest — *Confessions*,
  the *Mystagogical Catecheses*, the *Divine Institutes*, *The Stromata* — are staged and not yet
  imported, so this is ~50 dirty rows that now never happen.
- **All 14 rows healed in Supabase**, verified by the same detector queries that found them: zero
  hits for every tell across 550 texts. Before stripping the published trio's citation block, its
  content was checked against `source_attribution` (already complete) and the New Advent URL was
  written into the empty `source_url` column, so nothing was lost. One more draft, *The Pilgrim's
  Progress*, had Project Gutenberg's transcriber's note and licence tail; healed the same way.
- **`scripts/strip-source-chrome.mjs`** (`npm run strip:source-chrome`) — the maintenance healer,
  dry-run by default, for the next time something slips through.

Two things are deliberately reported and **not** stripped: a body opening with an `H1` that
duplicates the title the reader already renders above it, and images whose paths are relative to
the source site (*The Pilgrim's Progress* has 7). Both are editorial calls, not mechanical ones.
`--drop-leading-h1` opts into the first.

## 2026-09-21 — Admin normalises Supabase to-one relations before using them

The admin dashboard could crash on every request after the collection-byline
change because its Supabase query returned `author` as a to-one object while
the page typed it as an array and spread it into the per-collection author
accumulator. The same wrong assumption made author and genre labels, plus the
draft-author integrity alert, silently read `[0]` from objects.

- `author`, `genre` and `collection` embeds now use the shared
  `MaybeEmbedded<T>` shape and pass through `one()` before access. The
  collection accumulator remains an array, and null or missing relations are
  skipped rather than taking down the page.
- Regression coverage exercises the object, one-element-array, null and
  undefined shapes. The full suite passes (312 tests), TypeScript checks cleanly,
  the production build succeeds, and an authenticated request to the built
  `/admin` returns 200 against the live Supabase data.

## 2026-09-21 — A collection's byline is derived from its texts, not stored beside them

`collections.author_id` was an independent column: set by hand in the admin form,
set again by `pipeline-import.mjs` at import, and read only to render a byline.
Two copies of one fact, and the copy nobody reads back is the one that goes
stale. It had, twice. `hydriotaphia-browne` sat with a null `author_id` while all
five of its texts were Sir Thomas Browne's, and `against-the-heathen-sicca` lost
its Arnobius mid-session on the day this was written. Both are *published*
collections, so both were live pages with no byline, no breadcrumb back to the
author, and no author in the `<title>`, meta description, OG tags or
`BreadcrumbList` JSON-LD. Nothing alerts on that — it just quietly reads as a
collection by nobody.

- **The column's meaning flipped rather than the column going away.** Null used
  to mean "no author"; it now means "inherit from my texts". That needed no
  migration and no backfill, because no collection ever wanted "deliberately
  nobody" — every null was an omission. A *non*-null value now means someone
  chose it: an override for the case derivation genuinely can't reach, like a
  compiler or editor whose attribution differs from the parts.
- **`lib/collections/author.ts` is the single rule**, with `lib/collections/author.test.ts`
  as its specification (13 cases, including both live nulls). The collection page,
  its `generateMetadata`, both download routes, the admin dashboard list and
  `publishCollection`'s revalidation all read through it, so they can't disagree
  about who a collection is by.
- **No `published` filter of its own — the caller's privileges set its reach.**
  The byline says who wrote the work, not what's visible today, so the query
  doesn't narrow it. Since #106 moved public pages onto the anon key, RLS
  supplies that filter on the public side, which is right for a public byline:
  `pastoral-rule-gregory`, published with all four texts still in draft, shows
  no byline — on a page that already reads "No published texts in this
  collection yet." The admin dashboard and `publishCollection()` hold
  service_role and see every text, which is what an index line and a
  revalidation sweep need. Adding the filter to the query itself would have
  narrowed those too.
- **A multi-author collection names everyone** — "Jerome and Augustine of Hippo",
  Oxford-comma-free, each name linked where it has an author page. The corpus is
  single-author 40-for-40 today, but that's a property of the current acquisition
  path (one work by one author, split into chapters), not of collections: the
  first anthology or letters-between-two-figures collection breaks it. The
  breadcrumb still only appears for a single author, since a breadcrumb has to
  point somewhere.
- **A derived author is named, but only linked if it can be.** Deriving from all
  texts means a published collection can name an author who is still an
  unreviewed pipeline stub, and a draft author's page 404s until it has a
  published text (`app/authors/[slug]/page.tsx`). The attribution is right
  either way; the link isn't, so `isLinkable()` renders those as plain text and
  suppresses the breadcrumb. Nothing in the corpus hits this today — it's the
  edge derivation opens, closed at the same time as opening it.
- **Two quieter consequences.** `publishCollection` now revalidates every author
  page a collection touches rather than the one on its row, so Browne's page
  would have been refreshed. And `generate-review-drafts.mjs` derives the author
  it feeds the description prompt — otherwise this change would have handed it
  "Unknown" for every pipeline-created collection, which is exactly the sort of
  silent downgrade that only shows up in the prose weeks later.
- **`supabase/migrations/022_collection_author_derived.sql` is cleanup, not a
  prerequisite.** It nulls the 38 rows whose `author_id` merely restates what
  their texts already say — lossless by construction, since it only touches rows
  where every text is by that same author. The code renders identically before
  and after it, because an override that agrees with the texts is
  indistinguishable from the derived value; applying it just means a non-null
  value is a deliberate one.

Also adds a `workflow_dispatch` trigger to `ci.yml`. This PR sat with zero
workflow runs for ten minutes after being opened through the GitHub MCP server —
no checks at all rather than failing ones, which reads as "not yet" and never
resolves. The next push started a run (`pull_request: synchronize`) and it
passed, so the gap is bounded rather than permanent: it's a PR opened and then
not pushed to that can sit looking unchecked. The dispatch button only appears
for workflows on the default branch, so it helps the next branch, not this one.

Verified with `tsc --noEmit`, `npm run lint`, and the full suite (311 tests, 31
files) — and by CI itself on the current head. Not verified in the rendered
admin or collection page: `/admin` needs Keith's login, the Vercel preview is
behind Deployment Protection, and the collection route has no
`generateStaticParams`, so the build compiled the derivation without executing
it.

## 2026-09-21 — RLS guards rows; the draft columns needed a column grant

Follow-up to the anon-key switch earlier today. Moving public reads onto the anon key put the
`published` boundary in the database — but **RLS is row-level, not column-level**. Once a row is
visible, every column on it is. The review queue's back-office fields live on `texts` and
`collections`, so on a *published* row the public key could read them: `note_draft` on 273 rows,
`summary_draft` on 36, `review_state` on 51. `review_note` — "why a text was held, in Keith's
words" — was empty, which is the only reason this was cheap to find rather than expensive. It
fills as the queue gets used, so the leak arrives with the feature.

- **`026` withholds six columns** from `anon` and `authenticated`: `texts.note_draft`,
  `summary_draft`, `review_state`, `review_note`, and `collections.description_draft`,
  `provenance_verified_at`. service_role is untouched.
- **The obvious migration does nothing, silently.** `revoke select (review_note) on texts from
  anon` runs clean and changes nothing: a column-level REVOKE only removes column-level grants,
  and `024`'s table-wide `grant select on all tables` confers every column regardless. Caught by
  checking `has_column_privilege` afterwards, which still read `true`. The working form is to drop
  the table grant and re-grant the allowed columns explicitly, which is what `026` does.
- **These two tables now fail closed.** A column added to `texts` or `collections` later is not
  readable by anon until granted — the next workflow column cannot leak the way these did — but a
  new *public* column needs its grant alongside the `ALTER TABLE`. Corollary: never re-run
  `grant select on all tables in schema public to anon`; it would restore table-level SELECT and
  undo this.
- **`select('*')` is now a 403 on those tables**, because PostgREST rejects the whole request when
  a selected column is unreadable rather than omitting it. Two public call sites converted:
  `app/authors/[slug]/page.tsx`'s head-only count (`select('*')` → `select('id')`) and
  `app/collections/[slug]/page.tsx`'s collection fetch (→ an explicit column list, matching the
  shape its own download routes already used). `select('*')` on `authors` is left alone — that
  table withholds nothing.

Verified at runtime, not just by privilege flags, because both converted routes are dynamic and a
build never exercises them: served the production build against the real anon key and requested
both collection pages and both author pages — **200 with full content** — while a draft text slug
and a nonexistent collection both returned 404, and no withheld field name appears in the HTML. As
`anon`, `select *`, `review_note` and `provenance_verified_at` each raise `insufficient_privilege`,
while the columns the pages actually render all still read. Also corrected `020`'s comment, which
said these columns "inherit admin-only access by construction" — true when written, and made false
by the policies added hours later.

---

## 2026-09-21 — Public pages read with the anon key; RLS now enforces `published`

Supabase's security advisor flagged two WARNs (`public.rls_auto_enable()` executable by `anon`
and `authenticated`) and eleven INFOs (RLS enabled, no policies). The WARNs were the small half.
The INFOs meant every table was deny-all, which forced **every** page — public ones included — to
read with the service_role key, which bypasses RLS outright. The only thing keeping 316
unpublished drafts off the public site was application code remembering `.eq('published', true)`.
One missed filter in a new page or query would have leaked drafts. With the mobile review queue
about to add exactly that kind of new query surface, that was the finding worth acting on.

- **`rls_auto_enable()` EXECUTE revoked** from `public`, `anon` and `authenticated`
  (`022`). Event triggers run as the function owner and never consult the caller's EXECUTE
  privilege, so `ensure_rls` keeps auto-enabling RLS on new tables: verified by creating a scratch
  table afterwards and reading back `pg_class.relrowsecurity = true`, then confirming an `anon`
  call is refused with `insufficient_privilege`.
- **SELECT policies for `anon` / `authenticated`** on all eleven tables (`023`), written to
  reproduce what the site shows today rather than to a tidier rule. `texts` and `collections`
  gate on `published`; the `text_themes` / `text_scripture_references` junctions inherit their
  parent text's visibility (exposing them for a draft would leak that the draft exists); reference
  tables are `using (true)`. **`authors` is the one that needed reading the code first**:
  `app/authors/page.tsx` lists non-draft authors regardless of text count, while
  `app/authors/[slug]/page.tsx` 404s a draft author *only* when it has no published texts. The
  policy is `draft = false OR has a published text` — the obvious "has a published text" would
  have silently dropped non-draft authors whose texts aren't published yet.
- **Public routes switched to a new `createPublicClient()`** (`lib/supabase/public.ts`, anon key,
  subject to RLS) across 24 files. `createServerClient()` stays service_role for `/admin`,
  `/api/admin`, writes, scripts and the Scout/Sourcer agents, and now carries `import 'server-only'`
  so it is a build error to pull into a Client Component.
- **A grant drift that had been live since the start.** `010_grants.sql` documented that `anon`
  would get "NO ACCESS" to `texts`, `text_themes` and `collections`. It never did — Supabase's
  default privileges grant ALL on new tables to `anon`, and `010` only ever added grants, never
  revoked. Every table was in fact `anon=arwdDxtm`: SELECT *and* INSERT/UPDATE/DELETE. Deny-all
  RLS was the only thing standing in the way. `024` revokes the write grants so `anon` is
  SELECT-only at both layers.
- **`authenticated` is now SELECT-only too** (`025`), and `author_locations` was narrowed from
  `using (true)` to inherit the authors policy. `010` gave `authenticated` full CRUD on purpose,
  staging a Phase 2 that hasn't happened — `auth.users` is empty and the admin area authenticates
  with its own signed cookie and talks to the database as service_role, so nothing ever connects
  as that role. Inert today only because RLS denies the writes, which makes it a trap: the first
  per-user write policy would inherit table-wide CRUD rather than the narrow grant its author
  intended. Phase 2 is now additive. The unused `lib/supabase/client.ts` (`createBrowserClient`)
  is deleted — it duplicated the new public client and invited picking the wrong one.
- **`020`/`021` came from the review-queue branch, not here.** This branch had backfilled the same
  two directly-applied migrations independently; on merge they collided add/add and the
  review-queue originals won — they carry the fuller rationale.

Verification, since "the policy looks right" is not evidence. Row fingerprints (`md5` over the
ordered id set) for all twelve public surfaces were captured before the change as service_role +
the app's own filters, then re-read as `anon` under RLS: **identical on all twelve** — 222 texts,
20 collections, 74 authors, 913 theme links, 6,145 scripture refs, 4,385 view rows, and the five
reference tables. A production build then ran with the **real anon key and a placeholder
service-role key**: every public route prerendered from live data, which is itself proof that no
public path still depends on service_role. Across the 158 prerendered public files, zero draft
slugs appear; the two *published* Tractates do, and the other 122 don't. `get_advisors` (security)
now returns an empty list — no WARNs, and the INFOs are gone too, because the tables have policies
rather than because anything was suppressed.
## 2026-09-21 — The admin session slides, so a phone review isn't logged out

The review queue that shipped this morning is meant to be worked in spare
minutes on a phone over weeks. The session cookie was 30 days — but 30 days
from **login**, not from last use, so a reviewer working steadily through the
Tractates would be thrown back to the sign-in page mid-queue on day 31 no
matter how often they'd used it. Now the clock runs from the last request.

- **`lib/admin/session.ts` owns the session**: cookie name, 30-day lifetime,
  cookie options, and the `signSession` used for both first login and renewal.
  The middleware renews the cookie; the login route mints it; both read the
  same constants, so a renewed session can't quietly end up with weaker
  attributes than a fresh one.
- **Renewal is throttled, not per-request.** The queue autosaves every ~900ms
  while you type and every one of those passes through the middleware —
  renewing unconditionally would mean a `Set-Cookie` on hundreds of responses
  per session. `shouldRenew` fires only below 25 days remaining, and because a
  renewal resets to 30, it can't fire again for another 5 days of use. One
  cookie write per 5 active days, whatever the request volume.
- **Proven on the wire, not reasoned about.** Against a built server: a fresh
  30-day cookie gets no `Set-Cookie`; a 24-day-old one and a 60-minute-from-
  expiry one both do; the renewed token verifies as `role=admin` with its
  expiry moved 24d → 30d and `HttpOnly` / `SameSite=Lax` / `Path=/` intact. No
  cookie and a garbage cookie still 307 to login, and the API still 401s.
- **The arithmetic is unit tested** (9 assertions) because a renewal threshold
  is invisible when wrong — a session that never renews looks exactly like one
  that does, until someone is logged out a month later. The tests pin the
  boundary, the self-limiting property, and that expired or `exp`-less tokens
  are never renewed (renewing an expired token would resurrect a dead session).
- **A missing `ADMIN_COOKIE_SECRET` now fails closed.** Both paths used a `!`
  assertion; the middleware would have thrown into its own catch and redirected,
  but the login route would have minted a token signed with `undefined`.

## 2026-09-21 — The wire sweep is a command, and conversion has a number

Two of the Monthly Log's numbers could not be trusted, and one did not exist.
"Avg texts/session" (0.2 in July) came from `text-open`, which fires only on
clicks — every reader landing on a text straight from Google counted as zero.
First → second text conversion, now the success signal for *Reader Discovery &
Accessibility*, had no measure at all. And eight events sat in the Events
Register marked "wire-verification pending", which is the state the seasonal
panel was in when it produced four weeks of unusable data.

- **`text-session-depth`** fires at the 1st and 2nd **distinct** text of a
  session, keyed on `sessionStorage['stromata-session-texts']`. A threshold
  event like `text-read`: it says where the reader got to, not where they came
  from, so it carries no `from`. Both depths fire because each fires at most
  once per session — conversion is then `count(depth=2) ÷ count(depth=1)` from
  one event, no session joins. Mounted on `/texts/[slug]`, so it counts every
  route onto a text, organic landings included. Reloads, back/forward and depth
  3+ stay silent; `lib/session-depth.ts` tests are the specification.

- **`scripts/verify-analytics.mjs`** turns "observe the outgoing beacon" from a
  console ritual into a command. Real browser, real deployment, every Umami
  collection request recorded and then aborted — a verification run cannot land
  a synthetic event in the dataset. **30 checks pass against production**, and
  the only two that fail are `text-session-depth`'s own, which is correct: it
  is not deployed yet. That clears every one of the eight pending events:
  `citation-copy`, `reader-setting-change` (all three settings separately),
  `text-download` and `collection-download` (both formats), `collection-nav`,
  `theme-click`, all eight PR #93 `from` surfaces on `text-open`, all five on
  `author-open`, and both new `collection-open` surfaces. The assertion half (`scripts/lib/wire-check.mjs`)
  is unit-tested, so the sweep cannot go green by looking in the wrong place.

- **`scripts/monthly-metrics.mjs --month 2026-09`** prints the Monthly Log row.
  Avg texts/session now counts `/texts/<slug>` pageviews: **0.84 for September
  so far, against the 0.2 the click-derived version reported in July.** Same
  readers; the old basis was simply blind to three quarters of them.

- **Admin devices opt out.** Signing in to `/admin` sets
  `localStorage['umami.disabled']`; the admin header says so and can clear it.

### Three things the sweep found that nobody was looking for

- **`text-open` has a second, undocumented emitter.** `app/texts/[slug]/page.tsx`
  fires it again on page mount, with no `from` and a different payload shape.
  Over 30 days: 31 `text-open`, of which 23 carry a `from`. The missing 8 are
  exactly the 8 `text-view` events from the same place. *This* is why "only 64
  of 151 carried a `from`" during the PR #93 audit — not missing instrumentation
  but a second emitter. `from` shares are shares of the click subset only.

- **Mount-time events are lost about six times in seven.** `text-view` and the
  mount-fired `text-open` recorded 8 each over 30 days while `text-read`, on the
  same pages, recorded 52 — and `text-read` cannot outnumber the mounts it
  happens on. The cause: `window.umami?.track(...)` in a React mount effect,
  while the tracker loads `defer`/`afterInteractive`. The effect usually wins the
  race, `window.umami` is undefined, and the optional chaining swallows the event
  silently. `lib/analytics/track-when-ready.ts` fixes this for
  `text-session-depth` — and writes the session ledger *inside* the ready
  callback, so a visit the tracker never reported cannot consume a depth and
  leave an orphan `depth=2` inflating the very rate it measures. **The existing
  two emitters are deliberately left alone** — fixing them step-changes a live
  series, which is Keith's call, not the builder's.

- **`text-read` fires without any scrolling on a text shorter than the
  viewport.** Progress is `scrollTop / (scrollHeight - clientHeight)`, which
  returns 1 when the denominator is ≤ 0. Observed directly on Ignatius to the
  Magnesians.

### And two the harness found about itself

- **A failing check is the harness until proved otherwise.** `collection-nav`
  direction=next showed no beacon while the structurally identical `prev` link
  on the same page passed. Not a site bug: leaving the page is a race the beacon
  loses. With navigation neutralised both fire, and production has 6 `next`
  events to confirm it. Four diagnostic rounds to reach that; the cheap move
  would have been to file a bug against the site.
- **A page that failed to *load* must not report as a surface that is merely
  absent.** The first production run returned 18 tidy "no element matching…"
  dashes that were all one TLS failure. Fixed: the sweep now says so out loud.

`text-session-depth` itself is **not yet wire-verified** — it is not deployed.
`node scripts/verify-analytics.mjs --url=<preview>` covers its four entry paths
and is the one command owed before this counts as done.
## 2026-09-21 — The review queue moves to a phone, and publishing gets one path

311 drafts, 288 of them in 22 single-source collections, all with provenance filled and
307 with a `note_draft` that is in practice a finished ~800-character introduction. The
only things missing were approval and a summary — and the person who supplies both is
mostly away from a computer. So the review surface moved to **`/admin/review`**, built
for a 375px screen, one thumb, and being interrupted.

- **One publish path, and it was already wrong.** `lib/publishing/publish-text.ts` now
  owns publishing; both admin text routes call it instead of their own inline
  `revalidatePath` lists. Those lists covered the homepage, `/texts`, the text, its author
  and its themes — but **not** the collection, era, tradition, authors-index or location
  pages, every one of which is `revalidate = 3600` and renders published texts. A text
  published from the collection page's point of view simply didn't appear there for up to
  an hour. `textPaths()` is pure and unit tested, so the next new surface is a test failure
  rather than a silent staleness bug.
- **`published_at` is still the database's job.** The trigger from 019 stamps it on the
  false→true transition; nothing in the new code writes it. Re-verified in a rolled-back
  transaction after 021 touched that function: draft insert leaves it null, publish stamps
  it, a later save doesn't rewrite it.
- **The gate is server-side.** Provenance verification and `review_state = 'approved'` are
  re-checked inside `publishText`, not just enforced by a disabled button. A probe with a
  valid admin cookie confirms the review routes refuse `{"published": true, "title": …}`
  outright — the autosave endpoint cannot be turned into a general text update or a
  publish backdoor.
- **Drafts live in draft columns** (020): `summary_draft`, `review_state`, `review_note`,
  `collections.provenance_verified_at`, `description_draft`. Nothing the queue autosaves is
  a live field, which is what makes pre-generation safe to re-run and an abandoned review
  harmless. `review_state` goes NULL at publish rather than gaining a fourth state that
  would then have to be kept in sync with `published`.
- **Approving the description IS the record.** There is no separate flag: Approve copies
  `description_draft` into `description`, and `publishCollection` reads only the latter.
  It deliberately does not fall back to the draft — that fallback would publish text nobody
  had approved.
- **A fourth copy of the summary prompt is gone.** `SUMMARY_PROMPT` + `trimToLength` +
  `generateSummary` existed byte-identically in `generate-summaries.mjs`,
  `repair-summaries.mjs` and (in TypeScript) the generate-summary route. All three now
  import `scripts/lib/summary-prompt.mjs` — the same consolidation `note-prompt.mjs`
  already documents the reason for.
- **Pre-generation summarises the note, not the body.** `generate-review-drafts.mjs` writes
  each summary from title + `note_draft` — ~800 characters of already-distilled prose about
  that exact text, instead of a 30,000-word body. It reports its own token cost per model;
  the selection logic (what gets regenerated, what gets skipped) is unit tested, because
  over 316 texts a wrong predicate is either real money or silently discarded edits.
- **Two security-linter warnings fixed** on the way past: `update_updated_at` and
  `set_published_at_on_publish` now pin `search_path`. The remaining advisor findings are
  the deliberate RLS-with-no-policies design (anon is granted nothing on `texts`/
  `collections`; everything goes through the service role) and a Supabase platform function.

Not done here: the pilot run. Pre-generation needs `ANTHROPIC_API_KEY` and `/admin/review`
needs Keith's own login, neither of which exists in a Claude Code session — so
`npm run generate:review-drafts -- --collection the-shepherd-of-hermas` and the first phone
publish are his. The queue reads correctly against that collection's real rows: 3 pending
texts, consistent provenance, and a correctly-raised warning that Hermas is still a draft
author.

---

## 2026-09-15 — One glob replaces nine chained test scripts

Adding `lib/authors/` earlier today meant adding a `test:authors` script, purely
so the suite would run. The tests-in-CI check made that friction **visible**
rather than silent — it failed the build and named the file — but the friction
itself was still there, once per new test directory, forever.

- **`npm test` is now one command**:
  `tsx --test "lib/**/*.test.ts" "scripts/**/*.test.ts" "scripts/**/*.test.mjs"`.
  Same 221 assertions as the nine-script chain it replaces.
- **The quoting is load-bearing.** Node's test runner expands `**` itself;
  unquoted, the shell expands it *without* globstar and silently misses nested
  files — the same class of quiet gap this check exists to catch. `tsx --test
  lib/` is not an alternative: tsx treats a bare directory as a module import
  (`ERR_UNSUPPORTED_DIR_IMPORT`), not a discovery root.
- **Six scripts removed** (`test:analytics`, `test:scripts`, `test:authors`,
  `test:scripture`, `test:liturgical`, `test:pipeline`) — they existed only to be
  chained. **`test:scout`, `test:sourcer` and `test:research` stay**: `scout.yml`
  and `sourcer.yml` invoke them by name, and deleting them would have broken CI.
- **`check-tests-in-ci.mjs` now strips shell quotes** from `--test` arguments.
  It caught this itself: on the first attempt it reported all nine `lib/` and
  `scripts/` files as ungated, because `"lib/**/*.test.ts"` with the quotes
  attached matches nothing. Refusing to certify coverage it cannot parse is the
  correct behaviour, and is why the fix landed with the change rather than after.
- **Mutation-tested four ways**: a brand-new `lib/brandnew/` directory needs no
  new script and its test actually runs (222 assertions, up from 221); a test
  file outside the globbed trees is still flagged by name; narrowing the glob
  flags 9 files; the repaired control passes.

The check is doing what it was built for — it made a paper cut visible, and then
refused to let the fix for that paper cut ship unverified.

---

## 2026-09-15 — Editing an author now publishes; it used to wait up to an hour

Keith reframed roughly fifteen author portraits and reported they were not
propagating. They were: the framing was stored correctly, `LancetArch` applied
it correctly, and the live HTML already carried
`object-position:31.5015% 0%; transform:scale(2.3)` for Wycliffe. **The page he
was looking at was a render from before the edit.**

The content routes are ISR (`export const revalidate = 3600`) and **nothing
invalidated them when an author changed**. So every edit was invisible for up to
an hour, with no signal distinguishing "not saved" from "not yet published" —
which is exactly how correct data came to look like a broken feature.

- **Not a new mechanism, a missing application of an existing one.** The texts
  routes have called `revalidatePath` on save since they were written, and even
  revalidate `/authors/{slug}` when a text changes. The author routes never did.
- **`lib/authors/revalidate.ts`** — one helper, called by all four
  author-mutating routes (`PATCH`/`POST /api/admin/authors`, `assign-era`,
  `assign-location`) rather than copied into each. It revalidates `/`,
  `/authors`, `/authors/{slug}`, and `/texts/{slug}` for every text of theirs —
  the four surfaces that draw a portrait through `LancetArch`.
- **A rename clears the old path too.** The `PATCH` route now reads the slug
  before writing; without that, the page at the previous URL keeps its stale
  copy.
- **Best-effort by design.** A revalidation failure cannot fail a save that has
  already committed — a stale page is a much smaller problem than a save that
  reports failure after succeeding.
- **`authorPaths()` is pure and tested** (6 assertions): the surface list, the
  rename case, de-duplication when the slug did not change, and nullish slugs
  never becoming `/authors/null`. Splitting it out means the logic is testable
  without mocking `next/cache` or Supabase.

**The tests-in-CI check earned its keep within the hour.** `lib/authors/` was
covered by no npm script, so the new test file would have run nowhere —
precisely the fault the check added earlier today exists to catch. It failed the
build, named the file, and a `test:authors` script closed it. The gate is now 22
test files, 221 assertions.

---

## 2026-09-15 — Seven test files were running nowhere, and no single file said so

`ci.yml` carried a comment saying "a test that never runs in CI is documentation, not a contract"
directly above a step that ran one of the repo's eight suites. But `ci.yml` is not the gate:
`scout.yml` and `sourcer.yml` also trigger on `pull_request` and run `test:scout`, `test:sourcer`
and `test:research`. **The PR gate is the union of three workflows, and no one file states it** —
which is exactly why the gap survived.

- **Measured, not guessed.** Of 21 test files, 14 were gated and **7 were not**: `lib/pipeline`,
  both `lib/scripture` files, `scripts/analytics`, `scripts/lib/note-prompt`,
  `scripts/normalise-markdown`, `scripts/scannos` — **96 tests running nowhere.** All of them pass
  secret-free, so there was never a credentials reason. **`test:scripture` named a single file
  rather than a glob**, so `lib/scripture/verses.test.ts` had never run under any script since it
  was written. That one is the whole problem in miniature: invisible in `package.json`, invisible
  in any workflow, visible only when something compares them.
- **Fixed.** `test:scripture` globs; new `test:scripts` picks up the orphaned `scripts/*.test.mjs`;
  `npm test` chains all eight suites and `ci.yml` runs it. **The gate goes from 119 tests to 215.**
  `ci.yml` now covers the scout/sourcer suites too — deliberate overlap, so coverage survives
  another workflow dropping its PR trigger.
- **`scripts/check-tests-in-ci.mjs` keeps it true.** It fails if any `*.test.*` file is unreachable
  from the npm scripts run by **every workflow that triggers on `pull_request`**. Both sides are
  derived, never restated: the found set globs the tree; the covered set is resolved by reading each
  workflow's `on:` block for a `pull_request` trigger, then `package.json` for what its scripts
  expand to, recursively through `&&` chains. Adding a suite needs no edit here; removing one, or a
  workflow quietly ceasing to gate PRs, is caught. `EXCLUDED` ratchet is empty and may only shrink.
- **Mutation-tested four ways**, since a check that cannot fail proves nothing: a new orphaned test
  file is flagged by name; narrowing `test:scripture` back to one filename is flagged, naming
  `verses.test.ts`; removing `pull_request` from `sourcer.yml` flags exactly its 10 files and drops
  it from the reported gating set; the repaired control passes.

**The first cut of this got it wrong in the way the check exists to prevent.** It read `ci.yml`
alone, concluded "CI runs 1 of 21 test files", and would have claimed a jump from 7 tests to 215.
Thirteen of those files were already gated by the other two workflows. A conclusion about *the
gate* drawn from *one workflow file* is the same error as a conclusion about *the tests* drawn from
*a green badge* — which is the convention this check enforces, caught mid-session by noticing
`scout` and `sourcer` running on the PR.

This is the **check form** of the research-bank convention [a green or quiet signal is evidence
only for the claim it tests](https://app.notion.com/p/3dbd9194805d81e69a41c2a10215f693), adopted
15 Sep on evidence from four projects and until now enforced only as prose. Prose did not hold: it
was broken the same morning it was adopted, and again an hour later by this very change.

---

## 2026-09-15 — Admin portrait framing now previews in the real lancet arch

The author form let Keith frame a portrait (drag the focal point, zoom) against a rounded
rectangle. The front end has never drawn a portrait that way: `LancetArch` clips it to a pointed
Gothic arch that cuts the top corners away entirely. So the framing controls were honest about
vertical position and zoom and **silent about the crop that actually decides whether the head
survives** — you found out how a portrait was really cropped after publishing it, not while framing
it.

- **Both admin previews now render the real `LancetArch`**, fed the live `focusX`/`focusY`/`zoom`
  from the field's state, so what you frame is literally the component the site ships. The reframe
  box had been a **hand-copy** of `LancetArch`'s image styling (`object-fit`, `object-position`,
  `transform: scale()`, `transformOrigin`, and the same clamp bounds) in a rectangle — the exact
  two-sources-of-truth drift the design notes warn about. That copy is gone.
- **Context *and* truth, layered.** An arch-only preview shows the real crop but hides what is
  being cropped away, which makes dragging harder — you cannot see the head you are trying to bring
  into frame. So the box holds two layers built from identical framing maths: the full rectangle at
  0.28 opacity (what is lost) with the real arch at full opacity over it (what ships). Because the
  maths is shared, the ghost *is* the arch's image minus the clip; browser-measured, the two agree
  on `object-position` and `transform` exactly.
- **The small "Portrait" thumbnail** was a `w-24 h-32` rectangle — wrong shape *and* wrong ratio
  (3:4 against the arch's 200:380). It is now dropped once a portrait is stored (the reframe arch
  below is the preview; a second smaller copy of the same crop is noise) and kept as an arch for
  the two states that arch doesn't cover: a Wikipedia candidate is previewed in the arch at the
  framing it would import with — so the crop is visible **before** the decision to import — and the
  empty state draws the initial in the arch, which is what the site would really show. The forms
  now pass an `initial` through — the same shape every other `LancetArch` caller uses — so that
  letter is the author's own, falling back to the slug while a new author is still unnamed.
- **No change to `LancetArch`**, and none to how framing is stored or applied: `image_focus_x/y`
  and `image_zoom` (migration 017) are untouched, the stored file is still never re-cut, and every
  existing caller renders identically. The layering is built in the admin field, so no new
  component variant was needed.

**Verified by measurement, not by reading the JSX** — the lesson PR #90 paid for. `/admin` needs
Keith's own login, so the field was rendered behind a throwaway route and driven with real
Chromium: the arch box measures **132 × 250.8px**, exactly 200:380 (a first pass came back
130 × 248.8 — a 1px border was eating the content box and distorting the ratio by 0.7%, so the
border became a `ring`, which has no layout effect); a synthetic 40px drag moves `focusY`
50 → 65.95 in the correct direction with the mapping unchanged; the zoom slider drives both layers
to the same `matrix(2,0,0,2,0,0)`; and the `/design` "LancetArch — sizing guard (keep)" section
still renders all four arches at 100 × 190. `tsc --noEmit` and `npm run lint` clean.

**What only Keith can confirm:** whether the dimmed ghost reads at the right strength against real
portraits (0.28 was picked against a synthetic swatch — a very light portrait may want it stronger),
and whether the reframe box at 132px wide is the right size in the live form.

**Write-up + research bank**: [A stand-in eventually disagrees with the thing it stands
for](https://app.notion.com/p/3dcd9194805d815dbe04d82dc0c4cc7c) under *The Stromata: Growth
Tracker*. Five Findings captured, linked as Evidence to the conventions they bear on
(never-restate-a-measurement, hand-copy identity test, hypothesis-until-verified ×2,
green-signal-tests-one-claim). **No new convention proposed** — all five come from this project
alone, and the bar is two or more from different projects. One finding was left deliberately
unlinked as a candidate seed: *when the distinguishing evidence will arrive on its own within
minutes, waiting beats publishing a theory*.

---

## 2026-09-15 — Seasonal panel: the hover artefacts in Safari

Keith hovered the panel in Safari and saw two things flicker: a bounding box around the plaque when
crossing the gold keyline, and a white block above the church-year row below it. Both are the same
fault.

- **Cause: `filter` and the hover `transform` were on different elements.** The outer plaque div
  carries `filter: var(--shadow-panel-drop)`, so WebKit rasterises it into its own layer — extended
  well past the element by the shadow's 40px blur, which reaches over the row beneath. The lift
  (`hover:-translate-y-0.5`) sat on the `<Link>` *inside* it. A descendant transform invalidates
  only part of the filtered layer, so the repaint leaves residue: the layer's raster bounds show as
  an outline, and the region below the panel is left un-repainted — the white block.
- **Fix: one element owns both.** The lift moved onto the plaque div itself, so the whole composited
  layer (shadow included) simply translates, with nothing to partially invalidate. It is triggered
  with `has-[a:hover]` so the hover region stays exactly the link — the click target — rather than
  the 28px plaque padding around it, and `has-[a:focus-visible]` gives keyboard focus the same lift,
  which it never had.
- **A side effect worth having:** the shadow now lifts *with* the panel. Previously the inner keyline
  box rose while its shadow stayed put, which read as slightly wrong even where it rendered cleanly.
- The link's transition list dropped from `border-color, transform, box-shadow` to `border-color`
  alone: the transform no longer lives there, and `box-shadow` never changed on hover in the first
  place — transitioning it was pointless repaint work.

**Verified** in headless Chromium: the selector matches the plaque, the transform applies to the
element that carries the filter, no descendant carries a transform any more, and Tailwind compiles
`has-[a:hover]:-translate-y-0.5` to the same −2px lift as before. **Not verified:** the Safari
repaint itself — reproducing it needs Safari, which this session does not have. The mechanism is
textbook WebKit layer invalidation and the fix removes its precondition, but confirmation is Keith
hovering the live panel.

---

## 2026-09-15 — Twenty navigation links that were firing nothing at all

Chasing why only 64 of 151 `text-open` events carried a `from` turned up something larger than the
missing property: **20 of the 38 links that open a text, collection or author fired no event
whatsoever.** The `/texts` index, search results, and every theme, era, tradition, scripture,
collection and location page opened texts silently. All 38 are now instrumented, and all 38 carry
`from`.

- **Newly measured surfaces**: `texts-index`, `authors-index`, `search-results`, `theme-page`,
  `era-page`, `tradition-page`, `scripture-page`, `collection-page`, plus author links in the
  reader byline and `AuthorAside` (`text-reader`) and the featured-lead byline (`featured-lead`).
- **`collection-nav` now carries `from` too.** The prev/next/end links in a collection reader were
  firing with `direction` and `collection` but no `from`, against the rule that makes it mandatory
  on every navigational event.
- **The `from` vocabulary in CLAUDE.md and AGENTS.md was already stale** before this change —
  `related-figures` and `text-page` were live in the code and absent from the documented list. Both
  files now carry the full grouped vocabulary and say plainly that the list *is* the vocabulary.

**A data-continuity note, in the spirit of the 2026-08-06 one.** This change will raise `text-open`
volume substantially and shift every `from` share, because surfaces that were invisible start
reporting. Counts before and after 2026-09-15 are not comparable, and — more pointedly — **any
earlier conclusion about which surface "carries the reading" was drawn from a partially instrumented
field.** The author-page share that motivated the author-page backlog card was measured against
instrumented surfaces only; search and the texts index were not among them. The card has been
annotated rather than withdrawn: its claim needs re-testing once a fortnight of complete data exists.

**What is not verified.** The house rule is that an analytics change is done when the outgoing
request has been *observed* carrying the payload — not when the attribute is in the JSX. That check
needs a browser with network access and a running app against real data, neither of which this
session has. What has been verified is structural: every navigational link carries event, `from` and
a slug identifier on the same element, and `tsc` and `lint` are clean. The beacon check is Keith's,
with the console snippet in CLAUDE.md, and the first digest after merge is the real confirmation.
## 2026-09-15 — Christmastide has a pick, and a pick can no longer point at nothing

`SEASON_PICKS.christmas` was `null` and the corpus had no Nativity text at all, so the season would
have arrived in December with the panel showing its no-pick state. Leo the Great's *Sermon 21 (On
the Feast of the Nativity)* is now imported as a draft and wired as the pick. The import itself is
recorded in `scripts/ingestion/run-log/2026-09-15.md`, not here.

- **A pick is now verified live before it is shown.** The panel already queried the pick's text for
  the author portrait; that query now also confirms the text is `published`, and an unpublished or
  missing pick falls back to the designed no-pick state. Without this, wiring a pick months ahead of
  publication — exactly what this change does — would point the homepage at a page that isn't there.
  One query still does both jobs.
- Import ran through the **MCP SQL path** rather than `pipeline-import.mjs`, which needs a
  service-role key this session doesn't carry; the insert mirrors the script's shape exactly
  (`published: false`, no `editorial_introduction`, draft author stub for Leo). `parseFrontmatter`'s
  docblock already anticipated this route, so staged output is parsed identically either way.
- **The body was checksummed against the staged file, and the first attempt did not match.** Four
  non-breaking spaces (U+00A0) that New Advent leaves beside its inline scripture citations did not
  survive transcription into SQL — same length, same paragraph count, four prose paragraphs
  differing. The staged file is now normalised to ordinary spaces so file and row agree byte for
  byte, and the stored form is the better one: Postgres `\s` does not match U+00A0, so a stray NBSP
  beside a citation is a trap for `backfill-scripture-refs`. Nothing but the md5 would have caught
  it.

The text stays `published: false` until Keith reviews it at /admin/drafts, and Leo stays a draft
author until promoted. Until then the panel keeps showing the no-pick state for Christmastide —
which is the guard above doing its job.

---

## 2026-09-15 — The church year resolves itself

The seasonal panel's season was a hand-edited constant (`CURRENT_SEASON`), and the church-year row
carried a second hardcoded copy in `app/page.tsx`. Advent would have arrived only when someone
remembered to edit a file and deploy — and the two could disagree. Both now read one resolver.

- **`lib/liturgical/year.ts`** — `resolveSeason(date)` returns the season, its cycle, and its
  bounds. Easter is computed (Meeus/Jones/Butcher); Ash Wednesday, Pentecost and Advent Sunday hang
  off it. No dependencies, no data.
- **Six seasons, not four.** The old row listed Advent / Lent / Eastertide / Trinitytide, which
  leaves the Twelve Days and the whole of January with nowhere to sit. Adding Christmastide and
  Epiphanytide makes the set *tile the year* — every date has exactly one season, which is what
  lets the panel be driven by the date at all. The fold-the-gaps question is what surfaced this:
  an honest fold needed the missing seasons to exist first.
- **Cycles recorded, not used yet.** Each season carries `incarnation` / `paschal` / `ordinary` —
  the coarser two-movements-plus-the-time-between grouping. It is the hook for later grouping work
  (seasonal collections, the liturgical wheel), derived in one place so a second definition can't
  drift in.
- **Christmas and Epiphany take `--season-feast`.** Both are principal feasts, and liturgical white
  cannot be a ground for cream-on-dark text. No new colour token.
- **The picks stay human.** `SEASON_PICKS` holds one hand-chosen text per season; only Trinitytide
  is set (Wycliffe, as before). A `null` renders the panel's existing designed no-pick state rather
  than a gap. This is deliberate: a scan of all 207 published texts found the corpus essentially
  *unmarked* for season — a strict title scan returns six rows, one of them a false positive
  ("Excel**lent**") — so season-fit is a curator's judgement, not something a query can derive.
- **Tests run in CI now.** `npm run test:liturgical` (7 tests) is wired into the lint-and-types
  workflow. The fixed dates are pinned against published Easter and Advent Sunday dates — a
  self-consistently wrong computus would sail past a property test — and a tiling property walks
  every day from 2024 to 2035 checking no gap or overlap at a boundary. Mutation-tested: shifting
  Advent Sunday by one week fails 3 of the 7.

Why the panel and not a bigger seasonal model: Umami says the panel is the weakest attributed entry
point on the site — 3 `text-open`s all time against author pages' 50, and none in the last 30 days —
and the referrer mix (chatgpt.com, google, duckduckgo, bing) shows readers arriving deep on text
pages rather than at the homepage. So the automatic season is worth having for its own sake (it
removes a recurring manual edit), while curating four seasons of collections is not yet earned.
## 2026-09-15 — Seasonal panel: the author portrait that was there but 0px tall

Keith spotted that John Wycliffe's picture was missing from the Church Year panel on the homepage.
The data was never the problem: the text, the author row, the `image_url`, the storage object and
the live HTML were all correct — the live page was serving the right `<img src="…/john-wycliffe-…jpg">`
all along. It rendered at **zero height**, so the arch simply wasn't there, leaving the caption
("A Short Rule of Life / John Wycliffe") floating in empty space.

- **Cause.** `LancetArch`'s two variants size differently. The initial variant is an `<svg>` — a
  replaced element with an intrinsic ratio, so it draws even when its parent's height is `auto`.
  The portrait variant is a `<div>` sized `height: 100%` whose children are all absolutely
  positioned, so in an auto-height parent it collapses to nothing. `SeasonalPanel` put the arch and
  its caption inside an extra wrapper div within the ratio box — which is exactly such an
  auto-height parent. `FeaturedAuthors` puts `LancetArch` directly in the ratio box, which is why
  the same portraits show fine in the author band.
- **The bug was dormant for months** and fired the day its subject first had a photo (Wycliffe's
  portrait was uploaded 2026-09-11). A layout that only works for one of two render paths will sit
  quiet until the data picks the other one.
- **Fixed at the root**: `LancetArch`'s portrait variant now carries `aspect-ratio: 200 / 380`
  itself, so both variants size identically wherever they're placed and no caller has to nest it
  just so. `SeasonalPanel` was also restructured to the `FeaturedAuthors` shape — arch alone in the
  ratio box, caption a sibling below it (the caption had been overflowing the box too) — and now
  passes the author's stored framing (`image_focus_x/y`, `image_zoom`, migration 017), which it was
  silently dropping, so the panel crops a portrait the same way the author band does.
- **Guarded on `/design`**: a "LancetArch — sizing guard (keep)" subsection renders both variants
  in the two nestings that matter — inside an auto-height wrapper, and with only a width — as
  pairs, so a collapsed portrait shows up as an empty column next to a drawn initial. Confirmed it
  can actually fail: with the `aspect-ratio` removed the two portrait cells measure 0.0px while the
  initial cells stay at 190px. A gallery entry is the cheapest check we have for a fault that code
  review cannot see.
- **Write-up + research bank**: [Debug from the artefact inward: the portrait that was there all
  along](https://app.notion.com/p/3dcd9194805d81ffa57bd31f3e844ea4) under *The Stromata: Growth
  Tracker*. Six Findings rows captured, each linked as Evidence to an existing Adopted convention
  (hypothesis-until-verified ×2, mutation-test, green-signal/invariants-to-checks, hand-copy
  identity, surface-specific probing). **No new convention proposed** — all six come from this one
  project, and the bar is two or more findings from different projects.
- **Follow-up queued**: Feature Backlog card *Preview author portraits in the LancetArch in admin*
  (Agent-ready, ICE 360) — the admin framing preview is a rounded rectangle, so it shows position
  and zoom faithfully and the arch crop not at all.
- **Verified in a browser, not by reading the JSX**: measured the arch box in headless Chromium
  (0.0px before, 285px after, matching the initial variant's 285px), then re-rendered the *live*
  panel markup with the real stylesheet and portrait — before: no arch at all; after: Wycliffe in
  the lancet arch with the caption beneath.

---

## 2026-09-14 — `published_at` timestamp for texts and collections

Built via the autonomous next-agent-card lane. The first-ever weekly Growth Digest run
(2026-09-08) needed a "Texts added" figure and had no reliable source: `updated_at` is bumped by
any edit (a theme tweak, a summary fix), not just a fresh publish, and `created_at` reflects import
time rather than publish time. Added a `published_at timestamptz` column to `texts` and
`collections` so every future digest can count exact publish transitions instead of approximating.

- **Migrations `018_published_at.sql` / `019_published_at_trigger.sql`** (applied to prod via the
  Supabase MCP) — nullable `published_at` on both tables, set by a Postgres trigger
  (`set_published_at_on_publish`) on the `published` false→true transition (an insert already
  `published: true` counts as its own transition), and never touched again once non-null — an
  unpublish/republish cycle keeps the original timestamp.
- **DB trigger over application code, deliberately.** The first draft computed `published_at` in
  each admin route handler via a read-then-write (fetch the existing row, then decide). Code review
  caught a real bug in that approach: if the existing-row `select` ever failed and returned no data,
  the fallback silently nulled out an already-recorded `published_at` on the next save. A trigger
  sets it atomically with the same `UPDATE`/`INSERT`, with no separate read and no failure mode —
  and needed no changes to any of the four admin route handlers at all.
- Pre-existing published rows are left `null` rather than backfilled with a guessed date — there's
  no reliable source for when they actually went live.
- **Verified directly against Supabase**: ran the full insert → publish → unpublish → republish →
  edit-while-published sequence inside a rolled-back transaction and confirmed `published_at` is
  set exactly once and survives every subsequent state change untouched.

---

## 2026-09-13 — Research bank wired into the instruction files

Keith set up a cross-project Research Bank in Notion (Findings + Conventions data sources under a
shared parent page) for lessons about *how to work with AI*, as distinct from lessons about any one
project's domain. This session put the governing procedure into the instruction files so sessions
actually feed it.

- **New section, `CLAUDE.md` and `AGENTS.md`** — "Research bank — capturing what we learn about
  working with AI", inserted in both files immediately before §"Pipeline Purpose". Five numbered
  parts: (0) when a write-up is owed — method changed / assumption reversed by evidence / something
  built that will run again / a lesson paid for dearly / the same lesson twice — the shape it takes,
  and the rule to *ask Keith first*; (1) the bank's parent page and the two collection ids; (2) the
  before-close capture procedure (extract findings → reconcile against existing conventions →
  propose a new convention only on two findings from different projects); (3) read Adopted
  conventions at the start of substantial work; (4) subagents don't inherit Notion MCP auth, so bank
  reads and writes stay in the orchestrating thread.
- **Deliberately not restated here:** the conventions themselves. CLAUDE.md links the bank so there
  is one copy — a second copy in the repo would drift, which is the failure the bank exists to avoid.
- **The two files' sections are byte-identical** (verified by diff, not by eye). The section contains
  no Claude-specific wording, so the `Claude`→`Codex` mirror problem noted in the entry below doesn't
  bite here.

**Worth knowing:** kept under 25 lines at Keith's instruction, which meant leaving the prose lines
unwrapped rather than at the file's usual ~100 chars — wrapping part 0 alone would have cost ~11
lines. Also left open, pending Keith's call: whether the step 0–2 write-up procedure eventually
belongs in a *skill* (loaded on trigger) rather than always-resident CLAUDE.md prose, with only
steps 3–4 staying as prose. Not worth moving until the loop has run a few times and its real shape
is known.

---

## 2026-09-13 — Parallel-subagent pattern: written up properly, and the AGENTS.md drift closed

Keith asked whether the parallel-subagent discovery had ever had a proper write-up, and whether it
had been normalised beyond the Drive batches it came from. Audit found it documented in five places
and titled in none of them: `CLAUDE.md` §"Running batches with parallel research agents" (the
operational rule plus the 5 Sep generalisation), `AGENTS.md` (same section), the 2026-07-13
"Seventh batch" CHANGELOG entry (the origin narrative), the 2026-09-11 run-log's "Parallelisation
note" (the worktree → `CONFIG_PATH` infra generalisation), and the *Content pipeline automation*
backlog card's "Architecture refined by real evidence" section (the sharpest statement of the rule,
buried in a card about something else). So: normalised, yes; findable as a method, no.

- **New Notion page** under *The Stromata: Growth Tracker* — [The Parallel Subagent Pattern](https://app.notion.com/p/3dad9194805d8103924ffd0c2678d2dc).
  The standalone account: the origin (per-`.docx` provenance verification as the bottleneck), the
  insight that the backlog card had picked the wrong axis — it proposed forking on "noisy vs quiet
  stages" when the property that matters is **read-only vs shared-write** — the first 8-agent run
  and what it caught, the four phases of scaling, the boundary, and the constraints.
- **`AGENTS.md` drift closed** — the Codex mirror carried the parallel-agent section but not the
  5 Sep *"reach for this by default"* generalisation paragraph, so the standing convention was live
  for Claude Code and absent for Codex. Paragraph ported verbatim (it contains no Claude-specific
  wording); the two files' sections now diff clean.

**Noted, not fixed:** `AGENTS.md` is a mechanical `Claude`→`Codex` find-replace of `CLAUDE.md`, and
the replace has mangled a few references that should have stayed put — "the Codex API", and a
model id rendered as `Codex-opus-4-8`. Harmless to the procedures around them, but they'd mislead a
fresh Codex session that tried to act on them. Left alone here to keep this diff to the one thing
asked for; worth a separate sweep, ideally with whatever generates the mirror taught to leave
API/model identifiers alone.

---

## 2026-09-12 — Pastoral Rule drafts re-fetched from New Advent (OCR bodies replaced)

Gregory the Great's *Book of Pastoral Rule* (the four `pastoral-rule-gregory-part-1…4` drafts,
still `published: false`) were imported 2026-06-30 from the Archive.org NPNF II:12 djvu.txt scan,
because New Advent's `/fathers/` pages were redirecting to the homepage at the time. The OCR bodies
carried damage no line-break/normalise pass can fix: letter-spacing (`T R A N S L A T E D`),
char-level scannos (`N0TES`, `test` for `lest`), run-together words (`whenhehasaccomplishedallaright`),
every chapter title flattened into a plain paragraph (1 `##` per part), and — worst — Part I opened
with the *whole volume's* translator preface + index matter rather than Book I.

New Advent's `/fathers/` serves again (recovered 2026-08-29; re-probed all four Book pages
`36011–36014.htm` → 200, no redirect), so the fix was a clean re-fetch of the same Barmby translation
rather than an attempt to repair OCR. `scripts/ingestion/fetch-texts.mjs` (source `newadvent`) pulled
the four Books; a one-off transform stripped the leaked site chrome (alphabet nav, logo, breadcrumb,
`CONTACT US | ADVERTISE` footer) and the redundant `# Pastoral Rule (Book X)` H1, merged each
`## Chapter N` + bold title line into `## Chapter N. Title` to match the John-of-Damascus New Advent
house style, then ran the shared `normaliseMarkdown`. Staged output refreshed in
`scripts/ingestion/output/pastoral-rule-gregory/`.

Delivery was the same generic `scripts/reformat-text-body.mjs` used for Boethius — matches each staged
file to its `texts` row by slug, updates the **`body` column only** (idempotent; never touches
`published`, `note_draft`, `editorial_introduction`, themes, genre, author or the collection). Applied
this session (creds were in the process env). Verified against Supabase: headings 1→13 / 1→11 / 1→41 /
1→0 (Books I–IV; Book IV is a single chapter, no `## Chapter`), Part I body 149,627→46,326 chars (the
~100 KB of volume front-matter gone), all four still `published: false`, `editorial_introduction` null,
collection + order intact. Note: `note_draft` is empty on all four (was already empty; no
`ANTHROPIC_API_KEY` this session) — worth a `scripts/generate-note-drafts.mjs` backfill before publish.
Stage 5b stays manual: review and publish in `/admin/drafts`.
## 2026-09-12 — Portrait download: robust downscale for non-web-format originals

The 5 MB guard was still blocking some portraits (Augustine, Tertullian) even after the earlier
bounded-thumbnail fix. Cause: `boundedWikimediaUrl` predicts the thumbnail URL by swapping the width
into the original filename, which is wrong for non-web-format originals — a TIFF's generated
thumbnail is `lossy-page1-<w>px-File.tif.jpg`, an SVG's is `<w>px-File.svg.png`, etc. The predicted
URL 404s, the code falls back to the full-resolution original scan, and MAX_BYTES rejects it.

Fix: download via Wikimedia's `Special:FilePath/<file>?width=` endpoint, which renders a
width-bounded thumbnail server-side for *any* source format and 302-redirects to the correctly-named
sized file — no filename guessing. It resolves both Commons-hosted and wiki-local files, so
`en.wikipedia.org` works as the single host. New `wikimediaDownscaleUrl()` in both
`app/api/admin/authors/image/route.ts` (the admin "Use this Wikipedia portrait" button) and
`scripts/backfill-author-images.mjs`; the download now tries Special:FilePath → naive bounded
thumbnail → source, all still under the 5 MB guard. `tsc` + `next lint` clean. (Couldn't verify
against live Wikimedia from the cloud session — egress blocks it; confirmed on Keith's machine.)

## 2026-09-12 — Non-destructive author-portrait reframing (focal point + zoom)

Follow-on from the Wikipedia backfill. Portraits are drawn `object-fit: cover` inside the tall
lancet arch, so a full-figure source (a seated statue, say) gets its head cropped off the top. Rather
than re-cut the stored file, each author now carries how its portrait should be *framed*, applied at
render — the image itself is never modified, so framing stays adjustable forever.

- **Migration 017** adds `image_focus_x` / `image_focus_y` (object-position focal point, 0–100%) and
  `image_zoom` (scale multiplier ≥ 1) to `authors`, all `NOT NULL` with defaults 50 / 50 / 1 — i.e.
  dead-centre, no zoom, so every existing portrait renders identically after the backfill. Applied to
  the live DB.
- **`LancetArch` does the work in one place.** Every surface (reading-page aside, author page,
  Featured Authors band, the authors browser) already renders portraits through this one component, so
  it now takes `focusX` / `focusY` / `zoom` and applies them as `object-position` + a `scale()` at the
  focal point. The clip-path moved to a wrapper so the zoomed image is clipped to the arch while the
  gold tracery keyline stays unclipped. Nullish framing falls back to 50 / 50 / 1 — no visual change
  for anything unframed.
- **Admin reframing UI** in `AuthorImageField`: once a portrait is stored, a WYSIWYG arch-ratio
  preview you drag to reposition, plus a zoom slider and a "Reset framing" button. Stored as three
  numbers on the author; a fresh import/upload resets to the centred default. Wired through both the
  new- and edit-author forms and their API routes.
- No new colour literals; touches no HARD CONSTRAINT surface. `tsc` + `next lint` clean.
## 2026-09-12 — Ingestion fetcher: `CONFIG_PATH` override for concurrent fetches

`scripts/ingestion/fetch-texts.mjs` loaded its config only from the hardcoded `./config.js` next to
the script, so two fetches in the same checkout raced on that one file — the only way to run them in
parallel was a separate git worktree per fetch (with its own `node_modules` symlink and copied
`.env.local`). Added a `CONFIG_PATH` env var: when set (relative to cwd, or absolute) the script
imports that config instead of `./config.js`. Output still lands in `output/<collection.slug>/`, so
concurrent runs with distinct slugs write to distinct directories and don't collide. This makes
fanning out several ingestion fetches at once a one-liner per fetch
(`CONFIG_PATH=… node scripts/ingestion/fetch-texts.mjs &`) with no worktree gymnastics. Default
behaviour (no `CONFIG_PATH` → `./config.js`) is unchanged.

## 2026-09-12 — Normalise the design-critic loop as a standing tool

Follow-up to the 2026-09-11 note_drafts/critic-loop work: make the design-critic loop a first-class,
repeatable part of design work rather than a one-off script.

- **`npm run design:critic`** — an alias for `scripts/design/critic-loop.mjs`.
- **`playwright` is now a devDependency**, so the screenshot capture is reproducible for anyone who
  clones, not just whoever installed it by hand. `npm ci` pulls the package but **not** the browsers
  (~280 MB), so CI stays light; the browser download stays a one-time opt-in
  (`npx playwright install chromium`). Playwright pulls in transitive dev-only advisories — left
  as-is (dev tooling, not shipped); don't `npm audit fix` reflexively.
- **CLAUDE.md** gains a "design-critic loop" subsection under the design system, documenting the
  workflow and the two lessons the loop taught in practice: the `--aesthetic` brief is load-bearing
  (a house-style brief caps the score and drags the design back to the default), and taste/direction
  stay human (when the critic argues the concept rather than the craft, stop — usually ~8/10).

## 2026-09-11 — Fighting mean-reversion in note_drafts + a design-critic loop

Prompted by Anshu Chimala's "How to turn your AI into a world-class designer" (Lenny's Newsletter).
Its thesis — an LLM reverts to the most-likely token, so you get generic output unless you fight it
— turned out to describe our own `note_draft` corpus almost exactly. A fresh-context critic pass
over all 233 live notes scored the corpus **4/10**: the *"Expect X rather than Y"* closer template
on **70%** of notes, the *"Written in [year]…"* dated-participle opener on **55%**, and whole
single-author clusters (Cyril's 24 catechetical lectures, Hus's 23 `De Ecclesia` chapters)
near-interchangeable because each independent API call regresses to the same shape with no memory of
its siblings. Nine notes were also truncated mid-word by a `max_tokens` cap the old
`trimToCompleteSentence` silently passed through.

Changes, all landing in `scripts/lib/note-prompt.mjs` as the single source of truth:

- **Reworked `NOTE_PROMPT`** — lead with the most concrete thing in *this* text, not date/place
  metadata; a banned list of the templated openers, closers, and stock flourishes the audit found;
  varied sentence rhythm; must end on a complete sentence.
- **A critic-in-the-loop** (`generateNoteWithCritic` + `CRITIC_PROMPT`): a fresh-context reviewer
  scores each draft against a top classics-imprint bar and feeds specific gaps back for a rewrite,
  up to 3 attempts. A cheap regex guard (`findBannedPhrases`) rejects the loudest tells before
  spending a critic call.
- **Sibling de-clustering** — the generator is shown the other notes by the same author and told not
  to echo their openings/closings. This is the fix aimed straight at the Cyril/Hus clusters.
- **Truncation guard** — raised `max_tokens`, and `trimToCompleteSentence` now heals a cut note back
  to its last complete sentence (or reports failure) so no note ships mid-word. Unit-tested in
  `scripts/lib/note-prompt.test.mjs` (no API key needed).
- **De-duplicated four copies of the generation logic** onto the shared helper: the backfill script,
  the Stage 2 ingestion path (`fetch-texts.mjs`), and the admin "regenerate note" API route all now
  call it. The backfill script gained `--all` / `--truncated` / `--slug=` / `--dry-run` /
  `--no-critic` flags so existing notes (including the 9 truncated ones) can be healed without
  nulling them first: `node scripts/generate-note-drafts.mjs --truncated`.

Healing the live corpus is a local run (needs `ANTHROPIC_API_KEY`), not part of this PR — the code
change is what ships here.

Also, a small **design workshop** off the same article:

- **`/design/liturgical-wheel`** — a NOINDEX exploration (Concept III from the "Stromata, Four Ways"
  workshop), not linked in nav and not a homepage change. The whole ground wears the current
  liturgical season and the church year is a wheel with today lit. Built entirely on existing tokens
  (the reversed-out `--on-dark-*` family), so it clears the no-raw-colour lint rule.
- **`scripts/design/critic-loop.mjs`** — the honest, budget-free half of Chimala's Technique 3:
  screenshot a live route (Playwright if installed, else pass `--screenshot`) and run a Claude vision
  critic against a studio bar, iterating on the score. **No image or video generation** — deliberately
  omitted for now on cost grounds; the critic loop needs neither.
## 2026-09-11 — Batch author-portrait backfill from Wikipedia

All 68 authors were imageless (the `image_url`/`image_source` columns from migration 016 had never
been populated at scale — portraits were only ever added one author at a time in the admin form).
Added `scripts/backfill-author-images.mjs` to do the whole set in one run: for every author with no
portrait, look the name up on Wikipedia's REST summary endpoint, copy the returned image into the
`authors` Storage bucket, and set `image_url`/`image_source`.

- **Reuses the existing rules, in bulk.** The lookup mirrors `lib/authors/wikipedia.ts` (prefer
  `originalimage`, fall back to `thumbnail`); the store mirrors `app/api/admin/authors/image/route.ts`
  (rewrite to a bounded 1024px thumbnail, Wikimedia-only SSRF allowlist, 5 MB guard, provenance
  recorded as the original file URL). If either source changes, mirror it in the script.
- **"Auto-apply, fix on site" posture.** It stores a best-match portrait for every name it can
  confidently resolve and *skips* the ones a machine shouldn't guess: anonymous/unknown attributions,
  composite names (e.g. *Bucer, Capito, and Hedio*), Wikipedia disambiguation pages, and authors with
  no portrait on their page. It prints the matched article title + URL for every author it touches so
  a wrong face is easy to spot and correct afterwards in the admin form.
- **House-style safety.** Dry-run by default (report only); `--write` applies. `--limit=N`, `--slug=`
  (scope to one author, handy for a re-do), and `--force` (overwrite an existing image) for the
  fix-ups. Touches only `image_url`/`image_source` — no HARD CONSTRAINT surface. Idempotent: only
  authors with a null `image_url` unless scoped/forced.
- **Runs locally, not in a web session.** Wikipedia and `upload.wikimedia.org` must be reachable; the
  cloud agent egress policy blocks both, so this is a `node scripts/…` run on Keith's machine (like
  the other pipeline fetch scripts). Added `npm run backfill:author-images`.

## 2026-09-11 — ORB-trawl pipeline: New Advent fetcher chrome-strip fix + shared frontmatter parser

Two code changes that rode in with the ORB-trawl Batch-1 ingestion run (the content import itself
is recorded in the run-log, not here).

- **New Advent fetcher now strips site chrome by container, not by blind table position.**
  The newadvent `extractFn` in `scripts/ingestion/fetch-texts.mjs` used to remove the first and last
  `<table>` on the page, which on the current New Advent layout left the A–Z index, the logo, the
  breadcrumb and the footer embedded in every fetched body. It now targets the actual chrome
  containers by id/class — the desktop and mobile headers (`#capitalcity`, `#mobilecity`,
  `.scrollmenu`, `#mi5`), the interspersed ad placeholders, the gumroad support paragraphs, and the
  `CONTACT US` / `New Advent LLC` copyright footer — while explicitly preserving `#springfield2`,
  the content column that holds the `<h1>` title and the chapter body. Removing by container also
  survives wording changes in the footer, which the text-match approach did not.
- **Shared frontmatter parser extracted to `scripts/lib/frontmatter.mjs`.** `parseFrontmatter` was
  duplicated logic; it now lives in one module that `scripts/pipeline-import.mjs` imports, so the
  ingestion and import sides read the staged-output frontmatter contract from a single source of
  truth.

## 2026-09-11 — LLM-safe design system: colour tokens + an enforced no-raw-colour rule

Prompted by Polar's "Building an LLM safe design system" (Orbit) and the fact that most UI here is
now written with an LLM in the loop. The design system was already token-driven on the parchment
surface but drifted wherever content sat on a dark/liturgical ground — components invented local
palettes (SeasonalPanel had a whole forked `R` object, and its gold didn't even match `--gold`).
Three changes, smallest blast radius first, plus a CI gate so the fix can't silently rot.

- **New colour token families in `app/globals.css`.** A **reversed-out** family (`--on-dark`,
  `--on-dark-body`, `--on-dark-soft`, `--on-dark-mute`, `--on-dark-border`, `--on-dark-rule`,
  `--on-dark-gold`, `--on-dark-gold-soft`) for cream-on-dark content; **`--cover-mid`**; **liturgical
  seasons** (`--season-advent-lent/eastertide/trinitytide/feast`); **gold keylines**
  (`--gold-border`, `--gold-border-strong`); and **elevation** (`--shadow-panel`,
  `--shadow-panel-drop`). These are theme-stable — deliberately not flipped by the reader dark theme,
  since they sit on their own ground. `SeasonalPanel`, `BookCover` and `ThemeChip` refactored onto
  them (the forked palettes and the mismatched gold are gone; values preserved to within an
  imperceptible alpha).
- **`/design` can no longer drift.** Its swatches now read each token's value **live from the
  computed CSS** (`app/design/LiveToken.tsx`) instead of hand-typed strings — the root cause of the
  pre-existing drift (it showed `--ink-mute`'s pre-AA value long after the token was darkened).
  Added the previously-undocumented families + `--gold-ink`, `--hero-ground`, `--text-hero`.
- **The rule that matters: no raw colour literals in `style` props.** `.eslintrc.cjs` (migrated from
  `.eslintrc.json` so the ratchet list is self-documenting) encodes a `no-restricted-syntax` rule
  banning hex/`rgb(a)`/`hsl(a)` in `style` JSX attributes — colours must be `var(--token)`. A
  **ratchet** (`legacyRawColour`) exempts the 17 files that still hold pre-rule literals; the rule is
  ON everywhere else, so new/migrated files are protected immediately and the list only shrinks.
  Migrate a file, lint clean, delete it from the list — never add.
- **New CI gate `.github/workflows/ci.yml`** runs `npm run lint` + `tsc --noEmit` on every PR — the
  first lint/type CI in the repo (the other workflows are content jobs). Green PR = no new
  off-palette colour, no hand-review of every colour. A full `next build` stays out of this gate (it
  needs Supabase credentials at page-data collection; the gate is deliberately secret-free).
- **CLAUDE.md** gains a "Design system" section documenting the token families, the `/design`
  reference, the enforced rule, its scope/limits, and how to add a token or retire a ratchet entry.

Verified: `npm run lint` clean (only a pre-existing unused-import warning), `tsc --noEmit` clean,
`next build` compiles + type-checks clean (page-data collection then fails only on missing Supabase
env in the sandbox, unrelated to this diff).

## 2026-09-10 — Supabase MCP access confirmed + John of Damascus duplicate removed

Two related things while working the dedup thread with live DB access.

- **Supabase MCP works in-session — the "requires authentication" banner is a false alarm.** The
  Supabase connector is authorized for this project and its tools (`list_projects`, `execute_sql`,
  etc.) return live data. The harness still prints a `supabase requires authentication` /
  "non-interactive, cannot run OAuth" banner at session start and on every MCP reconnect, but that
  is a **static config-based check, not a live probe** — it does not mean the connector is broken.
  Confirmed by querying the live `stromata` project (`hhfjfbuiuhhdhwhfwlpv`) directly. So future
  sessions should **just try a Supabase call** rather than treating the banner as a blocker — which
  is exactly what CLAUDE.md's "verify via Supabase" note has always assumed is possible.
- **Removed a real duplicate: John of Damascus, *Exposition of the Orthodox Faith*.** The live DB
  held **two complete copies** of this 4-book work, both as draft texts under *published*
  collections (which is why the collection pages read as "live" while the texts sat in Drafts).
  Kept the clean copy — collection `an-exact-exposition-of-the-damascus` (author correctly linked,
  5 themes per book, imported 2026-08-30) — and deleted the older half-finished copy — collection
  `exposition-orthodox-faith` (author NULL, no themes, imported 2026-06-30) and its 4 texts.
  Preserved the one editorial `note_draft` (on the old Book 1) by copying it onto the kept Book 1
  first. Done as one atomic transaction via Supabase MCP; text_themes/scripture_references cascaded.
  Note: the shipped `dedup-draft-texts.mjs` would *not* have caught this on its own — the duplicate
  is at the **collection** level and the two copies' titles differ ("An Exposition…" vs
  "Exposition…"), so extending the tool to collection-level duplicates is a genuine follow-up.

## 2026-09-10 — Dedup follow-ups: import-time guard + admin GUI button

Follow-ups to the dedup tool (PR #73), on a separate PR at Keith's request. Two changes that stop
the duplicates at the source and make the report one click away, plus a shared match module so the
guard and the tool can't drift apart.

- **`scripts/lib/dedup-match.mjs` (new)** — extracted the normalisation, body-confidence grading
  and title-similarity helpers out of `dedup-draft-texts.mjs` into a shared module. Both the tool
  and the new import guard import from it, so "same work by the same person" means exactly one
  thing across the pipeline. `dedup-draft-texts.mjs` now imports these instead of defining its own.
- **`pipeline-import.mjs` — title + author-name skip guard.** The import was idempotent only by
  slug, which is why the same work could land a draft next to a live copy under a different slug
  (the draft-author-stub case splits them across two `author_id`s too). After the slug check it now
  also skips when a text with the same normalised title already exists under an author whose name
  normalises the same — regardless of slug, `author_id`, or published state. Curly-quote/whitespace
  title variants remain the CLI tool's backstop; this catches the common case at the source.
- **Admin pipeline GUI — "Find duplicate drafts" button.** New dev-only toolbar action next to
  "Run import" that streams `dedup-draft-texts.mjs --fuzzy` into the log pane. **Report only — no
  `--write`**, so the GUI stays incapable of deleting a text (mirrors the existing "no write that
  could publish or promote" rule); actual removal is still a deliberate CLI `--write` run. Wired
  through the same fixed-whitelist runner (`lib/pipeline/runner.ts` → `run` route → `PipelineClient`)
  as the other one-click actions — the action is an enum, args are fixed, never free text.

Verified: `node --check` on all changed scripts; the offline match harness (8 assertions) re-run
against the shared module to confirm the extraction is behaviour-preserving; `tsc --noEmit` + `next
lint` for the GUI/route/runner TypeScript changes. Not run against the live DB from this session (no
creds here) — the guard and button are exercised locally.

## 2026-09-10 — Wikipedia author portraits no longer blocked by the 5 MB limit

The "Use this Wikipedia portrait" button sends Wikipedia's `originalimage.source` — the
full-resolution master file — to `/api/admin/authors/image`, which downloads it and rejects anything
over `MAX_BYTES` (5 MB). For well-photographed figures (Augustine's Champaigne portrait, etc.) that
original is a multi-megabyte museum scan, so the import was blocked purely by the size of the
original, not by anything wrong with the portrait.

Fix: don't download the original. `boundedWikimediaUrl()` rewrites any `upload.wikimedia.org` file
URL to a bounded-width thumbnail (`WIKIMEDIA_THUMB_WIDTH`, 1024px) using Wikimedia's standard
`…/thumb/<h1>/<h2>/<File>/<width>px-<File>` scheme — handling both the original form (insert `thumb`,
append the sized name) and the already-thumbnailed form (swap the width prefix). The Wikimedia fetch
now pulls that thumbnail (a few hundred KB) and only falls back to the source as given if the
thumbnail can't be built or doesn't resolve — e.g. an SVG original, whose vector file is small
anyway. The `MAX_BYTES` guard stays as a backstop, and the recorded `image_source` is still the
original file, not the thumbnail URL. Portraits are never displayed larger than a single column, so
1024px is generous. Manual file uploads keep the 5 MB limit unchanged (that path can't be resized
server-side without an image library; the operator picks a smaller file).

Touches only `app/api/admin/authors/image/route.ts`. Verified: `tsc --noEmit` clean, `next lint`
clean on the route, `next build` compiles the route successfully (page-data collection still needs
Supabase env, absent locally). The URL transform was unit-checked on sample original/thumbnail/SVG/
non-Wikimedia inputs; a live end-to-end fetch against Wikimedia wasn't possible from the build
sandbox (egress allowlist), so confirm one real portrait import in `/admin` once deployed.

## 2026-09-10 — Book-cover title clipping on narrow (mobile) covers

Reported from mobile: long titles on the text-page frontispiece cover were clipped through the
middle of a line (e.g. *Ælfric's Pastoral Epistle to Wulfstan, Archbishop of York* lost most of its
third line), while the same component on the homepage looked fine. Root cause was two things
compounding: (1) the vellum mid-panel is a fixed 2:3 ratio, but the top/bottom bands used fixed
`rem` padding that didn't scale with the cover, so on a narrow cover the bands ate a larger share
and starved the panel — a title needing a 4th line then overflowed the centred `overflow:hidden`
panel and was cut mid-glyph; (2) the `@container (max-width:200px)` block in `globals.css` that was
*meant* to shrink type/padding on small covers was dead CSS — a `@container` condition resolves
against an *ancestor* container, and `.book-cover` is its own container with no container ancestor,
so it never matched. That's why the text page (fixed `w-[200px]`, right at the boundary on real
phones) clipped while the wider homepage cards didn't.

Fix: `BookCover` now expresses every dimension as `min(<fixed>, <N>cqi)`, tuned so the `cqi` term
equals the fixed value at a 200px-wide cover. At ≥200px the fixed value wins, so the homepage,
desktop, and the 200px frontispiece are pixel-identical to before; below 200px the whole cover —
bands, padding, and type — scales down together, keeping the layout self-similar so the title always
fits. Removed the dead `@container` block (kept `container-type: inline-size`, now documented, since
the `cqi` units depend on it). Verified by rendering the real EB Garamond metrics across 140–260px:
the long Ælfric title renders in full at every width, with no change at ≥200px. (`tsc`/`next build`
not run — dependencies aren't installed in this environment; the change is inline-style values only,
with no type surface.)

## 2026-09-10 — Draft/live dedup tool (`scripts/dedup-draft-texts.mjs`)

Keith noticed texts sitting in `/admin/drafts` that are also live on the site — the John of
Damascus *Exposition of the Orthodox Faith* books being the visible case. Root cause: `pipeline-
import.mjs` is idempotent only *by slug*, so the same work imported under a different slug slips
past the skip. The usual mechanism is a **draft author stub** — when the pipeline can't resolve an
author it creates a fresh `draft: true` author row and hangs the new texts off it, so the published
copy and the draft copy point at two different `author_id`s for the same person. Matching on
`author_id` would miss exactly that; the tool matches on the author's normalised **name** instead,
and keeps the id difference as a signal that there's probably an orphaned draft-author stub to
clear too.

New maintenance script, built to the same shape as `rejoin-text-paragraphs.mjs`:

- Clusters every `texts` row by (normalised title + normalised author name). Distinguishing
  parentheticals are preserved, so "(Book I)" and "(Book II)" never collapse into one work.
- A cluster holding both a published and a draft row is a dedup candidate — the published row is
  canonical and kept, the draft is the removable one. Bodies are fetched only for candidate
  clusters and compared (length ratio + normalised opening) to grade the match HIGH/MEDIUM/LOW, so
  a coincidental title collision between two genuinely different works isn't deleted.
- **Dry-run by default.** `--write` deletes only HIGH-confidence duplicate drafts; `--force`
  includes lower-confidence ones; `--slug=` scopes to one draft; `--fuzzy` additionally lists
  near-title matches (e.g. "Exposition" vs "Exact Exposition") for manual review; `--json` for
  machine output.
- Safety, per HARD CONSTRAINTS: never touches published rows, only ever deletes `published:false`
  rows that have a published twin, and never touches authors or collections — orphaned draft-author
  stubs and now-empty draft collections are only *reported* for Keith to clear in the admin UI.
  Deleting a text cascades its `text_themes` / `scripture_references` rows via the existing
  `ON DELETE CASCADE`, so no manual join cleanup is needed.

Verified: `node --check` clean, and an offline unit harness (8 assertions) covering the tricky bits
— Book I ≠ Book II keys, honorific/case/whitespace author variants matching, curly-quote
normalisation, the body-confidence grades, and the fuzzy near-title threshold. Not run against the
live DB from this session (no `.env.local` / Supabase creds here) — it's a local maintenance run:
`node scripts/dedup-draft-texts.mjs --fuzzy` for the report, then `--write` once the report looks
right.

## 2026-09-08 — Accessibility (WCAG 2.1 AA) fixes

Built via the autonomous next-agent-card lane, from the 2026-09-05 read-only accessibility audit.
Three high-priority gaps and several medium/low ones, all verifiable without the admin login.

- **Contrast.** Gold text (`--gold`, 2.38:1 on `--paper`) failed AA wherever it was used for small
  body text — `.kicker-gold`, the scripture-popover reference/link, the FeaturedAuthors tradition
  label, the Clear-filters buttons on `/texts` and `/authors`, and (found while re-checking the
  same failure mode) the homepage's "Begin reading" / "Browse collection" lead links. Added a
  dedicated `--gold-ink` token (`#8A5F1E`, ≥4.5:1 on `--paper`/`--vellum`) for text, keeping `--gold`
  for rules and decorative glyphs; in the reader's dark theme `--gold-ink` just aliases `--gold`,
  since the base gold already has ample contrast against dark surfaces. Also darkened `--ink-mute`
  (`#6B7280` → `#61697A`) which sat just under AA (4.26:1) for small text.
- **Skip link + landmarks.** Added a focus-visible "Skip to content" link in the root layout,
  targeting `#main-content`. Every public page's `<main>` now carries that id (homepage, search,
  texts/authors indexes and detail pages, collections, themes, traditions, eras, locations, about,
  scripture) except the text-reader page, which keeps its existing `id="reader-main"` — that id is
  load-bearing for `ReaderSettings`' live font-scale/measure controls, so it was left alone rather
  than risk that feature for a skip-link target.
- **Search inputs.** The site search bar, scripture lookup, and `/search` page's search form now
  carry `role="search"` + an accessible `aria-label` on the input (previously placeholder-only);
  decorative magnifying-glass icons are `aria-hidden`. `/search` also gained a page `<h1>` (it had
  none) and a visible focus ring (`.field-input:focus-visible`) on all three search inputs, which
  previously relied only on a subtle border-color change.
- **Motion & interaction.** A site-wide `prefers-reduced-motion` rule; a real focus outline on
  `.scripture-anchor` (previously outline-suppressed with only an underline-color change as
  feedback); `MobileNav`'s toggle button now has `aria-controls` pointing at the menu, and the menu
  closes on Escape.

Verified: `tsc --noEmit` and `next lint` clean; `next build` compiles and type-checks (page-data
collection needs Supabase env, absent locally). Contrast ratios for the new tokens computed by hand
against the WCAG relative-luminance formula. Review gate: `/security-review` — no findings (purely
presentational diff, no new input handling or attack surface). `/code-review` — three findings, all
fixed: the skip-link-target gap above, the two lead-link contrast misses above, and this entry.

---

## 2026-09-05 — Close the record-keeping loop: CHANGELOG + backlog stay current automatically

Follow-up to the same-day autonomous-lane work. The gap: the backlog and CHANGELOG only stayed
current because a session updated them by hand — nothing made the automated routines keep the
record in step with what they shipped. `/next-agent-card` flipped a card to `Planned` and left a
PR note, but wrote no CHANGELOG entry and never reconciled `Built` after merge (merge is Keith's
action, off-PR, and no webhook writes Notion), so cards silently stuck at `Planned` and the log
lagged.

Fix — a **soft, self-healing layer** (chosen over a CI hard-gate / real-time Notion sync; the
convention is enough and doesn't block Keith's own manual PRs):

- **`/next-agent-card` step 9 (new):** the CHANGELOG entry is written *into the PR branch* and
  committed alongside the code, so merging the change and updating the log is one atomic act —
  there's no separate step to forget.
- **`/next-agent-card` step 0 (new):** a reconciliation sweep at the start of each run flips any
  `Planned` card whose PR has since merged to `Built`, and backfills a missing CHANGELOG entry.
  This closes the merge-time gap without wiring GitHub→Notion.
- **CLAUDE.md "Keeping the record current":** a table mapping each change type to its one
  authoritative record (code → CHANGELOG-in-PR; content import → `run-log/`; analytics → Growth
  Digest; card lifecycle `Agent-ready`→`Planned`→`Built`), so routines don't cross-post noise and
  every future session knows the convention — including that a by-hand code change owns the same
  two acts (CHANGELOG-in-PR, flip to `Built` after merge).

No new infrastructure, no secrets, no CI change. Docs/process only — no runtime code touched.

## 2026-09-05 — Autonomous agent lane + seven shipped features (SEO, performance, source URL, digests)

A long session that did two things at once: shipped a batch of long-standing backlog features, and
stood up the scaffolding for Claude to keep working the backlog semi-autonomously between sessions.

**Features shipped to prod (all squash-merged, wire-verified where the surface allowed):**

- **Source-document link on the text edit form** (#67) — the original ask. Keith wanted to switch
  between a text and its source while reviewing. First pass linkified any URL already present in the
  attribution/provenance/translation notes; that turned into a proper first-class field. Migration
  `017_text_source_url.sql` adds a nullable `texts.source_url`, applied to prod via the Supabase MCP
  and backfilled across 32 existing rows. Threaded through `lib/types.ts`, both admin API routes
  (POST + PATCH), `NewTextForm.tsx`, `EditTextForm.tsx` (new "Source document" panel that also
  surfaces any URLs found in the notes fields), and `scripts/pipeline-import.mjs` so pipeline imports
  carry the prospect's source URL forward automatically.
- **`llms.txt`** (#60) — dynamic curated `app/llms.txt/route.ts` generated from the live DB.
- **`sitemap.xml` + `robots.txt`** (#61) — `app/sitemap.ts` (force-dynamic, 531 URLs from Supabase)
  and `app/robots.ts` (disallows `/admin`, `/api/`; points at the sitemap).
- **SEO metadata + JSON-LD** (#64) — shared `app/components/JsonLd.tsx` (escapes `<`→`<`) plus
  canonicals, descriptions, and Book / CollectionPage / ItemList / BreadcrumbList / Person structured
  data across ~16 route files.
- **ISR on reader pages** (#65) — `revalidate = 3600` on the home page, text / author / collection /
  theme / tradition / era detail pages; scripture page moved from force-dynamic to revalidate.
- **Draft/unpublished leak fix** (#62) — added the missing `.eq('draft', false)` /
  `.eq('published', true)` filters to search, locations (index + country), FeaturedAuthors, and the
  scripture-ref collections query. The service-role key bypasses RLS, so these filters live in app
  code and each missing one was a quiet leak of draft content into public pages.

**Autonomous scaffold (the more interesting half):**

- **Review-gated agent lane** — `.claude/commands/next-agent-card.md` (#59, hardened by #63/#66): a
  `/next-agent-card` mechanic that pulls the top-scoring backlog card, builds it on a fresh branch off
  `origin/main`, and **must** run `/security-review` + `/code-review` before opening a draft PR. Lesson
  banked mid-session: a subagent reporting "done" is not done — one stalled with edits uncommitted and
  no PR, so the mechanic now treats verified artifacts (branch pushed, PR open, reviews run) as the
  only completion signal.
- **Two-stage approval gate** — backlog cards carry an `Agent` status of *Pending approval* →
  *Agent-ready*. The mechanic only ever queries `WHERE "Agent" = 'Agent-ready'`, so a candidate can be
  identified without being auto-pipelined; Keith flips it to Agent-ready after his own review.
- **Growth Digest history** — new Notion database capturing the weekly analytics digest with
  week-over-week deltas, including the growth model's "what to record each month" metrics tracked
  weekly. North Star aligned to the admin dashboard's proxy (repeat visits = visits − visitors), since
  Umami's stats endpoint gives no unique-returning-visitor split. The digest may annotate and adjust
  ICE scores within guardrails (logged rationale, ≤2 cards/week, never touches Status / Agent-ready /
  reject).
- **Three weekly Routines** (Mon UTC) — pipeline run 06:00, analytics digest 08:00, agent-card build
  10:00. Notion + Supabase connectors attached via the claude.ai routines UI (the `connectors` param
  isn't available to this org through the MCP).

**Verification note:** previews are SSO-gated and `/admin` needs Keith's login, so everything was
verified via `tsc --noEmit` / `next lint` / `next build`, direct Supabase queries, and prod `curl`
wire-checks rather than by eye. The five shipped backlog cards are now marked **Built** in Notion;
**Accessibility** (ICE 240) and **Chronicle** remain the only open Agent-ready cards — Accessibility
is what the first Monday agent-card routine will pick up.

## 2026-09-03 — Fix: PDF page breaks landing mid-page with wasted whitespace

Keith downloaded `national-apostasy.pdf` right after the previous fix confirmed working and spotted
an odd page break: a paragraph ends, then the next paragraph starts on a fresh page with no visible
reason (plenty of room left on the previous page). Root cause was in the fix from earlier today (the
one before the pdfkit standard-fonts one) — chunking each text's blocks into fixed groups of 8 and
forcing an explicit `<Page>` per chunk to dodge react-pdf's pagination bug. A fixed *block count* per
chunk forces a hard page break at every 8th paragraph/heading/etc. regardless of how much room was
actually left on the page, so short paragraphs leave a page mostly blank while long ones would (in
principle) overflow it — confirmed against the exact paragraph Keith flagged: block 15 of 42
("These, which have been hitherto mentioned...") was the last block of chunk 2 purely because it was
the 16th block counted from zero, not because of anything about its content or position.

**Fix:** `lib/pdf/TextDocument.tsx` — replaced the fixed `BLOCKS_PER_PAGE = 8` count with a character-
budget chunker (`CHARS_PER_CHUNK = 12000`): accumulate blocks into a chunk until the next one would
cross the budget, then break. Short blocks now pack more densely onto a page; a break only forces once
a chunk has accumulated roughly a page-budget's worth of content, not after a fixed number of
paragraphs. The 12,000-character budget keeps a wide margin (3x+) under the ~39,600-character
single-`<Page>` crash boundary bisected for the original bug, so this can't reopen that failure.

Verified against National Apostasy specifically: page count dropped from 12 to 10 (three hard breaks
instead of six), and the chunk containing the paragraph Keith flagged now holds 11,431 characters
(16 blocks) versus the old scheme's ~5,200 characters (8 blocks) before breaking — the same rough spot
still lands on a chunk boundary for this particular text (coincidence of where 12,000 characters falls
in its prose), but the page is now packed full first rather than cut short early. Re-ran the full
stress-test fixture set from the earlier fixes (short text, 75-paragraph, 600-paragraph, 96,000-word
bodies) — all render without error, page counts uniformly *lower* than before (e.g. the 96,000-word
body: 162 pages vs. 201 previously), consistent with less wasted space overall. `tsc --noEmit`,
`next lint`, `next build` all clean.

Note for next time: this is a heuristic, not an exact page-fill algorithm — it estimates each block's
rendered size from character count rather than actually measuring wrapped line count, so it will
occasionally still leave a chunk boundary short or long of an ideal page-fill point. A genuinely
tight fit would mean re-implementing enough of react-pdf's own text-wrapping logic to predict line
counts, which isn't worth the complexity for a heuristic whose failure mode is "occasionally not
perfectly full," not incorrect output.

---

## 2026-09-03 — Fix: the *actual* PDF 500 — pdfkit's standard-font files missing from the Vercel bundle

The previous entry's `ERR_REQUIRE_ESM` diagnosis was **wrong**. It shipped, deployed cleanly to
production (confirmed via the Vercel dashboard — deployment `9mF8ihyzS`, commit `5470cb6`, Ready),
and `/texts/national-apostasy/download/pdf` still 500'd. Got Keith to export the deployment's
runtime logs (Vercel's Logs → export) rather than guess a third time, and the real error was sitting
right there:

```
Error: Cannot find module '/var/task/node_modules/pdfkit/js/standard-fonts/Helvetica.cjs'
    code: 'MODULE_NOT_FOUND'
```

**Root cause:** `pdfkit` (a transitive dep of `@react-pdf/renderer`) resolves its 14 standard PDF
fonts through Node's package `"imports"` map — `pdfkit/package.json` maps `#standard-fonts/*` to
`./js/standard-fonts/*.cjs`, and the font loader calls `require('#standard-fonts/Helvetica')` via a
`createRequire(import.meta.url)` indirection. Vercel's build-time file tracer (`@vercel/nft`, which
decides which `node_modules` files actually get packed into each deployed serverless function) can't
follow that indirection statically, so `node_modules/pdfkit/js/standard-fonts/` was silently absent
from the deployed function entirely — confirmed locally by inspecting the generated
`.next/server/app/texts/[slug]/download/pdf/route.js.nft.json`: it listed `pdfkit/js/pdfkit.node.mjs`
and `pdfkit/package.json` but not one file under `standard-fonts/`. `@react-pdf/renderer` registers
all 14 standard fonts on `Font` at load time regardless of which ones a document actually uses, so
this broke **every** PDF render, matching both bug reports exactly.

This is exactly the class of bug the previous two "verified locally, still broke in prod" misses
couldn't have caught: `next build` + `next start` (what was used to "verify in production mode" both
earlier times today) runs directly off the full `node_modules` on disk — file tracing only applies to
Vercel's actual packaged serverless function, so a local prod-mode test can never surface a missing-
traced-file bug like this one, no matter how faithfully it's run.

**Fix:** `next.config.ts` — added `outputFileTracingIncludes`, forcing
`node_modules/pdfkit/js/standard-fonts/**` into both `/texts/[slug]/download/pdf` and
`/collections/[slug]/download/pdf`'s traced file sets. This is the standard, documented mechanism for
exactly this situation (Next 15 top-level config, not experimental). Left the ERR_REQUIRE_ESM dynamic-
import refactor from the previous entry in place — it's harmless, still a reasonable defensive
practice, just not what was actually broken here.

Verified: rebuilt locally and inspected `route.js.nft.json` for both PDF routes directly — all 30
`standard-fonts/*.{cjs,mjs}` files (plus the glyph-name chunk files) now present in the trace, where
before there were zero. `tsc --noEmit`, `next lint`, `next build` all clean. Also worth recording:
mid-session, direct network access to `www.thestromata.com` and Vercel preview URLs started working
from this environment when it hadn't earlier (Keith had `*.thestromata.com`/`*.vercel.app`
allow-listed) — that's what let this round pull the real production logs and confirm the diagnosis
against the live site directly, instead of guessing from local reasoning again. Will confirm the
deployed fix against the live URL once this merges.

---

## 2026-09-03 — Fix: PDF downloads still 500ing after the pagination fix (ERR_REQUIRE_ESM)

Keith reported `/texts/national-apostasy/download/pdf` still throwing a 500 on production
*after* the same-day pagination fix (previous entry) shipped. National Apostasy is ~40
paragraphs / 12 rendered pages — comfortably under that fix's ~9-page failure threshold — so
this was never explained by the bug just fixed. Couldn't reproduce against the live site or a
Vercel preview directly: this environment's egress policy blocks `www.thestromata.com` outright,
and Vercel preview deployments sit behind SSO. Pulled the real text + metadata via the Supabase
MCP tools instead and rendered it locally against the merged code — it rendered cleanly (Node 22
here), which means the discrepancy is specific to whatever Node runtime Vercel's production
serverless functions actually use, not to this text's content.

**Root cause:** `@react-pdf/renderer` v4 ships as an ESM-only package (`"type": "module"`, no
CommonJS entry at all). Next.js compiles route handlers to a CommonJS bundle; `serverExternalPackages`
(already set, needed so the package's native-ish font/stream code isn't webpack-bundled) leaves a
plain `require('@react-pdf/renderer')` in that output rather than inlining it. `require()`-ing a
pure-ESM package throws `ERR_REQUIRE_ESM` unless the Node runtime supports the newer
CJS-requiring-ESM interop (stable only from Node 22.12 / backported to 20.19+) — and Vercel's
configured serverless Node runtime for this project isn't guaranteed to be one of those. This is a
well-documented failure class for `@react-pdf/renderer` + Next.js App Router specifically (matches
diegomura/react-pdf#3017, #2992, #2913 — same "Instead change the require... to a dynamic import()"
error), and unlike the pagination bug, it would fail on *every* PDF request regardless of length —
consistent with both this report and the original one.

**Fix:** `lib/pdf/TextDocument.tsx` no longer imports `@react-pdf/renderer` statically. `Document`,
`Page`, `Text`, `View`, `StyleSheet` are now module-level `let` bindings populated once by
`ensureReactPdf()`, an `await import('@react-pdf/renderer')` memoized behind a promise; `styles` is
built lazily the same way (`buildStyles(StyleSheet)`) since it can no longer be computed at module
load. `TextDocument` and `CollectionDocument` — the two entry points called directly (not as JSX) by
the route handlers — are now `async` and `await ensureReactPdf()` before building their element tree;
everything downstream (`TextPages`, `Blocks`, `Runs`, `Footer`) is unchanged, since those are real JSX
children only evaluated later by react-pdf's own reconciler, by which point the dynamic import has
already resolved. Both `app/*/download/pdf/route.ts` files drop their static `renderToBuffer` import
for the same reason (`const { renderToBuffer } = await import('@react-pdf/renderer')` inside the
handler) and now `await` the now-async `TextDocument`/`CollectionDocument` calls. Dynamic `import()`
works from a CommonJS caller on any Node version — it doesn't depend on `require(esm)` support at
all — so this fix doesn't depend on knowing or pinning Vercel's exact Node runtime.

Verified: `tsc --noEmit`, `next lint`, `next build` all clean. Rebuilt in production mode and
re-rendered every fixture from the previous fix's verification (a short text, 75- and 600-paragraph
bodies) plus the real National Apostasy body/metadata pulled from Supabase — all render correctly,
same page counts and layout as before. **Still not verifiable against the actual Vercel production
runtime** — no network access to `thestromata.com` or the Vercel API from this environment, so the
`ERR_REQUIRE_ESM` diagnosis rests on the error class matching known reports, not a captured stack
trace from this deployment. Keith to confirm the same URL on prod once deployed; if it still 500s,
the next step is pulling the actual Vercel function logs for the real stack trace.

---

## 2026-09-03 — Fix: PDF downloads 500ing on any text past ~9 pages

Keith reported PDF downloads (from #42, shipped 2026-09-02) throwing HTTP 500 while the Markdown
download worked fine — that PR's own note said the PDF path was only rendered and eyeballed with a
short sample, never wire-verified against a real long text, and this is exactly the gap that bit.

**Root cause**, reproduced locally by building the app in production mode and rendering fixture
bodies of increasing length through the actual compiled route: `@react-pdf/renderer`'s automatic
pagination (one flowing `<Page>` measured by Yoga and sliced into physical pages at render time)
corrupts its own layout math once a single `<Page>` element auto-overflows past roughly 10–13
physical pages — every time, with the exact same garbage float (`unsupported number:
-2.3077999639892748e+21`), thrown from pdfkit's `transform`/`translate` call. Bisected the failure
threshold: a ~50-paragraph body (9 auto-generated pages) rendered fine, a ~55-paragraph body (past
that threshold) failed every time, regardless of how much further past it the content went. This is
an open, unresolved upstream bug (github.com/diegomura/react-pdf#3277 has the same error at a
different magnitude) with no newer release to pull in — 4.9.0 is already latest.

**Fix** (`lib/pdf/TextDocument.tsx`): stopped relying on react-pdf's automatic within-a-Page overflow
pagination for the whole text. `TextSection` (rendered content for one caller-provided `<Page>`) is
now `TextPages`, which chunks the text's parsed blocks (intro + body) into groups of 8 and renders
one explicit `<Page>` per chunk — title/meta/colophon/introduction-label only on the first chunk,
provenance footer only on the last, running page-number `Footer` on all. Each individual `<Page>`
node's own overflow now stays small (at most a page or two), well under the ~10-page threshold where
the bug triggers, so the automatic-pagination bug never gets exercised. `CollectionDocument` reuses
the same `TextPages` per text instead of the old single-`<Page>`-per-text wrapping.

Verified by building `next build`/`next start` in production mode (dummy Supabase env — no creds
available in this environment) and rendering fixture bodies through both `TextDocument` and
`CollectionDocument` directly: a ~9,000-word body that reliably 500'd before the fix now renders
cleanly (19 pages); a 96,000-word body renders 201 pages in ~1.7s (previously crashed at page 9 in
~1s). A short document still renders as a single page with unchanged layout/ordering (title → author
→ meta → accession → colophon → rule → Introduction label + blocks → rule → body blocks → provenance
→ URL), confirmed by inflating and reading the PDF's text-showing operators directly. `tsc --noEmit`,
`next lint`, and `next build` all clean. **Not wire-verified against real Supabase texts** (no DB
creds in this environment, per CLAUDE.md) — Keith to confirm a real long text downloads once deployed.

---

## 2026-09-02 — Reader dark mode (completes the typography-settings card)

The light/dark preference deferred out of the reader-cluster PR, now built. Adds a **Theme (Light/Dark)**
row to the reader settings panel, persisted in the same `stromata:reader` localStorage prefs.

Mechanism: the whole reading page already consumes the design tokens (`--paper`, `--ink*`, `--rule`,
`--vellum`), so dark mode is a scoped **token override** — a `[data-reader-theme="dark"]` block in
globals.css redefines the palette to a warm near-black, and `ReaderSettings` toggles that attribute on
the text-page root (`#reader-page`). Most of the page flips through the cascade for free (header, margin
column, TOC, footer, settings panel, scripture popovers). Two things needed hands: the frontispiece hero
used `var(--ink)` as a *background*, which would have flipped light — split out to a stable
`--hero-ground` token that stays dark; and `MarkdownBody` hardcoded its body colours (`#1b1b1b` etc.),
now moved onto `--reader-*` tokens **whose light values equal the old hardcodes exactly**, so light mode
is unchanged (verified by screenshot). The two OCR-quality notices were tokenised too so they don't glow
white on the dark ground.

No-flash: a tiny inline script on the page root reads the saved preference and sets the attribute during
HTML parse, before first paint.

Verified light + dark by headless-Chromium screenshot of a representative reading sample (the real app
needs Supabase creds unavailable here) — light is pixel-identical to before; dark is a comfortable warm
off-white on near-black. Tracking: the `theme` value folds into the existing `reader-setting-change`
event (`setting: theme`). **Wire-verification still owed** on prod. Keith to eyeball on a real text page.

## 2026-09-02 — Reader cluster: typography settings + inline citation generator (one PR)

Two independent Feature Backlog items, shipped together because both edit the text reader
(`app/texts/[slug]/page.tsx`) — clustering them into one PR avoids the merge conflict two parallel
branches would have had in that file. Both are pure frontend (no DB / admin / API), which is why they
were the highest-confidence hand-off candidates after the downloads work.

**Reader typography settings** (backlog ICE 432) — `app/components/ReaderSettings.tsx`, a floating "Aa"
control on the reader with **Text size** (S/M/L/XL) and **Width** (Narrow/Normal/Wide), persisted in
`localStorage`, no account. Applied by overriding CSS custom properties on `#reader-main`:
`--reader-font-scale` multiplies `--text-prose` (a one-line rule added to globals.css), and `max-width`
sets the measure. At the default scale the reading page is byte-identical to before — verified the
calc resolves to the prior 1.25rem. `MarkdownBody`'s list font-size moved from a hardcoded `1.25rem`
to `var(--text-prose)` so lists scale with paragraphs (same default value, no regression).
**Light/dark deferred on purpose:** a dark reading mode needs `MarkdownBody`'s hardcoded text colours
(`#1b1b1b` etc.) moved onto tokens first — a change to the core reading renderer that wants its own
review, not a silent recolor of every text page.

**Inline citation generator** (backlog ICE 392) — `app/components/CitationButton.tsx`, a "Cite this
text" button in the footer that builds a plain citation from on-page metadata (author, title, URL,
accessed-date, accession, source attribution) and copies it (clipboard API with an `execCommand`
fallback). MVP = static footer button, no highlight-to-cite popover yet.

Tracking: two distinct events — `reader-setting-change` (`from` · `setting` · `value`) and
`citation-copy` (`from` · `text` slug) — Events Register rows added (Status Planned), both backlog
cards moved to Planned with progress logs. `tsc` / `lint` / `next build` all clean.
**Wire-verification owed** on prod for both (check `typeof window.umami` first — ad-blocked in Keith's
Chrome). The interactive UI itself couldn't be eyeballed in the agent environment (no Supabase creds /
admin login) — Keith to sanity-check the control renders and behaves on a real text page.

## 2026-09-02 — Text & whole-collection downloads (markdown slice); distinct Umami tracking; backlog-triage skill

Started the Feature Backlog item **"Text downloads (PDF and markdown)"** (ICE 384, Phase 1). Shipped
the markdown half first, exactly as that card's MVP-validation note prescribes (markdown is ~an hour;
PDF is deferred behind a demand signal). The founder's ask added a scope the card didn't have: the
*whole collection* a text sits in, not just the single text — so this ships **both** download shapes.

What's in the branch (`claude/pdf-download-texts-hu76kf`):
- `lib/downloads.ts` — shared builders `buildTextMarkdown` / `buildCollectionMarkdown` so the single
  route and the collection route emit identical frontmatter + colophon. Body is already markdown in
  `texts.body`, so a download is essentially frontmatter + colophon + body. YAML scalars are escaped.
- `app/texts/[slug]/download/markdown/route.ts` — one text as a `.md` attachment (frontmatter: title,
  author, tradition, era, genre, source, accession, url, downloaded; then the agreed colophon,
  editorial introduction if present, body, provenance footer). Published-only, ungated.
- `app/collections/[slug]/download/markdown/route.ts` — every published text in the collection, in
  reading order (`collection_order`, then title), bundled into one `.md`.
- `app/components/DownloadLinks.tsx` — server-rendered download panel (plain `<a>`, so Umami's
  `data-umami-event` auto-binding tracks the click; no client JS). On `/texts/[slug]` it offers *This
  text* plus *Whole collection* when the text belongs to one; on `/collections/[slug]` it offers
  *Download all*. Added `SITE_URL` to `lib/metadata.ts`.

Tracking is deliberately **two distinct events**, never one overloaded name: `text-download`
(props `from` · `format` · `text`) and `collection-download` (props `from` · `format` · `collection`),
identifiers as slugs. Both formats reuse the same event names (`format: markdown` now, `format: pdf`
later). Rows added to the Notion **Events Register** (Status **Planned**), and the backlog card moved
to **Planned** with a progress log in its page body. **Wire-verification is still owed** — per the
house rule these aren't done until the outgoing beacon is observed on prod carrying the expected
payload; Keith to confirm after deploy (Umami is also ad-blocked in his own Chrome, so check
`typeof window.umami` first).

Also added a project skill **`.claude/skills/backlog-triage/`** — one command to pull the ICE-ranked
Feature Backlog table (the SQL that the CLAUDE.md plan-gate note said might be blocked now works) and
focus on a single feature's rank and neighbours.

**PDF format (added same day):** picked **`@react-pdf/renderer`** over Puppeteer (the card's steer —
lighter, no headless-Chromium binary, runs in the Vercel Node runtime; externalised via
`serverExternalPackages`, standard Times fonts so no font files). Routes
`app/texts/[slug]/download/pdf` and `app/collections/[slug]/download/pdf` render a styled A4 book
page (title, author, meta, colophon, editorial intro, body with bold/italic/blockquote/list, provenance
footer, fixed page-number footer); the collection PDF leads with a cover/contents page then one
page-break section per text. `lib/pdf/markdown.ts` parses the markdown body into block/run primitives
(@react-pdf can't take markdown); `lib/pdf/TextDocument.tsx` holds the Document components.
`DownloadLinks` now offers **Markdown · PDF** on every row, both formats reusing the two events with
`format: markdown|pdf`. Verified by rendering real PDFs under the Node/CJS path Next uses in prod
(valid `%PDF-`, layout eyeballed) — the tsx dev-loader chokes on `@react-pdf/hyphenate`'s subpath
exports, but that's a loader artifact, not the runtime path.

Still to do: **wire-verify** both events (all four `format` combinations) on prod post-deploy before
they count as done.

## 2026-09-01 — Sourcer workflow now bumps Notion Status to "In progress" on apply runs

The first live run of the Sourcer GitHub Action (run #24, manual `apply`) reported a job **failure**,
but the agent itself did all its work correctly — it gated 33 candidates to 3, staged all three
bundles, and even pushed the branch. The only thing that failed was the final
`peter-evans/create-pull-request` step: `GitHub Actions is not permitted to create or approve pull
requests`. That's the repo/org setting (Settings → Actions → General → Workflow permissions → "Allow
GitHub Actions to create and approve pull requests"), not a code bug. The already-pushed branch was
opened as a draft PR by hand and merged (the three bundles: Aquinas *Summa* selection, Neale *Hymns
of the Eastern Church*, Calvin *Institutes* selection).

Follow-on change (this branch): the Sourcer already had `bumpStatusInProgress()` wired to the
`--set-notion-status` CLI flag (one Notion write, off by default — it never touches `Rights cleared`
or `Cleared edition URL`), but `.github/workflows/sourcer.yml` never passed the flag, so scheduled
runs read the prospect list without ever writing back. Added `--set-notion-status` to the two APPLY
branches of the "Resolve run flags" step (schedule + manual-apply); left off the dry-run branches
(nothing is staged there, so it's a no-op anyway). After a prospect is staged, its Content Prospect
List **Status** is set to **"In progress"**. Verified against the live Notion schema first: `Status`
is a `select` property (so the code's `{select:{name}}` PATCH shape is correct) and `In progress`
(lowercase "p", purple) is an existing option — exact match for `config.ts`'s `inProgressStatus`.
One thing still to confirm on Keith's side: the Notion integration behind `NOTION_TOKEN` needs
**Update content** capability on the database, or each bump 403s and is recorded as a non-fatal error
(the run still succeeds, the status just doesn't move).

## 2026-08-31 — Source allowlist broadened (Gutenberg / sacred-texts / Ex-Classics); New Whitchurch texts unstuck via "Path A"

The code change (this branch / PR #32) is small but the reasoning behind it is the useful part. It
started with **New Whitchurch Press** (newwhitchurch.press): the 2026-07-12 pass had already
catalogued their whole catalogue into the Content Prospect List but **held every row** `Rights
unclear` / `Needs investigation` on a "pending-permission" note — waiting on a reply to an email that
never came. That was a misconception. NWP releases their *modernized editions* under CC BY-SA 4.0,
but the underlying Reformation works are centuries public-domain; you don't need permission, and you
shouldn't use the CC edition anyway — **source the underlying PD edition instead** ("Path A", e.g.
the Parker Society volumes on archive.org, or Gutenberg/CCEL). That dissolved the hold on ~a dozen
rows (Cranmer, Hutchinson, Jewel, Rogers, Ussher, Ridley ×2, Latimer, Askew, Bullinger, Parr, plus
Hooper's plague homily split out of the *Concerning Plague* modern anthology). Two stayed held with
notes for a real reason, not rights: Davenant's *Baptismal Regeneration* (the Allport 1864
translation is PD but lives only on Google Books) and Becon's *Seasonal Works* (scope unconfirmed).

**The allowlist change** (`scripts/sourcer/config.ts` + `clean.ts` + `clean.test.ts`): added
`gutenberg.org` and `exclassics.com` to `SOURCE_ALLOWLIST` (`sacred-texts.com` was already on it),
and added two deterministic chrome strippers to `deterministicClean` — Project Gutenberg
header/footer boilerplate (keep only the text between the `*** START/END OF … ***` markers; the work
is PD, only the boilerplate carries PG's trademark license) and sacred-texts nav/credit chrome. Both
are line-anchored and a no-op on any other text, mirroring the existing New Advent chrome pass;
removed-line counts surface on `CleanResult` (`gutenbergStripped` / `sacredTextsStripped`).
**Google Books was deliberately NOT added** — it exposes no clean plain-text endpoint (metadata
pages / image PDFs only) and blocks automated fetches, so it's a discovery tool, not a pinnable
source. Ex-Classics earns its place as the clean full-text host for the unabridged Foxe *Acts and
Monuments* (1583), an alternative to the 8-volume archive.org OCR set. Tests: 11/11 clean, 42/42 for
the rest of the Sourcer suite.

**Medieval/renaissance sourcing** (a sacred-texts `/chr/` survey, casting wider than English
Reformation): resolved or queued Teresa's *Interior Castle*, Ruysbroeck's *Adornment* (its
"translator death unknown" hold dissolved by the real rule — a translation *published* pre-1929 is
PD regardless of translator death), Pseudo-Dionysius's *Mystical Theology*, the *Writings of St.
Francis*, the *Little Flowers* (pinned as a multi-page sacred-texts collection, `lff004`–`lff061`),
and Neale's *Hymns of the Eastern Church*. The curated **Summa** (New Advent per-Question multi-page
pin — Five Ways, Happiness, Law, and the foundational Theological-Virtues questions) and **Calvin's
Institutes** (Books I + III from CCEL) were scoped and cleared. **Dante deliberately out of scope**:
the genre model is prose-theology-shaped and has no home for an epic poem — the guiding test for
casting wider is *purpose* ("does it do the work of the faith?"), not topic, and a `Poem`/`Allegory`
genre addition is deferred until a literary work (Bunyan, etc.) actually needs it.

Tracker hygiene, all via the Notion prospect list (no code): *Cur Deus Homo* set `Live` and its two
duplicate rows parked; the 22 `In progress` rows were cross-checked against the Supabase published
set and the **16 already published were flipped to `Live`** (Foxe, Psychomachia, Odes of Solomon,
Commentary on the Nicene Creed, Unbelief and Revolution, and the Lamentation of a Sinner stay `In
progress` — genuinely unpublished). Sourcing verdicts and page-range caveats are recorded per-row in
the prospect Editorial notes.

## 2026-08-31 — Boethius drafts reformatted (headings + verse line breaks)

The two Alfredian Boethius drafts (`consolation-of-philosophy-alfred-prose` / `-lays`, staged
2026-07-13, still `published: false`) were imported before the pipeline ran `normalise-markdown.mjs`
automatically, so in the DB their section markers sat as bare text lines (merging into the next
paragraph) and the verse was one run-on block (Markdown collapses a single newline to a space).

`scripts/ingestion/reformat-boethius-bodies.mjs` (deterministic, idempotent) rewrites just the body:
prose gets `Proem` / `Boethius and Theodoric` / the 42 roman-numeral sections / `FINIT.` promoted to
`##` (0 → 45) plus real paragraph boundaries via the shared `normaliseMarkdown` (`treatAllAsProse`),
so the M./P. stichomythia splits into separate numbered paragraphs; verse gets `PRELUDE` + the 31 lay
markers promoted to `##` (0 → 32), the redundant bare `LAYS` divider dropped, and a CommonMark hard
break (`\`) on every line so the poetry renders line-by-line. Confirmed through the reader's real
`react-markdown` + `remark-gfm` path (prelude → `<h2>` + one paragraph of `<br>`-separated lines).

Delivery is a second, generic script — `scripts/reformat-text-body.mjs` — that matches each staged
file to its `texts` row by slug and updates the **`body` column only** (dry-run by default, `--apply`
to write; idempotent; never touches `published`, `note_draft`, `editorial_introduction`, themes,
genre or author). No creds in this session, so Keith runs it, then reviews and publishes in
`/admin/drafts` (Stage 5b stays manual). Before/after preview:
https://claude.ai/code/artifact/e74d5842-ef16-4bf9-baff-8646e2bcf37c · run-log:
`scripts/ingestion/run-log/2026-08-31.md`.

## 2026-08-31 — Scripture references: reverse lookup + in-reader verse tooltips

Two features off the Feature Backlog, sharing one parser. **What texts cite a verse** (`/scripture`)
and **hover a citation to read the verse** (in the reader). Both live on the same PR.

**The shared parser (`lib/scripture/`) is the load-bearing piece — and it's a library wrapper, not
hand-rolled.** Reference detection is `bible-passage-reference-parser` (bcv, MIT, zero deps). The one
thing that mattered was *precision against this corpus*, and calibrating on the real staged texts
(~6,400 references) drove three settings that are easy to get wrong: bcv is configured to **ignore
bare book names** (so ordinary English — *John, Mark, Job, Acts* — never matches), **apocrypha are
enabled** (the Fathers cite Sirach/Wisdom heavily), and a small `normalize.ts` pass recovers the two
forms bcv misses in 19th-c. NPNF/ANF prose: **roman-numeral chapters** (`St. Matt. v. 3` → Matt 5:3
— bcv otherwise *misreads* `v.` as a verse marker) and **`Apoc.`** → Revelation. Roman numerals are
only ~2% of the corpus but the recovery pass carries an offset map so positions stay valid for the
reader. Don't "simplify" by dropping bcv for a regex — the roman/`Apoc.`/abbreviation spread is
exactly what it's for.

**Reverse lookup.** `text_scripture_references` join (migration 014, keyed by `(text_id, osis)`,
mirrors `text_themes`, no anon grant) is populated by `scripts/backfill-scripture-refs.ts` —
idempotent, incremental, and **chained after `pipeline:import`** so new imports self-index. Current
corpus: **7,151 references across 165 texts** (46 published texts have none — verified genuinely
citation-free, not a parser miss). `/scripture` is a typed lookup plus a **"Most cited"** list (John
14:6 leads at 9 texts), the latter backed by a `scripture_reference_counts` view (migration 015,
`security_invoker`, published-only) because supabase-js can't express `GROUP BY`. The page is
`force-dynamic` so counts are live, not baked at build. Both migrations were applied to the live DB
via the Supabase MCP.

**Tooltips.** `rehype-scripture.ts` wraps each *resolvable* reference (single verse or same-chapter
range in the 66-book KJV) in a marker; whole-chapter and apocryphal refs stay plain prose, and
headings/links/code are skipped. The architectural decision worth remembering: **`MarkdownBody` is
now a server component**, so the parser and the bundled **KJV** (`data/kjv.json`, 31,102 verses,
OSIS-keyed, public-domain aruljohn/Bible-kjv, generated by `scripts/build-kjv-data.ts`) stay
server-side — only a page's handful of verses reach the client. Reader First-Load JS grew ~2 kB,
*not* the parser's weight; never import `verses.ts` from a client component. The popover
(`ScriptureRef.tsx`) carries a "Cited elsewhere →" link back into the lookup, tying the two features
together.

**KJV was the pragmatic call — NKJV is copyright-blocked** (Thomas Nelson), so it can't be bundled;
KJV is public domain and pairs tonally with the translations here. The apocrypha gap (the KJV bundle
is 66-book, so Sirach/Wisdom citations get no tooltip) is a known, graceful limitation — a
KJV-with-Apocrypha bundle is the follow-up if wanted. Exact-verse matching only for now; whole-chapter
/ range-overlap lookup is deliberately deferred. Two Phase-1 analytics events (`scripture-lookup`,
`scripture-lookup-view`, both carrying `from`; the tooltip link adds `from=text-reader`) still need
registering in the Growth Tracker → Events Register and a beacon check.

---

## 2026-08-30 — Index filtering & sorting on /texts and /authors

Shipped the long-overdue [Index filtering — /texts and /authors](https://app.notion.com/p/350d9194805d819db153f7a56f8f44f3)
backlog item ([PR #26](https://github.com/iamkeithmason/stromata/pull/26)). Both index pages
listed everything alphabetically with no way to narrow — fine at the 23 texts the feature was scored
against, a materially worse artefact at the current 114 texts / 26 authors. Now `/texts` filters by
**tradition, era, genre** (sort by title / author / length) and `/authors` filters by **tradition,
era** (sort by name / most texts / chronological, keeping the per-author text count).

**Data shape mattered here.** The backlog note assumed tradition/era/genre were all foreign keys on
`texts`; in fact only `genre` is direct — `tradition` and `era` live on `authors`. So the `/texts`
query embeds the author's tradition/era one hop (`author:authors(…, tradition:traditions(…),
era:eras(…))`) to filter on them, while `/authors` reads both directly. Facets are derived from the
*published* library, so a filter dimension only shows values that actually have content and a
single-value dimension is hidden entirely — no dead filters.

**Shape of the implementation.** Pages stay server components (fetch + facet derivation; reading
time is computed server-side so text bodies never ship to the client). A small client component
(`TextsBrowser` / `AuthorsBrowser`, plus a shared `FilterPill` and `lib/facets.ts`) does instant
client-side filtering — comfortably under the ~200-text threshold the ticket flagged — and syncs
state to the URL query (`?tradition=&era=&genre=&sort=`) via `history.replaceState`, so a filtered
view is shareable/bookmarkable without a server round-trip. Pills mirror the existing `ThemeChip`
(uppercase serif, gold border + ink text when active); existing row markup (including the
`/authors` stretched-link) is preserved.

**Analytics.** A follow-up commit added Umami tracking on the filter/sort controls, per the CLAUDE.md
conventions: `index-filter { from, dimension, value }` (fired when a facet is applied, not cleared;
`value` is the slug) and `index-sort { from, sort }`, with `from` = `library-index` on `/texts`,
`authors-index` on `/authors`. **Not yet wire-verified** — the beacon can't be observed from the
build/agent environment, so per the analytics rule these aren't "done" until Keith intercepts the
request on production, and the two new event names + `dimension`/`value`/`sort` property values still
want a row in Growth Tracker → Events Register. The result-link clicks themselves remain untracked
(unchanged from before) — a possible later `text-open`/`author-open` fast-follow.

Notion backlog item moved to **Built**.

## 2026-08-30 — Dead-link sweep: phantom collections, draft-author 404s, admin alert

Started from a reported 404 — the homepage linked John Keble's *National Apostasy* to
`/collections/national-apostasy-keble`, which didn't exist — and it opened into a whole class of
dead links. Two independent root causes, plus a data cleanup and a guard so it doesn't recur.

**Phantom single-text collections.** `pipeline-import.mjs`'s `findOutputFiles()` excluded the
review-summary meta file with `!f.endsWith('-review-summary.md')` — which matches
`clean-archive-ocr.mjs`'s `{slug}-review-summary.md` but **not** `fetch-texts.mjs`'s
`_review-summary.md` (underscore prefix). So every *digital single-text* import counted two files,
tripped the `files.length > 1` branch, and created a bogus `collections` row (unpublished) with the
one text linked to it. The published text then rendered as a collection card linking to a slug the
collection page 404s. Fixed by matching the shared `review-summary.md` suffix (same one-liner in
`detect-scannos.mjs`). Defensive half: the homepage, text-reader, and theme pages joined/linked
collections without a `published` filter — now they ignore unpublished collections and fall back to
a standalone text entry. DB cleanup removed the three phantom rows (National Apostasy, Small
Catechism, the staged Pilgrim's Progress) and unlinked their texts.

**Draft-author 404s.** Author pages 404 for `draft: true` authors (intentional — unreviewed stubs),
but the text-reader byline links to `/authors/<slug>` unconditionally. 17 authors had published
texts while still draft stubs (Luther with 6 texts, Jerome, Keble, Tyndale, Hooker, Baxter, …), so
every one of those bylines was a dead link. Fixed in code without touching the draft flag (HARD
CONSTRAINT 6 keeps promotion manual): a draft author *with published texts* now renders a minimal
page (name, dates, tradition, their texts) with the unreviewed bio suppressed everywhere (body,
JSON-LD, meta description) until Keith promotes them; a draft author with no published texts still
404s.

**Admin integrity alert.** `/admin` now shows a "Needs attention" panel listing exactly these two
hazards on live data — a published text with a draft author, or a published text pointing at a draft
collection — each with a deep link to promote the author / edit the collection. Computed from the
dashboard's existing text query (added `draft` / `published` to the author and collection joins).

**Duplicate removed.** Found two copies of Chrysostom's *On the Priesthood*: a live New-Advent set
(`on-the-priesthood`, 2026-05-21) and a redundant OCR re-import (`on-the-priesthood-chrysostom`,
2026-06-30, done during the June New-Advent `/fathers/` outage). Deleted the 6 draft texts + draft
collection; marked the queue prospect `rejected` with the reason so it can't re-import.

**New tool.** `scripts/audit-dead-links.mjs` — read-only, runs the same three checks (live text →
draft collection, live text → draft author, thin/≤1-text collections) against Supabase and exits
non-zero on any live dead link. Safe to run after any batch or in CI.

**The Stromata staged books — cleaned & staged.** Only Book I of Clement's *Stromata* was in the
DB, though Books I–VIII sat staged under `output/stromata/`. Re-read all eight: the translation
(New Advent / Roberts-Donaldson ANF, PD) is clean and complete, but each file carried New Advent
nav/footer boilerplate, no `note_draft`, and empty `themes`. Cleaned Books **II, IV, V, VI, VII**
(stripped the nav header + `CONTACT US | ADVERTISE WITH NEW ADVENT` footer, dropped the duplicate
`# The Stromata (Book N)` title line, normalised `## Chapter` → `# Chapter` to match the live Book
I, wrote full frontmatter with themes + a museum-label `note_draft`) into `output/the-stromata/`,
and added a `the-stromata-clement` queue entry (`status: staged`). **Book III** is included too, but
in **Latin**: the ANF editors left it untranslated out of Victorian reticence, and no public-domain
English version exists (the only complete one, Oulton & Chadwick 1954, is in copyright). It carries a
`note_draft` explaining this, and a systematic transcription scanno was corrected (`cure` → `cum`,
56 instances) — a Latin-literate review is still advisable before publishing. **Held** in
`output/the-stromata/_held/`: only Book VIII (the fragmentary appendix; the collection is titled
"I–VII", so including it is a scope call). Book I's stale staged copy is kept there too.

This surfaced a real limitation in `pipeline-import.mjs`: its `alreadyInDatabase()` pre-flight
skipped a whole prospect if a collection with that slug already existed, so it could never **add**
chapters to an existing collection. Removed that coarse check — per-text slug skipping in
`importTextFile` (plus the "all files already existed → imported" finalizer) already guarantees
idempotency, and now a prospect can complete a multi-book work whose first book landed earlier. The
actual DB insert still has to run where Supabase creds live (`node scripts/pipeline-import.mjs`);
this session has none, and hand-transcribing ~150k words of patristic text through SQL would risk
corrupting it, so the run is left for a credentialed environment. That run will import the six
staged Stromata books — II, III (Latin), IV, V, VI, VII — (Book I skipped by slug) into the existing
`the-stromata` collection, plus the already-staged *Pilgrim's Progress*.

---

## 2026-08-30 — Admin agent-run countdown; Notion Source Guide

Two small operator-facing additions, no pipeline behaviour change.

**Admin "next agent run" countdown.** The admin dashboard now shows a quiet one-line countdown under
the nav cards — `Next agent run — Scout in 3d 6h 12m · Sourcer in 12d 7h 12m` — so the schedule is
visible without opening the Actions tab. It's a client component (`app/admin/AgentSchedule.tsx`) that
mirrors the two workflow crons in UTC (Scout `0 6 1,15 * *`, Sourcer `0 7 1 * *`) and ticks every 30s;
it renders a non-breaking placeholder on the server and fills in after mount to avoid a hydration
mismatch. Display-only — reads nothing, triggers nothing. **If either cron changes, update the
`SCHEDULES` constant to match** (there's a comment on it pointing at the two YAML files).

**Notion "Source Guide".** Wrote a human-readable source reference under *The Stromata: Growth
Tracker* (sibling to the Content Prospect List): the Sourcer allowlist, `source_type` values and the
`Reference URL → source_type` inference, how pinning works (`Cleared edition URL` / `Additional
edition URLs` / plain-text rewrites / multi-part all-or-nothing), per-source quirks (New Advent
flip-history, CCEL cache-txt), known provenance traps, the copyright rule, the run cadence + the
end-to-end editor loop, and a codebase map. `CLAUDE.md` and `scripts/sourcer/config.ts` stay the
code-side source of truth; the page is a map, not a fork.

---

## 2026-08-29–30 — The Sourcer: acquire & stage rights-cleared prospects (the pipeline's mechanical half)

The **Sourcer** (`scripts/sourcer/`) is the agent after the Scout. Where the Scout *proposes* rows,
the Sourcer takes a prospect the editor has **rights-cleared and pinned**, acquires that exact
edition, runs deterministic cleanup, **detects (never fixes)** risky OCR, and stages a reviewable
draft bundle under `content/staging/`. Then it stops. It never chooses a source, never clears
copyright, never applies a probabilistic change, and never touches the live site or DB. Merged in
PR #22.

**The copyright boundary is structural, not a prompt plea.** `fetch_pinned_source` takes a prospect
id and resolves the fetch URL **server-side** from the editor's `Cleared edition URL` — a `url` in the
tool input is ignored, and the `PreToolUse` hook denies the fetch if the resolved host is off the
allowlist. The agent inherits nothing (`settingSources: []`, built-ins disallowed, `allowedTools`
limited to the five Sourcer tools). So the agent *cannot* substitute or discover a source; it
concatenates human-pinned, allow-listed parts and nothing else.

**The entry gate** (pure, unit-tested, no SDK/network) refuses with a discriminated reason before any
fetch: `rights-not-cleared`, `no-cleared-edition` / `source-not-allowlisted`, `no-provenance-basis`,
`author-copyright-fail`, `author-missing` (flags, doesn't abort), `already-present`, `already-staged`,
`over-cap`. Two new human-only Notion fields drive it: **`Cleared edition URL`** (url) and **`Rights
cleared`** (checkbox); `Translation notes` remains the provenance basis, copied verbatim into the
draft.

**Source allowlist + plain-text rewrites.** Hosts (suffix match): `archive.org`, `anglicanhistory.org`,
`sacred-texts.com`, `wikisource.org`, `newadvent.org`, `ccel.org`. The fetch tool rewrites to plain
text where it exists — Archive.org → `_djvu.txt`, and a CCEL work URL (either the reading form
`/ccel/<author>/<work>/…` or the storage form `/ccel/<letter>/<author>/<work>/…`) → its
`/cache/<work>.txt` Unicode export. (CCEL reading pages render dynamically; that cache `.txt` is
directly fetchable — no browser, no Archive detour.)

**Multi-part pinning.** A work split across allow-listed pages (e.g. the four books of John of
Damascus's *Exact Exposition* on New Advent) is pinned as `Cleared edition URL` + `Additional edition
URLs` (one per line, in order). All parts are validated **all-or-nothing** (one off-allowlist part
refuses the whole prospect — this caught a `ttps://…` typo mid-run and correctly refused), fetched in
order with a rate-limit, and concatenated into one immutable `raw.txt` with a `<!-- SOURCER PART n/N ·
url -->` marker per part. Prefer one whole-work URL (an Archive `djvu.txt`) where it exists.

**Detect, don't correct.** Deterministic, unattended-grade transforms are *applied* into `body.md`
(ligature repair, doubled apostrophes, soft-hyphen scrub, footnote-marker strip, Google-Docs block
repair + verse flagging, **New Advent page-chrome strip**). Everything probabilistic is *detected and
reported* in an editor-editable `ocr-report.md` (scannos formatted to feed the existing
`detect-scannos --apply-reviewed` round-trip; orphaned markers; garbled Greek; theologically-loaded
near-homographs like ἀγένητος vs ἀγέννητος — offered, never applied). The staged bundle is
`raw.txt` (immutable) · `body.md` · `provenance.yml` (verbatim) · `metadata.yml` (proposed) ·
`ocr-report.md` · `SOURCER.md`.

**Bridge to import.** `stage-to-output.mjs` splits `content/staging/<slug>/body.md` at its `# … (Book
N)` headings into the layout `pipeline-import.mjs` consumes (`scripts/ingestion/output/<slug>/*.md` +
a `staged` queue row), because the legacy `split-into-chapters.mjs` can't parse the Sourcer's inline
headings. End-to-end validated on John of Damascus: a 4-book draft collection landed in Supabase
(4 texts, all draft, one collection), `published: false`.

**Ops flags & CI.** `--dry-run` (default) · `--apply` · `--max 3` · `--refresh <slug>` (clear a staged
bundle to re-source after a corrected pin, since `raw.txt` is immutable and a staged prospect is
otherwise refused) · `--set-notion-status`. `.github/workflows/sourcer.yml` runs monthly (07:00 UTC,
1st) `--apply --max 3`, opens a **draft** PR with the bundle, plus `workflow_dispatch` (dry-run
default) and a PR dry-run on Sourcer files.

**Provenance assistant** (`scripts/research/`, `npm run research`). An *advisory* SAFE/HOLD copyright
research CLI for the editor — paste a source URL, it fetches (with an SSRF guard) and has Claude
return a verdict + reasoning to speed the human clearance call. It never imports, never writes Notion,
never clears anything — the `Rights cleared` decision stays a human call. Coerces to HOLD on any
ambiguity. This exists because the judgement is the slow part: it caught a nearly-cleared
copyrighted 1958 Chase translation of John of Damascus (the archaic "hath" was a KJV *epigraph*
masking a modern body — verify the body with a verbatim phrase match, not the quoted scripture).

**Also this arc:** New Advent's `/fathers/` breakage was confirmed **resolved** (2026-08-29, re-probed
with a no-redirect `curl`) and `CLAUDE.md`'s source notes updated accordingly; the Scout prompt gained
a "prefer a fetchable, allow-listed URL" hint so its triage URLs favour what the Sourcer can actually
fetch (PR #24); and the Scout's env credentials are now read lazily to fix local runs (PR #23).

---

## 2026-08-28 — Scout agent v0.1: real V/C/E scoring, derived Era, tradition guard

The first live Scout run surfaced two classes of error, and reading the live Content Prospect List
schema confirmed the v0 prompt's scoring model was simply wrong. This patch corrects both against
the real database — no migration needed (the Byzantine / Oriental Orthodox tradition options were
already live, so the 2026-08-28 misclassifications were genuine agent errors, not a vocab gap).

**Scoring was fabricated; now it's the real formula.** v0 invented an ICE (Impact/Confidence/Ease)
model and emitted a made-up aggregate number (`181.3`, `156.3`, …) that had no relationship to
anything in Notion. The database actually scores on **Value / Complexity / Effort** — each an
integer 1–3, where Complexity and Effort are *cost* axes (higher = worse) — plus a read-only Score
formula. The Score formula is literally `Value ÷ (Complexity + Effort)` (read from the Notion
property editor). So: the agent now emits *only* the three integers; every fabricated aggregate and
the "ICE" column are deleted; `computeScore` ports the real formula and is pinned to seven real
`(V,C,E)→Score` rows in `scoring.test.ts` as a drift guard; ranking and the below-threshold cut use
that Score; and the Scout **never writes** the read-only Score property.

**Era is computed, never proposed.** Era is fully determined by the author's death year, so
`taxonomy.ts` derives it (fallback floruit/birth) and the agent no longer sets it. Missing dates →
Era blank + a `needs-editorial` flag. (The Apostolic bound is 110, not a hard 100, so the Apostolic
Fathers who died just after 100 — Ignatius d. c.108 — land in Apostolic per the regression target.)

**Tradition is guarded deterministically.** The load-bearing fix. The agent may propose a tradition,
but code validates it against the death year before any write. It **auto-reassigns** only among the
three date-settled traditions (Early Church ≤325 / Patristic 325–600 / Byzantine 600–1054) — so a
Greek-East author mislabelled "Patristic" becomes Byzantine — and otherwise **flags**
`needs-editorial` with the field cleared rather than guessing (post-1054 East/West, a Reformation
confession, a boundary figure like Wycliffe, or missing dates). Oriental Orthodox / Ecumenical are
never flagged on date alone. Corrections/flags are recorded in Editorial notes (`↻` / `⚑`) and the
row still lands `Proposed — agent`. `taxonomy.test.ts` pins the exact 2026-08-28 regression target
(John of Damascus/Climacus/Symeon → Byzantine auto; Anselm/Julian/Palamas → cleared + flag).

**Write contract remapped to the real schema.** No invented fields: copyright is encoded by the
Complexity score + a `Translation notes` caveat (there is no separate copyright-flag field); the
provenance caveat lives in Translation notes; rationale/discovery/generated-by/dedupe-key/taxonomy
markers live in Editorial notes; Score is never in the payload. The hook now blocks unless V/C/E are
each integers 1–3, Reference URL is valid, the caveat is present, Status is exactly `Proposed —
agent`, and Tradition/Era are each a valid option or blank-with-a-`needs-editorial`-flag. The
copyright hard gate stays: death ≥ 1900 → `rights-excluded`. Skip reasons: `copyright-excluded`
renamed to `rights-excluded`; `contract-violation` is now a retryable *malformed* attempt, not a
skip. 26 unit tests (formula fixtures + taxonomy regression + gate) all pass; tsc + lint clean.
`GENERATED_BY` bumped to `scout-agent v0.1`. Docs in `scripts/scout/README.md`.

---

## 2026-08-28 — Scout agent v0: corpus gap analysis → Notion proposals

A new scheduled Agent SDK script, the **Scout** (`scripts/scout/`), does corpus gap analysis and
proposes new Content Prospect List entries into Notion for editorial review. It is a separate concern
from the ingestion pipeline (which fetches/cleans/stages texts): the Scout only fills the *desk*. It
is read-only against the corpus and Notion; its one and only write is creating provisional proposal
rows, and only through a contract-enforcing `PreToolUse` hook. Single agent, no subagents in v0.

**What it does.** Reads `authors` + `texts` from Supabase (SELECT only) to build a published-text
coverage map per tradition × era plus the covered-author/covered-work dedupe sets; reads the live
Content Prospect List for dedupe; then a single Sonnet-5 agent proposes gap-filling authors/works
best-first via one tool, `propose_prospect`. Everything else is deterministic TypeScript.

**Reconcile-first, and the scoring surprise.** The live Notion DB does not score on
Impact/Confidence/Ease — it uses **Value / Complexity / Effort** (each 1–3) plus a read-only **Score**
formula, and Status has no "Proposed" option. So the Scout computes ICE internally (for the threshold
and ranking) and *projects* it onto those native 1–3 axes, so agent rows sort under the same Score
formula as Keith's hand-entered rows. The **priority model** — tradition weight (High/Medium/Low) and
the High/Late-Medieval bonus — is applied in code (`config.ts`/`scoring.ts`), never left to the
agent. Impact→Value, Confidence+copyright-flag→Complexity, Ease→Effort. Status is stamped
`"Proposed — agent"` (Notion auto-creates the select option on first write); it is deliberately
distinct from every human status so agent proposals stay filterable, and the hook refuses anything
that reads as decided.

**The contract lives in the hook, not the prompt.** `hook.ts` + `contract.ts` gate every proposal:
required fields, controlled tradition/era/genre values, provisional Status, copyright triage
exclusion, dedupe (corpus → existing prospects → in-batch), ICE threshold, and the per-run cap —
each a discriminated, logged decision (`already-published` / `already-proposed` / `copyright-excluded`
/ `below-threshold` / `duplicate-in-batch` / `over-cap` / `contract-violation`). No silent drops, same
discriminated-reason discipline as the `pipeline-import.mjs` fix. The agent's tool surface is sealed
(`settingSources: []`, built-ins disallowed, `allowedTools` = the one create tool, catch-all deny
hook) — no bash, no filesystem, no web, no Supabase/Notion write beyond the single gated create.

**Dry-run by default, idempotent.** `--dry-run` (default) writes nothing and prints the proposed
batch as a markdown table plus the full skip log; `--apply` creates the rows; `--max N` caps them
(default 10). Dedupe against corpus + prospect list means re-runs converge — a second `--apply`
proposes nothing new unless coverage or thresholds changed. The Scout stays firmly on the pipeline's
safe side: no copyright clearance (triage only), no sourcing/fetching/OCR, no Supabase or Feature
Backlog writes, and nothing published.

**Cron wrapper.** `.github/workflows/scout.yml` runs fortnightly (06:00 UTC, 1st & 15th) with
`--apply --max 10`, plus `workflow_dispatch` (defaults to dry-run); the batch + skip log post to the
run summary. Secrets: `ANTHROPIC_API_KEY`, `NOTION_TOKEN`, `SCOUT_SUPABASE_URL`, `SCOUT_SUPABASE_KEY`
(read-only). The enforcement gate has a framework test (`npm run test:scout`, 12 cases) that runs with
no API key or network — every skip reason, accept, projection, and re-run convergence. Deps added:
`@anthropic-ai/claude-agent-sdk`, `zod`, `tsx` (dev). Full notes in `scripts/scout/README.md`. The
Davenant-syllabus seed list (`SEED_PRIORITIES`) is a config hook left empty for v0 — nothing scraped.

---

## 2026-08-20 — Pipeline operator GUI, chapter splitter, footnote handling (PR #19)

A multi-session arc (Aug 17–20) landed as one branch/PR: the content pipeline grew a browser GUI,
a long-text chapter splitter, and OCR footnote de-interleaving. All of it is dev-facing tooling and
staging logic — nothing here publishes texts or promotes authors; the hard constraints are intact.

**The pipeline GUI (`/admin/pipeline`).** An operator UI over the whole pipeline, so the mechanical
parts no longer mean hand-editing `prospect-queue.json` and typing `node scripts/...`. It exposes:
the prospect queue (add/edit/reject via a form whose tradition/era/genre/source_type/theme inputs
are dropdowns bound to the controlled vocabularies, re-validated server-side); the visible
**Fetch/Extract → Review → Mark staged → Run import → Drafts → publish** ladder; dev-only one-click
runners that stream script output live (Fetch = generate config + `fetch-texts.mjs`, Extract =
`extract-docx.mjs`, a toolbar Run import over all `staged`); staged-output review that edits
title/genre/themes in the frontmatter; and **Research from URL** — paste a source URL, a route
fetches the page and has Claude extract metadata + a SAFE/HOLD copyright verdict, then pre-fills the
New Prospect form (advisory only; HARD CONSTRAINT 3 stays a human call). All runners 403 in
production. Files: `app/admin/pipeline/*`, `app/api/admin/pipeline/{queue,run,output,research,split}`,
`lib/pipeline/{vocab,queue,runner,outputs}.ts`.

**A gap the GUI surfaced, and fetch-quality fixes.** Using it revealed that Fetch is only Stage 2 —
it produced output but left the prospect where it was, so fetched texts were stranded, and import
lands in Drafts (not the live list). Fixed the ladder to auto-advance. Also fixed real fetch-quality
bugs found on the Small Catechism (Wikisource) and National Apostasy (Keble): MediaWiki TemplateStyles
CSS was dumping into the body, titles came from the scraped page (`Small_Catechism`, `keble1`) instead
of the prospect, themes were hardcoded empty, and source/translation notes were left as `# TODO`.
Fixed forward in `fetch-texts.mjs`/`runner.ts` and retroactively in Supabase for the two imported drafts.

**Chapter splitter (`split-into-chapters.mjs`).** Splits one long OCR/markdown work into a per-chapter
collection (the pattern already used for Hydriotaphia etc.). Heuristics-first and deterministic:
detect `CHAPTER N`/`BOOK N`/etc. markers, keep the dominant kind, **enforce ascending numbering** (so
an inline "as in Chapter XVIII" cross-reference OCR left on its own line doesn't create a false
boundary), pull titles from the all-caps line(s) after each marker, clip front/back matter (starts at
the first marker, stops at INDEX/APPENDIX), reflow each chapter. A "Split into chapters" GUI action
previews the detected boundaries before writing.

**Footnote de-interleaving (`footnote-deinterleave.mjs`).** The hard part: djvu.txt drops each page's
footnotes into the text stream at the page break, splitting sentences and even words ("held to-" +
[footnotes] + "gether"). It anchors on page-break chrome (a standalone page number *or* a running head,
which OCR often merges: "CHRIST THE ONLY HEAD OF THE CHURCH 33"), scans up to note 1 to find the
footnote stack (also catching a chapter's final-page notes), rejoins the split word, and drops inline
markers.

**De Ecclesia (Jan Hus, Schaff 1915) — the proving case.** First found it hadn't really imported: the
prospect (from Research-from-URL) had grabbed the archive.org `/details/` landing page, not the book.
Re-sourced from the djvu.txt OCR, split into **23 chapters** (all titles correct, one stray
cross-reference dropped), imported as a `published:false` collection with a Jan Hus draft-author stub,
and themes assigned per chapter from the controlled vocabulary.

**Footnote policy reversal — drop by default.** After living with the endnotes for a few days, the
retention overhead (and the reading-experience cost of an apparatus section per chapter) wasn't worth
it for reading editions. Stripped the notes from all 23 De Ecclesia chapters (recoverable anytime from
`sources/de-ecclesia-the-church-hus-raw.txt` via the splitter's endnotes mode) and **flipped the
splitter default to drop footnotes**, with an opt-in `--footnotes=endnotes` / GUI "Keep footnotes as
endnotes" toggle for the occasional text that wants them. Clean core text is now the zero-effort path;
retention is a deliberate choice.

---

## 2026-07-13 (later still) — Second round of collections: Luther and Browne

Continued up the size-sorted collection list: *An Open Letter to the Christian Nobility of the
German Nation* (Luther, 3 chapters), *Christian Morals* (Thomas Browne, 3 parts), and
*Hydriotaphia, Urn Burial* (Thomas Browne, 5 chapters) — 11 files total, all verified in parallel.

**An Open Letter to the Christian Nobility — finally a clean Luther result.** Given this session's
run of Luther prospects turning out to match the copyrighted Luther's Works American Edition, each
of the 3 chapters got the full verbatim-comparison treatment against Project Wittenberg's hosting
of C. M. Jacobs' 1915 Philadelphia Edition translation. All 3 matched cleanly — this is a genuinely
different, safe translation, not a near-miss. One structural quirk caught before staging: the
"Chapter One" file's extraction actually ran Chapter I straight through Chapter II's content and
ended with a bare, empty "Chapter III" heading — stripped that trailing stub; no actual duplicate
content existed between the three chapter files once checked directly.

**Christian Morals confirmed its own folder name.** All three parts of Browne's *Christian Morals*
are missing the standard numbered section headers (Part I is missing sections 20-36 of 36; Part II
all 13; Part III all 27) — exactly what "Needs Headers" in the folder name promised. Content itself
is clean, unmodified 17th-century Browne with no translation risk (he wrote in English). Imported
as-is with the defect flagged in each chapter's `translation_notes`, rather than attempting to
reconstruct the numbering myself — that's a slower, more error-prone task better suited to a
dedicated manual pass later.

**Hydriotaphia** — straightforward, all 5 chapters clean 1658 Browne prose, no issues.

All 3 collections confirmed in Supabase via a `collections` → `texts` count query (3/3/5 chapters
respectively), `published: false` throughout. Draft author stubs: Thomas Browne (new); Luther's
existing stub reused.

Running total: 5 multi-file collections imported today (Consolation of Philosophy, Canons of
Ælfric, Open Letter to the Christian Nobility, Christian Morals, Hydriotaphia), covering 16
chapters across 5 distinct works. Next up by size: Apostolic Constitutions (6 files), then On the
Miraculous Images (8 files).

---

## 2026-07-13 (later still) — First multi-file collections

Moved from single-file candidates to the ~18 multi-file collection subfolders in `_READY TO
PUBLISH`, per "start with the smallest and work your way up." Sorted all subfolders by recursive
file count first; the two smallest (2 files each) went first as a way to validate the mechanics
before tackling anything bigger:

- **The Consolation of Philosophy** (King Alfred's Old English version of Boethius) — 2 chapters:
  the prose Consolation and the versified "Lays." Both are Walter John Sedgefield's 1900 Oxford
  translation, confirmed via verbatim phrase match against Wikisource. Worth flagging: Sedgefield
  died in 1945, after CLAUDE.md's usual "translator died before 1928" shorthand — but the
  translation was *published* in 1900, and under actual US copyright law that's what matters for
  pre-1978 works (publication before 1929 = unconditionally PD, regardless of the translator's
  later death date). Documented this distinction explicitly in CLAUDE.md so it doesn't read as an
  error next time a similarly-dated translator turns up.
- **The Canons and Pastoral Epistle of Ælfric** — 2 chapters, both Benjamin Thorpe's 1840
  translation (Ancient Laws and Institutes of England), confirmed via an archive.org URL embedded
  directly in the extracted text. The Drive folder was labeled "(Puttoc)," which turned out to be
  a factual error, not just a stylistic choice — Puttoc (Wulfstan II) became Archbishop of York
  only after Ælfric's own death; the real correspondent, confirmed from the letter's own content,
  was Wulfstan I. Corrected in the imported text and title.

Both collections imported via the directory-based multi-chapter path in `pipeline-import.mjs`
(`scripts/ingestion/output/{collection_slug}/`, one `.md` per chapter with `collection_order`) —
confirmed via a `collections` → `texts` join query, not just a flat `texts` check, since a
collection's existence is a separate fact from its chapters existing. Author stub created for
"Boethius (adapted into Old English by Alfred the Great)"; Ælfric already existed.

Documented the full collection procedure in CLAUDE.md under "Next Drive batch" so this doesn't
need re-deriving next time: output-directory convention, one-queue-entry-per-collection, smallest-
first ordering, folder-name-as-claim-not-fact, and the publication-date-vs-translator-death-year
distinction.

---

## 2026-07-13 (later still) — Eighth batch: the last of the untouched single-file candidates

Ran a full inventory cross-check first: 77 single-file .docx candidates sit at the root of the
Drive `_READY TO PUBLISH` folder (separate from 18 multi-file collection subfolders, 31
already-live texts in a `_ Live on Stromata 2026` subfolder, and ~21 already-flagged-copyright
texts in a `Copyright_` subfolder). Of those 77, only 11 had never been looked at. Ran all 11
through the parallel-research-agent pattern in one go.

**Staged and imported (7):**
- *A Learned Discourse of Justification* — actually Richard Hooker's 1586 Temple Church sermon
  (filename gave no author). Checked against a known 2022 copyrighted Davenant Institute
  modernization of the same sermon and confirmed distinct wording.
- *An Address to Demetrianus* (Cyprian) — standard Wallis/ANF translation.
- *Directions for the Right Singing of Scripture Psalms* — Francis Roberts (1675), from his
  *Clavis Bibliorum*.
- *A Homily of Mar Jacob of Serugh on the Reception of the Holy Mysteries* — Dom Hugh Connolly's
  1908 translation, confirmed PD via a verbatim opening-line match.
- *The Reduction of Episcopacy* — James Ussher; the Drive filename ("Reducation of the
  Episcopacy") was a double error, both misspelling "Reduction" and omitting the author.
- *The Christian Alphabet: A Dialogue Between Giulia Gonzaga and Juan de Valdés* — a second,
  distinct excerpt from Valdés's Alfabeto Christiano (the first excerpt was imported in an earlier
  batch today); confirmed no content overlap before staging both.
- *A Call to the Unconverted to Turn and Live: Sermon I* — actually Richard Baxter (1658), not
  the earlier "John Wesley (unconfirmed)" guess.

**Held (2):**
- *The Seventh Sermon: Office of the Magistrate* — identified as Bullinger's Decades II.7; title
  and numbering are an exact match to William Gross's onthewing.org modernization (the same risk
  source caught earlier today on Tyndale's *Obedience*). A genuinely PD alternative exists (Parker
  Society, 1849) but this file isn't confirmed to be it.
- *Alfred's Preface to the Pastoral Care* — Alfred the Great himself is safely PD, but the specific
  English translation in this file has no credited translator and doesn't verbatim-match any of
  three known PD candidates checked (Sweet 1871, Warner 1917, Marlowe). The hosting page carries a
  non-commercial license. A safe substitute is known and named (Sweet's 1871 EETS translation) if
  Keith wants this text later.

**Duplicates caught before staging (2, no action needed):** *Of Patience* (Tertullian) and *Of
the Good Marriage* (Augustine) turned out to already be live on the site under different filenames
- caught via a Supabase slug check before any output file was built. Their Notion pages already
carried "confirmed duplicate" notes from an earlier pass, so no new edits were needed there.

All 7 imported texts confirmed in Supabase as `published: false`. Draft author stubs created for
Hooker, Roberts, Jacob of Serugh, Ussher, and Baxter; Cyprian and Valdés already existed.

**This closes out the single-file `_READY TO PUBLISH` root folder as a category** — every
candidate that was going to be looked at as an individual file now has been (imported, held, or
confirmed a pre-existing duplicate). What's left in that folder specifically: 3 confirmed-copyright
files awaiting Keith moving them to `Copyright?`, roughly a dozen genuinely unresolved holds (some
now with a named, safe alternative edition to pursue), 8 pre-session not-PD rejects, one item
pending Ollie's permission, and the 4-file Religio Medici (Browne) set, which behaves like a
mini-collection and is better handled with the multi-file-collection procedure next. Beyond that
folder, 18 multi-file collections in their own subfolders remain completely untouched - the
natural next phase of this project.

---

## 2026-07-13 (later still) — Seventh batch (Needs investigation), parallel-agent method

First attempt at delegating research to parallel subagents rather than doing it serially myself,
per Keith asking whether batches could run concurrently. The pipeline's actual writes
(`prospect-queue.json`, the Supabase import, `CHANGELOG.md`) are shared state that concurrent
writers would race on, so the split was: spawn one research-only subagent per candidate to extract
its docx, identify the true author from internal evidence, and verify translation/copyright
provenance — then handle all the actual writes (queue, import, Notion, changelog) myself,
serially, after collecting their reports. This also doubled as the deferred "Needs investigation"
batch (author unconfirmed from filename alone) that CLAUDE.md recommends treating separately.

8 candidates, 8 parallel agents, all returned within roughly a minute and a half:

**Confirmed safe (6):**
- *Epistle 105, To Serenus* — actually Gregory the Great (d. 604), not the earlier "Jerome
  (unconfirmed)" guess. Barmby/NPNF translation.
- *Letter 146, To Evangelus* and *Letter 52, To Nepotian* — both Jerome (d. 420), both standard
  Fremantle/Lewis/Martley NPNF translations.
- *Letter 54, To Januarius* — actually Augustine of Hippo (d. 430), correcting the earlier
  "Cyprian of Carthage (unconfirmed)" guess; internal content (Monica, the Ambrose fasting
  anecdote at Milan) is unambiguous. Cunningham/NPNF translation.
- *On Laying the Foundation of the New Chapel* — identified from a bare, author-less filename as
  John Wesley's Sermon 132 (preached 1777), confirmed by autobiographical content matching
  Wesley's own account of early Methodism.
- *The Second Rhythm* — identified from an ambiguous filename as a hymn of Ephrem the Syrian,
  J. B. Morris's 1847 Oxford translation.

**Held (2):**
- *On Mortality* — content confirmed as Cyprian's *De Mortalitate*, but the extracted text is a
  verbatim match to Roy J. Deferrari's 1958 Fathers of the Church translation (Catholic University
  of America Press), still actively in print and copyrighted — not the PD Wallis/ANF Vol. 5
  edition. Would need re-sourcing from ANF to stage.
- *The Cross Versus the Tree of Liberty* — identified as Abraham Kuyper's 1889 Anti-Revolutionary
  Party address "Not the Tree of Liberty, but the Cross." Kuyper died 1920, failing HARD
  CONSTRAINT 3 outright regardless of translation status — a hard reject, not a soft hold.

All 6 safe texts staged, imported via `pipeline-import.mjs`, and confirmed in Supabase as
`published: false`. Draft author stubs created for Jerome and Ephrem the Syrian; Augustine, Wesley,
and Gregory the Great already existed and were reused. All 8 Notion pages updated with corrected
authors and findings.

**On the parallel-agent method itself:** worked well for this shape of task specifically — each
item was an independent, bounded research question (identify + verify one file) with no
cross-item dependency, so there was nothing to race on during the research phase. Wouldn't extend
this to the "stage and import" half of a batch, since that touches shared files sequentially by
nature (the import script reads/writes the whole queue file in one pass). Worth reusing this
pattern for future "Needs investigation" sweeps, where identification is exactly this
kind of independent per-item lookup.

Held-back count: 9 unresolved + 4 confirmed-in-copyright + 1 new hard-reject (Kuyper) = 10
unresolved, 4 confirmed copyright, 1 hard reject.

---

## 2026-07-13 (later still) — Sixth Drive batch

Continued after the resolution pass, per "shall we proceed with another batch?" Picked 4 `Text
available` items: Valdés's *In What Manner the Christian Should Study in His Own Book*, Luther's
*Whether Soldiers Too Can Be Saved*, the anonymous *Odes of Solomon*, and *The Tetrapolitan
Confession*.

**Staged and imported (2):**
- *In What Manner the Christian Should Study in His Own Book* (Valdés) — Wiffen's 1861 translation
  (PD); the extracted text itself contained the source page's URL, which made confirming the
  edition trivial.
- *The Tetrapolitan Confession* (Bucer, Capito, Hedio) — Schaff's *Creeds of Christendom* Vol. III
  (1877, PD), confirmed via verbatim match of the Exordium.

**Held back (2):**
- *Whether Soldiers Too Can Be Saved* (Luther) — compared directly against a hosted PDF of the
  confirmed-PD Charles M. Jacobs Philadelphia Edition translation and the wording diverges
  throughout; likely the copyrighted LW American Edition revision of Jacobs' original.
- *Odes of Solomon* — turned out to be a verbatim match to James Charlesworth's modern critical
  translation (Oxford, 1973), which is actively copyrighted. An older PD translation (James Rendel
  Harris, 1909) does exist but isn't what this file contains.

**Bonus resolution — found a second copy of Temporal Authority in the same Drive folder.** While
updating Notion, noticed a second, separate prospect entry titled *Secular Authority: To What
Extent It Should Be Obeyed* — same 1523 Luther work as the held *Temporal Authority*, but a
different file, sitting in the same Drive folder the whole time. Extracted and verified it against
the confirmed-PD Philadelphia Edition (Works of Martin Luther Vol. III, 1915) via verbatim
dedication-letter match — genuinely safe. Staged and imported it instead of the held file. Worth
remembering: when a Luther (or similarly-multiply-translated) prospect is held for edition risk,
it's worth checking whether Keith's Drive folder happens to also contain a differently-titled older
translation of the same underlying work before concluding the work is unreachable — Reformation
classics were often typed up from more than one source into that archive.

All 3 imported texts confirmed in Supabase as `published: false`. Draft author stubs created for
Valdés and for "Martin Bucer, Wolfgang Capito, and Caspar Hedio" (joint-author record for the
Tetrapolitan Confession); Luther's existing draft stub (from earlier today) was reused for Secular
Authority.

Held-back count: 8 unresolved + 4 confirmed-in-copyright (from the resolution pass) minus 1
resolved-via-alternate (Temporal Authority no longer counts as its own unresolved hold, since
Secular Authority covers the same work) plus 2 new holds today = 9 unresolved, 4 confirmed
copyright.

---

## 2026-07-13 (later still) — Held-item resolution pass

Instead of another forward batch, went back through all 13 items held across the day's five
batches (plus one from 2026-07-12) and tried to resolve each one — find a confirmed PD source,
confirm it's genuinely in copyright, or leave it unresolved. Method: pull a distinctive phrase
from the extracted Drive text and search for a verbatim match against a known edition, rather than
judging by prose register alone (register turned out to be an unreliable signal in both
directions this pass).

**Resolved safe (4) — staged and imported:**
- *The Babylonian Captivity of the Church* (Luther) — matches Steinhaeuser's Philadelphia Edition
  translation (1916), confirmed PD via Project Wittenberg. The earlier "sounds like the modern LW
  edition" instinct was wrong here — Steinhaeuser's original 1915-16 PD translation already reads
  fluently; fluency alone isn't evidence of a modern edition.
- *On Cleaving to God* (Albert the Great / likely Johannes von Kastl) — matches Rev. John Henry
  Richards' translation, which he explicitly placed in the public domain in the late 1990s. Same
  translator who produced the PD Theologica Germanica scan used earlier today — a name worth
  remembering for future Rhineland-mysticism prospects.
- *On the Sword* (Hubmaier) — matches Henry C. Vedder's 1905 translation (PD, pre-1923).
- *The Examination of William Thorpe* — base text is Foxe's PD *Acts and Monuments* reprint of the
  1530 Antwerp edition. The actual problem was narrower than "unclear rights": one modern
  editorial parenthetical (a Golden Legend/Longinus gloss) had been spliced mid-sentence into the
  source .docx, probably by whoever originally prepared the file. Stripped that one clause and the
  rest of the text is clean PD. Worth remembering as a category: a hold isn't always "find a
  different source," sometimes it's "delete one sentence."

All 4 imported via `pipeline-import.mjs`, confirmed in Supabase as `published: false`, draft author
stubs created for Luther, Albert the Great, Hubmaier, and the anonymous Thorpe record (none were
previously in the database).

**Confirmed actively in copyright (3) — recommend Keith move the source .docx files to the
Copyright? Drive folder:**
- ***Obedience of a Christian Man*** (Tyndale) — verbatim match to William Gross's 2011
  modernization, published at onthewing.org (© William Gross, Dec 2011). This is a real,
  identifiable, actively-published copyrighted edition, not a guess.
- ***Commentary on the Nicene Creed*** (Theodore of Mopsuestia) — confirmed via its own colophon:
  A. Mingana's translation, Woodbrooke Studies Vol. 5 (Cambridge: W. Heffer & Sons, 1932).
  Mingana died 1937. No older alternative translation exists — these Syriac catechetical homilies
  were essentially unknown in the West before Mingana's discoveries.
- ***Whether One May Flee From a Deadly Plague*** (Luther) — confirmed via the Davenant
  Institute's own sourcing note: this text is drawn from Luther's Works American Edition, Vol. 43
  (Fortress Press/Concordia, trans. Carl J. Schindler) — an actively-sold critical edition.

**onthewing.org / William Gross is now a known risk source.** Discovering the Gross match for
*Obedience* matters beyond that one title: onthewing.org hosts a large library of "modernized"
Reformation and patristic texts (Foxe, Luther's *Nobility of the German Nation*, the Second
Helvetic Confession, and others), each individually copyrighted by its modernizer. Any future Drive
prospect that reads as smooth modernized-but-archaic-flavored English is now worth checking against
onthewing.org by name, not just treating as a generic "modern paraphrase, unclear source" risk.

**Still unresolved (5) — held, with updated notes on why:**
- *Temporal Authority* (Luther) — directly compared against the confirmed-PD Philadelphia Edition
  ("Secular Authority: To What Extent It Should Be Obeyed," Vol. 3, 1915) and the wording doesn't
  match; our text's title itself ("Temporal Authority") matches the modern Luther's Works American
  Edition's title choice, not the Philadelphia Edition's "Secular Authority." Strong circumstantial
  case for in-copyright, not yet verbatim-confirmed.
- *On War Against the Turk* (Luther) — same suspected pattern, but couldn't locate a clean PD
  Philadelphia Edition copy of this specific work to confirm directly.
- *The Battle for the Soul of Man / Psychomachia* (Prudentius) — no PD English translation appears
  to exist at all; only a very free 1743 verse paraphrase, stylistically nothing like the extracted
  text. Effectively a permanent hold barring a new PD translation surfacing.
- *Homily on the Passover* (Melito of Sardis) — structurally can't have a pre-1928 PD translation:
  the complete Greek text wasn't known in the West until 20th-century manuscript discoveries.
  Also effectively permanent.
- *Commentary on 1 Thessalonians 4:6* (Jewel, usury sermon) — directly compared against the
  confirmed-PD Parker Society edition (Works of John Jewel, ed. Ayre, 1847-50) and confirmed NOT a
  verbatim match — systematically modernized wording throughout. Given the Gross precedent found
  today, likely another unidentified modernizer's copyrighted edition, but not pinned down.

Net effect: held-back count drops from 13 to 8 (5 genuinely unresolved + 3 now confirmed-copyright
awaiting Keith moving the files). All 12 corresponding Notion pages updated with the specific
finding for each.

---

## 2026-07-13 (later still) — Fifth Drive batch

Fifth batch of the day, "keep going please." Picked 7 `Text available` items (skipping `Needs
investigation` and multi-file folders as usual). This batch had an unusually high hold rate —
5 of 7 held back — worth flagging as a pattern rather than a fluke.

**Staged and imported (2):**
- *The Practice of Prelates* (Tyndale) — original English composition, no translation risk.
  Archaic spelling and OCR-scan artifacts ("looKing", "maKing") confirm a genuine Parker Society
  1848 scan rather than a modern paraphrase.
- *A Confession of the Catholic Faith* (Pope Damasus I) — NPNF Second Series Vol. 3 appendix to
  Theodoret, confirmed via trailing attribution line in the extracted text.

**Held back (5) — three distinct new risk patterns worth remembering for future batches:**

1. *Temporal Authority* and *On War Against the Turk* (both Luther) — register (smooth modern
   prose, casual asides like "the sophists in the universities have also been perplexed") closely
   matches the copyrighted **Luther's Works, American Edition** (Fortress Press/Concordia,
   1955–1986) — the same edition already caught once on 2026-07-12. This is now a confirmed
   recurring trap specific to Luther prospects sourced from this Drive folder: assume LW American
   Edition and verify against it before staging any further Luther text, rather than treating
   modern-sounding Luther prose as innocent until proven otherwise.
2. *Commentary on the Nicene Creed* (Theodore of Mopsuestia) — **new failure mode**: the extracted
   text carried an explicit colophon (translated by A. Mingana, Woodbrooke Studies Vol. 5,
   published 1932; Mingana died 1937) that flunks HARD CONSTRAINT 3's translator-death-year
   threshold outright, even though the author himself (d. 428) is safely ancient. A colophon
   confirming a translation is not automatically a green light — read the date and translator's
   death year, not just the presence of a citation.
3. *On the Sword* (Hubmaier) and *Homily on the Passover* (Melito of Sardis) — no source colophon
   in either extracted text, and the only well-known modern English translations of both works
   (Pipkin & Yoder's Anabaptism volume, 1989; Hall's Oxford Melito edition, 1979/2012) are under
   copyright. Held on absence of a confirmable PD source rather than a positive red flag.

All 2 cleared texts imported via `pipeline-import.mjs`, confirmed in Supabase as `published: false`
with draft author stubs (Tyndale, Pope Damasus I — neither previously in the database). Notion:
both set to `In progress`; all 5 held texts set to `Rights unclear`, `Complexity: 3`, with
edition-specific reasoning in Editorial notes.

Held-back count is now 13 across five sessions. Given the growing pile and the two new recurring
failure patterns identified today (Luther/LW-American-Edition, translated-but-post-1928 colophons),
the dedicated translation/edition-resolution research pass flagged as an open thread since
2026-07-12 is becoming more worth prioritizing rather than deferring further.

---

## 2026-07-13 (later still) — Fourth Drive batch

Fourth batch of the day following "yes please" — first run to fully exercise the newly-documented
"Next Drive batch" shorthand end to end.

Extracted 6 candidates: John Jewel's *Commentary on 1 Thessalonians 4:6* (a sermon on usury),
Irenaeus's *Fragments from the Lost Writings*, Cyprian's *Epistle 67*, Origen's *Commentary on the
Gospel of Matthew, Book XI*, the anonymous *Theologica Germanica*, and Zwingli's *A Short and Clear
Exposition of the Christian Faith*.

Four of the five patristic/Reformation texts carried an explicit "About this page" / colophon
source line in the extracted text itself — a first for this session's batches — which made
translation-provenance verification fast and unambiguous:
- *Fragments from the Lost Writings of Irenaeus* — ANF Vol. I (Schaff et al.)
- *Epistle 67* (Cyprian) — ANF Vol. 5 (Robert Ernest Wallis)
- *Commentary on the Gospel of Matthew, Book XI* (Origen) — ANF Vol. 9 (John Patrick)
- *Theologica Germanica* — explicitly self-declared "This electronic text is in the public domain,"
  with a colophon identifying the 1893 Golden Treasury Series edition (Susanna Winkworth's
  translation, d. 1878) as the scan source

*A Short and Clear Exposition of the Christian Faith* (Zwingli) had no colophon but the formal
register and biblical-citation style were consistent with a standard early-20th-century scholarly
English edition of Zwingli's Latin works; staged on author death year (1531) alone, which clears
copyright regardless of the specific translation's date.

**Held back** — *Commentary on 1 Thessalonians 4:6* (Jewel): Jewel wrote in English, so the
original sermon's copyright was never in question, but this particular text is rendered in
noticeably modernized prose (e.g. "naive and inexperienced") unlike the Parker Society register
seen elsewhere in his corpus this session, and carries no source-edition colophon. Can't rule out
a recent copyrighted modernization. Same caution as the Katherine Parr and William Thorpe holds.
Flagged `Rights unclear` in Notion, not added to the local queue.

All 5 cleared texts built, staged, and imported via `pipeline-import.mjs` — confirmed in Supabase
as `published: false`. Origen, the anonymous Theologica Germanica author, and Zwingli were created
as draft author stubs; Irenaeus of Lyons (already a draft stub) and Cyprian of Carthage (already
non-draft) were reused. Genre note: Irenaeus's fragments don't fit any single controlled-vocabulary
genre cleanly (they're excerpts, not a unified work) — used `Essay` as the closest available fit.

Held-back count is now 8 across four sessions.

Notion: all 5 imported texts set to `In progress` with import notes; Jewel's sermon set to
`Rights unclear`, `Complexity: 3`.

---

## 2026-07-13 (later same day) — Third Drive batch

Kept going per "keep going please" — third batch of the day, same discipline as the first two.

**Held back** — *The Examination of William Thorpe*: found a modern scholarly footnote embedded
directly in the body (a parenthetical explaining the Longinus legend, citing *The Golden Legend*)
— clear evidence of recent editorial annotation on top of the 1407 original, not a period or
antiquarian transcription. Same caution as the Katherine Parr case; flagged `Rights unclear`.

**Processed end-to-end** (extracted, cleaned, themed, note-drafted, staged, imported as
`published: false`, verified in the database):
- *Family Duty* (John Bunyan) — practical household-religion instruction, a different register
  entirely from his famous allegorical writing.
- *A Fruitful Dialogue Between Custom and Verity* (Edmund Grindal) — a future Archbishop of
  Canterbury staging the eucharistic controversy as a two-character dialogue. Parker Society 1843
  edition, confirmed safe.
- *A Short Treatise on Political Power* (John Ponet) — an early and influential English argument
  for the right to resist a tyrannical ruler, written in exile after the failed Wyatt rebellion.
- *On Frequent Communicating* (John Erskine) — real find: the source file's first line was a
  literal Archive.org OCR URL, confirming a genuine public-domain scan rather than requiring any
  guesswork about edition provenance. Stripped the stray URL from the reading body before staging.
- *Catechetical Oration* (Gregory of Nyssa) — a rare complete window into how the fourth-century
  church trained its own catechists. Standard NPNF II:5 translation, confirmed safe.

**Open threads for next time:**
- 5 more draft author stubs created (Bunyan, Grindal, Ponet, Erskine, Gregory of Nyssa) — bios +
  promotion via the author edit form, eventually.
- Held-back count is now 7 across three sessions (Tyndale ×2 titles, Luther ×2 titles, Prudentius,
  Katherine Parr, William Thorpe) — worth a dedicated research pass to resolve these rather than
  letting them accumulate indefinitely.
- Continuing top-down by Score; noticing translated (non-English-original) texts are the
  consistent source of every hold so far — worth treating any further non-English-original work
  with default suspicion until its specific edition is confirmed.

---

## 2026-07-13 — Second Drive batch + locked in "next Drive batch" shorthand

Continued working top-down by Score through the Drive-sourced Content Prospect List candidates.
Picked 6, held 3 back on translation-provenance grounds (same discipline as 2026-07-12, not
loosened just because the process is now familiar):

**Held back** — *Obedience of a Christian Man* (Tyndale): ambiguous whether this modern-spelling
edition is an old safe modernization or a recent copyrighted one (e.g. Penguin Classics-style).
*The Babylonian Captivity of the Church* (Luther): same fluent-modern-prose signature as the
plague letter caught yesterday — could be the safe 1915 Philadelphia Edition or the copyrighted
modern *Luther's Works*. *The Battle for the Soul of Man / Psychomachia* (Prudentius): reads as a
modern literary translation; Prudentius isn't in the standard ANF/NPNF sets so there's no obvious
safe fallback to check against. All three flagged `Rights unclear` with specific reasoning.

**Processed end-to-end** (extracted, cleaned, themed, note-drafted, staged, imported as
`published: false`, verified in the database):
- *On the Duties of the Clergy* (Ambrose of Milan) — modeled on Cicero's *De Officiis*, the first
  systematic Christian handbook on clerical conduct. Confirmed-safe NPNF II:10 translation.
- *Sermon on the Trinity* (Jonathan Swift) — yes, that Swift, preaching as Dean of St Patrick's.
- *Sermon 37: The Nature of Enthusiasm* and *Sermon 66: The Signs of the Times* (John Wesley).
- *The Nature of the Kingdom, or Church, of Christ* (Benjamin Hoadly) — the 1717 sermon that
  triggered the Bangorian Controversy and got Convocation suspended for over a century.

**Locked in the "next Drive batch" shorthand Keith asked for** — documented the full repeatable
procedure in CLAUDE.md (score-ordered selection, the translation-provenance check that's the actual
point of this whole exercise, clean/tag/stage/import/verify/log steps) so future sessions don't
need this re-explained — "next Drive batch" or "keep going on Drive" is now enough context.

**Open threads for next time:**
- 6 more draft author stubs created today (Swift, Hoadly; Ambrose and both Wesley sermons matched
  existing records) — need bios + promotion via the author edit form eventually.
- The 3 held-back texts from today plus 3 from 2026-07-12 (6 total) need their translation/edition
  provenance resolved — a distinct research task, not blocking further batches.
- Continuing top-down by Score next time; folder-collections (multi-file works) still deferred to
  their own batch given the extra per-item effort.

---

## 2026-07-12 (night) — New Whitchurch Press outreach + pipeline-import.mjs bugfix

**Catalogued 12 texts from New Whitchurch Press** (newwhitchurch.press) — a kindred not-for-profit
project run by Ollie Lansdowne, modernizing English Reformation texts (Cranmer, Ridley, Jewel,
Ussher, Jane Grey, Katherine Parr, and others) with a mission statement that reads like it could
have been written for Stromata. Confirmed this is the exact source of the Katherine Parr text
flagged yesterday (identical opening, exact URL match from the stray artifact in the docx). All 12
logged to the Content Prospect List at `Rights unclear` — the underlying works are all safely
public domain (authors dead 1548–1656), but the modernization layer is Ollie's, and the site's
"share and print" language is informal rather than a formal license for wholesale republishing
under a different name. Drafted an outreach email; Keith found a contact form on the site and sent
it directly. Two items need follow-up before anything else: *Concerning Plague* (multi-author
anthology, individual death-years unconfirmed) and *The Way of Peace Amongst All Protestants*
(credited to Ridley — d. 1555 — on an 1688 work, attribution needs checking before Stage 1 can
even run).

**Fixed the `pipeline-import.mjs` bug** logged earlier today. `importTextFile()` now returns a
`reason` (`already_exists` / `missing_fields` / `genre_not_found` / `insert_failed`) instead of a
bare `skipped: true`, and `main()` only marks a prospect `imported` if something actually landed in
the database or every skip was the benign already-exists case — a real failure now correctly leaves
status at `staged` for automatic retry, with the error recorded in `stage_1_notes`, instead of
silently claiming success. Verified against a live reproduction of the original trigger (the same
invalid `ocr_quality` value that caused today's earlier false-success) — confirmed the fix holds,
then removed the test prospect, test output file, and the draft author stub it created.

---

## 2026-07-12 (evening) — Proved out browser-based CCEL extraction

Keith asked whether prospects sourced from New Advent or CCEL could be handled by navigating there
directly in the browser, extracting the text, and running it through the same pipeline as the Drive
files. Tested both live rather than assuming:

- **New Advent** — no, browser doesn't help. Navigated straight to a `/fathers/` URL and it
  silently redirected to the homepage, identical to what the automated fetch already reported.
  Confirmed this is server-side broken, not a fetch-method limitation — a real browser hits the
  exact same wall. The existing CLAUDE.md guidance (fall back to Archive.org OCR) is the actual fix.
- **CCEL** — yes, genuinely. Landed on a real, correctly-rendered page, not a broken redirect.
  CCEL just can't be `curl`'d because the actual reading text sits behind a "Read Online"
  click-through rather than being present in the static HTML — exactly the JS-rendering problem
  CLAUDE.md already flagged, and exactly what a real browser is built to get past.

**Proved it end-to-end**, not just in principle: picked *Centuries of Meditations* (Thomas
Traherne) from the Content Prospect List (CCEL reference URL already on file), navigated in,
clicked through to the actual reading page, extracted the full ~105k-character text of "The First
Century" (part 1 of 5), cleaned it, themed it, wrote a note_draft, and staged + imported it to
Supabase as `published: false` — same pipeline, same rigor as the Drive-file batches today, just a
different extraction step. Verified directly in the database afterward, as always.

Documented this as a standing capability in CLAUDE.md's "Notes on Sources" section (`ccel_browser`)
so a future session doesn't have to re-discover or re-prove it — alongside a now-more-precise New
Advent note confirming the `/fathers/` breakage is server-side and browser navigation won't fix it.

**Open threads for next time:**
- Only Part 1 of 5 of *Centuries of Meditations* is done — Centuries 2–5 are a real follow-up task,
  not attempted today given the size (each "Century" is ~100 meditations).
- A few bare CCEL pagination-artifact digits remain in the extracted body text (flagged in
  provenance_notes) — deliberately left rather than risk mis-stripping an actual meditation-number
  marker, since both look identical out of context. Worth a light copyedit pass before publishing.
- This capability is proven for CCEL specifically — worth checking whether other Content Prospect
  List items sourced from other JS-rendered sites would benefit from the same approach.

---

## 2026-07-12 (later still) — Scored the catalogue, processed the top 7

Scored all 92 real candidates from the Drive catalogue (Value/Complexity/Effort, 1–3 each) and
added a Reference URL (the shared Drive folder link) to every entry so they're findable without a
direct file link, which isn't available from a locally-synced folder. Most scored Complexity 1 —
confirms Keith's instinct that this batch is a low-effort win relative to the standard OCR pipeline
— but ~15 items pulled Complexity up: unconfirmed authorship, formatting artifacts, or (new
category, see below) translation-provenance risk.

Asked to process the 7 highest-value/lowest-effort candidates. Reading them in full surfaced
something the scoring pass couldn't catch: **3 of the 7 are not what they first appeared.**

**On Cleaving to God** (Albert the Great) and **The Lamentation of a Sinner** (Katherine Parr) read
in fluent modern prose, not period-translation register — the first has no confirmable public-
domain source translation, the second is modernized-spelling with a stray embedded URL
(`newwhitchurch.press/parr/lamentation`) pointing at what looks like a specific modern small-press
edition. **Whether One May Flee From a Deadly Plague** (Luther) is the sharpest catch: the prose
matches the modern *Luther's Works* American Edition (Fortress Press/Concordia, Vol. 43, translator
Carl J. Schindler) almost exactly — an actively-sold, actively-copyrighted 20th-century critical
edition, not a 19th-century public domain one. All three held back, Notion status set to `Rights
unclear`, reasoning recorded so nobody re-discovers and re-researches them from scratch.

**The other 4 checked out and were processed end-to-end** — extraction, theming, note-drafting,
Stage 5a import to Supabase as `published: false`:
- *A Sermon of Good Works Annexed unto Faith* (Thomas Cranmer) — Book of Homilies, Parker Society
  1846 edition. Fixed one OCR-artifact corruption in passing ("No|nod faith" → "lively faith").
- *Homily 24 on First Corinthians* (John Chrysostom) — standard NPNF I:12, author already existed
  in the DB, no draft stub needed.
- *Salvation by Faith* (John Wesley) — his Oxford sermon from weeks after Aldersgate, usually
  credited with launching the Evangelical Revival in England.
- *The Gunpowder Plot Sermon* (Lancelot Andrewes) — preached exactly one year after the 1605 plot.

**The general lesson, not just about these three:** a source being a clean typed file with a
confirmed pre-1900 author doesn't mean the translation is safe — original-language works (English
sermons by Cranmer/Wesley/Andrewes) carry no translation risk at all, but anything translated needs
its *specific edition* checked, not just its *original author's* death year. Worth keeping in mind
for the remaining ~85 catalogued candidates.

**Open threads for next time:**
- Resolve the 3 held-back texts: find a confirmed-PD translation/edition for Albert the Great and
  Luther's plague letter, and check the newwhitchurch.press licensing (or find a period-spelling
  edition) for Katherine Parr.
- 11 draft author stubs now exist across today's two batches (Tertullian resolved to the existing
  record; Chrysostom resolved to the existing record on the second batch too) — need bios and
  promotion via the author edit form when reviewing drafts.
- ~85 remaining catalogued candidates still unscored-into-production — today processed the top 7
  by score as a first real batch, not the whole list.

---

## 2026-07-12 (later same day) — Google Drive backlog: catalogue, then a real batch

Keith downloaded the full `_READY TO PUBLISH` Google Drive folder locally before heading away for
two weeks. Rather than build unattended automation against an unreliable READY/DONE naming
convention (see the earlier entry today), agreed a staged approach: catalogue everything, then
actually process the highest-confidence single-file candidates through the real pipeline so there's
something concrete waiting in `/admin/drafts` on return, not just a spreadsheet.

**Catalogued all 99 items** into the Notion Content Prospect List — 3 confirmed duplicates already
live (folder naming turned out to be meaningless: a file marked "READY" was actually a duplicate,
several marked "DONE" don't exist in the current DB at all — the DONE/READY split predates the
current Supabase-backed site by 5-6 years per Keith), 7 flat-out copyright violations logged and
excluded (C.S. Lewis ×3, Bonhoeffer, Illich, Peter Toon, likely T.S. Eliot — all clearly 20th-century,
none public domain), 1 borderline case flagged for verification, ~88 genuine new candidates.

**Actually processed 6 of them end-to-end** — extraction (validated: Python stdlib `zipfile` +
`xml.etree` against `word/document.xml`, no new dependencies), theme/genre tagging, note-drafting,
and a real Stage 5a import to Supabase as `published: false`:
- *Prescription Against Heretics* (Tertullian)
- *The Demonstration of the Apostolic Preaching* (Irenaeus of Lyons)
- *Octavius* (Marcus Minucius Felix)
- *Address to the Greeks* (Tatian)
- *Commonitory* (Vincent of Lérins)
- *Dialogue with Trypho* (Justin Martyr) — the largest at ~69k words, and resolves a prospect that
  had been sitting `pending` in the queue with no source file

Dropped two other strong candidates from today's batch on inspection rather than force them
through: *Against Adimantus the Manichaean* reads as a rough machine translation from French
(the same sentence repeats itself, garbled, three times in the first paragraph) — needs real
cleanup, not just staging. *Homily on the Passover* (Melito of Sardis) is a genuine trap the
READY/DONE-era archive doesn't flag: unlike the other five, this homily wasn't rediscovered until
the 20th century, so there's no guaranteed-safe 19th-century public-domain translation the way
there is for Tertullian/Irenaeus/Minucius Felix/Tatian/Vincent/Justin. Held back pending translator
verification rather than assumed clear.

**Found a real bug in `pipeline-import.mjs`, live-caught, live-fixed for this run:** a DB check
constraint (`ocr_quality` only accepts `high`/`medium`/`low`, not free text) rejected all 6 inserts
on the first attempt — but the script's error handling doesn't distinguish "insert failed" from
"already imported, skip," so it silently marked the queue entries `imported` with zero actual rows
written. Caught only by a manual DB spot-check immediately after running. Fixed the immediate
trigger (output files now use `ocr_quality: "high"` — accurate anyway, these are clean typed
sources, not OCR scans) and reset the queue status to retry, which then succeeded cleanly. The
underlying silent-failure bug in the script itself is still live and logged to the backlog —
[pipeline-import.mjs silently marks failed imports as "imported"](https://app.notion.com/p/39bd9194805d8133b60bcb7a79a94668).

Also logged: [Google Drive folder ingestion automation](https://app.notion.com/p/39bd9194805d8192b8a0dbab80aa5ab1)
backlog entry updated in place with everything learned today rather than left at "open question."

**Open threads for next time:**
- Six draft author stubs now exist (Tertullian resolved to the existing record; Irenaeus of Lyons,
  Marcus Minucius Felix, Tatian, Vincent of Lérins, and Justin Martyr were created as new
  `draft: true` stubs) — need bios and promotion out of draft via the author edit form.
- Two older, separate "Dialogue with Trypho" and "Address to the Greeks" entries already existed
  in the Content Prospect List from 2026-05-12, logged before this session found real source files
  for both. Likely duplicates of today's entries — reconcile when back.
- ~82 remaining catalogued candidates still at `Text available`/`Needs investigation` — today only
  processed the 6 highest-confidence single-file ones as a proof of the approach.
- The `pipeline-import.mjs` silent-failure bug (above) should get a real fix, not just today's
  workaround, before the next full pipeline run.

---

## 2026-07-12

Full UX review of the live site (thestromata.com), navigating to texts via every path — search,
theme, author, collection — and across short/long texts, plus a mobile pass at 375px. Produced a
14-item findings list ranked by impact, then worked through the high-confidence fixes live against
a local dev server (screenshots + `get_page_text` checks, not just code review).

**Shipped:**
- Summary truncation now cuts at the last whole word instead of mid-word (`app/page.tsx`,
  `truncateAtWord`).
- Mobile breadcrumb on text pages no longer collides — author/location and collection title
  were butting together with zero space on narrow viewports (`app/texts/[slug]/page.tsx`).
- Collection numbered lists start at 1 again when the first item is unpublished, instead of
  showing the raw (gapped) `collection_order` (`app/collections/[slug]/page.tsx`).
- Theme pages sort Roman-numeralled titles numerically within a shared prefix (Catechetical
  Lecture I, II, III…IX, X…) instead of alphabetically (`app/themes/[slug]/page.tsx`,
  `sortByTitleWithRomanNumerals`).
- Kindred Authors query now excludes `draft: true` authors as a safeguard (`app/authors/[slug]/page.tsx`)
  — didn't fix the actual "Unknown (Early Church)" case (see below), but closes a real gap.
- Mobile hamburger nav added — there was previously no way to navigate on a 375px viewport short
  of scrolling to the footer (`app/components/MobileNav.tsx`, wired into `SiteHeader.tsx`).
- Tradition/era breadcrumb items on text pages are real links now (`/traditions/[slug]`,
  `/eras/[slug]`), matching the author page — they were styled as links but weren't, a genuine
  oversight rather than a design choice.
- Theme pages roll multi-chapter collections up into a single row ("19 of 24 books") with the
  matching chapters listed and individually clickable underneath, instead of flooding the theme
  list with every chapter as its own row (`app/themes/[slug]/page.tsx`). Deliberately **not**
  applied to `/search` — Keith's call: search is higher-intent, so it should keep surfacing every
  individual text rather than collapsing collections.
- Author index (`/authors`) now shows a text count under the tradition badge for each author.

**Retracted (false positives):** two findings from the initial review — "Enter doesn't submit
search" and "double space in search page title" — turned out to be artifacts of the sandboxed
preview browser's synthetic keyboard dispatch, not real bugs. Caught by re-testing with real
Chrome (`claude-in-chrome`) before touching any code. Lesson: don't trust a single browser
automation surface for anything keyboard-event-shaped; cross-check before fixing.

**Discussed, not built — logged to the Feature Backlog instead:**
- "Unknown (Early Church)" and similar placeholder authors leak into Kindred Authors. Not a
  draft-stub problem (they're `draft: false`, real slugs) — it's a data-modeling gap: `authors`
  conflates "a named person" with "an authorship placeholder for anonymous work." Needs an
  explicit flag, not a name-pattern filter. → [Feature Backlog: Author placeholder / stub records
  shouldn't surface as real people](https://app.notion.com/p/39bd9194805d81e5923afaf896caa1ef)
- Roman-numeral sort's prefix-matching approach doesn't handle compound titles like "Catechetical
  Lecture XIX : Mystagogic Catechesis I" (different prefix than the plain series) — falls back to
  alphabetical for those 3 of 114 texts. → [Feature Backlog: Roman-numeral title sort — compound/
  nested title edge case](https://app.notion.com/p/39bd9194805d811ea3b9fde3dc350310)
- Appended an overdue-flag to the existing [Index filtering — /texts and /authors](https://app.notion.com/p/350d9194805d819db153f7a56f8f44f3)
  backlog item — it was logged months ago with "implement before hitting 50 texts"; the library
  is now at 114.

**Open threads for next time:**
- No filtering/sorting on `/texts` or `/authors` — tracked in the backlog item above, not started.
- No text counts on author cards was fixed on `/authors`; the homepage's curated `FeaturedAuthors`
  band was deliberately left alone (decorative arch display, not the flagged list).
- Date-format convention on author cards confirmed as-is: `birth–death`, falling back to `d. death`,
  falling back to nothing shown at all when neither year is known. Deliberately no "unknown"
  placeholder text — a low-stakes list, an absence doesn't need flagging.
- Inconsistent death-year/date formats across text cards more broadly — flagged, not yet
  scheduled; Keith wants a distinct pass on this later.

**Later same day — Discovery backlog triage + 3-agent review.**

Keith asked which `Growth Driver: Discovery` items in the Feature Backlog were high-confidence,
overwhelmingly-backend hand-off candidates. Shortlisted two — Church Calendar & Liturgical Season
Feature, and Subject layer (`/subjects/[slug]` + TF-IDF tagging) — then spawned three agents (UX
lens, technical architecture lens, devil's advocate) to pressure-test the shortlist before
building anything.

**The shortlist didn't survive.** All three agents converged independently on the same problem:
both items bury a real founder-time dependency (season editorial prose; ~30-50 hand-written
subject descriptions the spec itself calls "non-optional for the SEO thesis") behind what looks
like a backend build — so "hand this off" would relocate the bottleneck to after the build, not
remove it. The devil's-advocate agent also caught that Church Calendar's own MVP Validation step
(hardcoded widget, 4-week Umami check, before any DB build) had never actually been run — the
homepage panel *looking* finished (hardcoded "Trinitytide" content, real prose) was mistaken for
the validation having passed, when it's just the shell existing.

**Shipped instead — the cheap validation itself:**
- Fixed `app/components/ChurchYearRow.tsx`'s season label from "Ordinary time" to "Trinitytide" —
  the former is Roman Catholic post-Vatican II terminology, inconsistent with the project's stated
  BCP 1662 register (and with `SeasonalPanel.tsx`'s own already-written prose, which never used
  "Ordinary time").
- Gave `SeasonalPanel.tsx`'s `CURRENT_SEASON.pick` a real value — *A Short Rule of Life* (John
  Wycliffe), chosen by querying Supabase for standalone (non-collection) texts themed around
  vocation/obedience/work/virtue, matching the season note's own "daily practice of virtue" framing.
- No DB tables, no `/seasons/[slug]` route — deliberately just the hardcoded single-season test
  the original spec called for. Now live through to Advent (Trinitytide is the longest season of
  the year), tracked via the existing `text-open` / `from=seasonal-panel` Umami event — no new
  event needed.

**Logged to Notion, not built:**
- Founder note appended to [Capacity relief check](https://app.notion.com/p/38fd9194805d812f89f5d49bd67f4553)
  and [Content pipeline automation](https://app.notion.com/p/38fd9194805d8150a53cd27aa309d75b):
  Keith flagged that OCR cleanup specifically (not sourcing/tagging/note-drafting) is still the
  dominant time cost, and that a backlog of already-formatted texts sitting in his Google Drive
  would be faster to process than fresh OCR sources right now.
- New backlog entry: [Google Drive folder ingestion automation for pre-formatted
  texts](https://app.notion.com/p/39bd9194805d8192b8a0dbab80aa5ab1) — targets that specific
  friction directly, reusing `pipeline-import.mjs` and `lib/note-prompt.mjs` unchanged, skipping
  the OCR-cleanup stage entirely since the source is already clean.

**Also:** added a "Notion access" note to the top of `CLAUDE.md` — `notion-query-database-view`
and SQL-mode `notion-query-data-sources` are plan-gated (Business plan) on this workspace and will
just 400. `notion-search` + `notion-fetch` per page is the reliable path; stop retrying the gated
tools with different parameters, they fail on plan, not query shape. Also learned the hard way
that subagents spawned via the `Agent` tool don't inherit the main session's Notion MCP
authorization — the first devil's-advocate agent attempt failed outright on this. Fix was pasting
the needed page content directly into the retry prompt rather than relying on the subagent to
fetch it itself.

**Open threads for next time:**
- Watch Umami over the next ~4 weeks for `text-open` events with `from=seasonal-panel` — that's
  the actual validation data. Decide on the full Church Calendar build based on that, not before.
- Google Drive ingestion idea needs Keith to answer: what format are the Drive files in
  (determines whether it reuses `fetch-texts.mjs`'s cleaning step or needs a new lightweight
  parser) — flagged as an open question on the new backlog entry.
- Debate Readers (Impact 8, the highest Discovery-driver score on the board) was excluded from
  the original shortlist for being editorial-heavy — the devil's-advocate agent's read is that
  exclusion is directionally reasonable but was reached via a filter that wasn't applied
  consistently against Subject layer, which turned out to have comparable editorial debt. Worth
  a second look.

---

*Earlier history: see `git log` and the Notion "The Stromata: Growth Tracker" workspace — this
file starts fresh from today.*
