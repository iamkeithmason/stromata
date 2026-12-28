# Pipeline Run — 2026-12-14 (second session: Chesterton)

This was the scheduled weekly run (stored prompt `docs/pipeline/weekly-run-prompt.md`). It fired at 15:10 UTC. An
earlier session had already run the pipeline at about 12:20 UTC and opened PR #309, with its own log at
`2026-12-14.md`. That session left out the four Chesterton prospects. It believed they still needed Keith's
ruling, but the `prospects` table shows a `copyright_ruling` recorded by Keith on 11 Dec. Their notes also mark
them as priority for this week's run, to be treated as score 3.0. This session took those four and nothing else,
so nothing from #309 was redone.

The queue was read and written through `scripts/lib/prospect-store.mjs` against the `prospects` table, then
snapshotted (`prospect-queue-sync.mjs --to-file --write`). The snapshot also carries #309's four queue changes,
because the table already held them. `ANTHROPIC_API_KEY` was not set, so subagents drafted the note drafts and
themes in the register of `scripts/lib/note-prompt.mjs`, one agent per book. This session then re-checked every
note: no em dash, `findBannedPhrases` empty, every quotation found verbatim in its chapter, and 2–6 themes from
the vocabulary.

## Summary
- Processed: 4 pending prospects, all four Chesterton books. No fifth was taken. These four make 55 texts
  (about 290,000 words). PR #309 had already worked through the Notion-scored rows this morning.
- Imported: 4 collections, 55 texts, all `published: false`
  - `orthodoxy-chesterton`: 9 texts (Apology)
  - `heretics-chesterton`: 20 texts (Essay)
  - `st-francis-of-assisi-chesterton`: 10 texts (Hagiography)
  - `everlasting-man-chesterton`: 16 texts (Apology)
- Draft author stub created (`draft: true`): G. K. Chesterton (d. 1936, tradition roman-catholic, era modern). It
  needs a bio and a public-domain portrait.
- Rejected: 0. Held: 0. Errors: 0.
- Verified by direct query:
  - all 55 rows are `published` false with `editorial_introduction` null, a genre, a note_draft and 2–6 themes
  - each collection's orders run 1–n with no gaps; the four collections are draft, with `author_id` null (the byline is derived)
  - the author is `draft = true`
  - all four prospects are `imported`

## Details

Common to all four books:
- **Copyright:** each cleared on the publication-date ground (`copyrightBasis` = `publication-ruling`), using the
  ruling Keith recorded on 11 Dec 2026. Publication years: Heretics 1905, Orthodoxy 1908, St. Francis 1923,
  Everlasting Man 1925. This run wrote no ruling.
- **Source check:** each Project Gutenberg plain-text file answered 200, and its header was re-read before staging.
- **Existence check:** Supabase had no Chesterton author, text or collection.
- **Stage 2:** parsed by a scratch script. It splits the book by chapter and reflows Gutenberg's hard-wrapped lines
  into paragraphs. Indented verse quotations become blockquotes with their line breaks. `_italics_` become
  `*italics*`, and `--` becomes the dash the printed text has.
- **Left out:** the Gutenberg licence and the contents lists.

### orthodoxy-chesterton — Orthodoxy (1908)
Header: "Title: Orthodoxy / Author: G. K. Chesterton" (PG #130). There are 9 texts, one per chapter. The preface
opens the first text under its own heading. Notes and themes are per chapter (e.g. The Ethics of Elfland:
creation, providence, tradition, obedience, humility). Import flags:
- The Eternal Revolution is long with no headings, so sections will be drafted.
- The Suicide of Thought has one 857-word paragraph.

### heretics-chesterton — Heretics (1905)
Header: "Title: Heretics / Author: G. K. Chesterton" (PG #470). There are 20 texts, one per essay. Genre is Essay.
The source's lower-case title "On the negative spirit" was set in title case to match its own contents list. Three
essays carry a paragraph of 800+ words, so breaks will be proposed.

### st-francis-of-assisi-chesterton — St. Francis of Assisi (1923)
Header: "Title: St. Francis of Assisi / Author: G. K. Chesterton" (PG #63084, from the Hodder and Stoughton
People's Library edition). There are 10 texts, one per chapter. Hodder and Stoughton's list of other books and
the series preface at the end of the volume were left out. Five chapters carry a paragraph of 800+ words.

### everlasting-man-chesterton — The Everlasting Man (1925)
Header: "Title: The Everlasting Man / Author: G. K. Chesterton" (PG #65688). There are 16 texts: the
Introduction, Part I's eight chapters, Part II's six, and the Conclusion. The two short appendices follow the
Conclusion in the same text, under their own headings. The transcriber's note was left out. Titles carry the part,
e.g. "The Everlasting Man, Part II: The God in the Cave". Import flags:
- The Antiquity of Civilisation (10,700 words) needs sections.
- Five chapters carry a paragraph of 800+ words.

## Needs Keith
- **Author bio and portrait:** G. K. Chesterton needs both before the author comes out of draft. The prospect notes
  ask for a pre-1929 photograph from Wikimedia Commons.
- **Editorial drafts:** run `npm run generate:review-drafts` (with `--sections` and `--paragraphs`) to draft the
  sections and paragraph breaks the importer flagged.
