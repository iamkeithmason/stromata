# Print editions

The build for The Stromata's annotated 5 × 8 in paperbacks. `scripts/`, `assets/`, `fonts/` and `mapdata/` are shared;
each title has a folder named for its collection. Nothing in `app/` or `lib/` reads `print/`, and it is on
`SITE_IRRELEVANT` in `scripts/vercel-ignore-build.sh`, so print work never deploys the site.

## Build

```bash
python3 print/scripts/build_full.py on-the-priesthood     # interior, about 6 seconds
python3 print/scripts/build_cover.py on-the-priesthood    # cover, and a copy with guides
python3 print/scripts/verify_build.py on-the-priesthood   # word for word the printed book?
```

Output goes to `print/<slug>/build/` (gitignored). Needs Python 3, XeLaTeX (`texlive-xetex texlive-latex-recommended
texlive-latex-extra texlive-pictures lmodern`), `librsvg2-bin`, `poppler-utils`, and
`pip install qrcode pillow python-barcode`.

`build_full.py` runs `check_apparatus.py` first and stops if a quotation in the questions is not word for word in its
book, or the timeline cites a section that does not exist.

## Where things live

| What | Where |
|---|---|
| Names, title page, copyright page, ISBN, page count, cover copy | `<slug>/edition.json` |
| The base text and the editor's paragraph breaks | `<slug>/text/` (`bookN-1889.json` is never edited; `bookN-edits.json` is) |
| The four works of *The Fathers on Education*, and which file, breaks and extras each has | `edition.json` `works`, `<slug>/text/` |
| Notes, corrections, introduction, map, frontispiece | the database, with `<slug>/*.json` as the fallback |
| Preface, questions, timeline, and an introduction the editor wrote | the database, with `<slug>/private/` as the fallback |
| Fingerprints of the files sent to KDP | `<slug>/printed.json` |

**This repository is public.** `private/` is gitignored because it holds the editor's own writing. A fresh clone has no
`private/` and doesn't need it: both titles' eight kinds have been in the database since 28 Dec 2026. *The Fathers on
Education*'s introduction, headnotes and glossary of names are Keith's too, so they are one private kind, `introduction`
(`{text, headnotes, names}`); On the Priesthood's introduction is Stephens's and public domain. For a title that has not
moved yet, put its files in `private/` under the names in `scripts/edition.py`. Never commit finished PDFs either.

## The apparatus in the database

`print_edition_apparatus` (migration 051) holds one row per edition and kind, linked to `print_editions`. The build
scripts take `--source`:

- `auto` (default): the database where it holds a kind, else the file. It prints which it used, and warns if a kind held
  in both places differs.
- `db`: the database only, and stops if anything is missing. This is the test that a title has fully moved.
- `files`: the files only.

```bash
python3 print/scripts/push_apparatus.py on-the-priesthood                              # dry run
python3 print/scripts/push_apparatus.py on-the-priesthood --kinds=corrections --write  # one kind at a time
```

It never replaces a stored kind that differs from the file unless given `--overwrite`: once a kind has moved, the
database is the source. Reading needs `SUPABASE_SERVICE_ROLE_KEY`; one build costs about 45 KB of Supabase egress.

`notes.json` and `corrections.json` are also read by `scripts/backfill-translator-notes.mjs`, so keep the files until
that script reads the table.

## Changing a title

- Move a paragraph break: edit the opening words in `text/bookN-edits.json`. The build reports how many it placed.
- The words of the text are never edited. Anything editorial lives in the edits files or the apparatus.
- After a deliberate change, `verify_build.py` fails and names the first page. Compare the pages as images; once the new
  files have gone to KDP, re-record them with `--record=<interior.pdf>,<cover.pdf>`.

## The two shapes of a title

- **One work in books** (`books` in `edition.json`): On the Priesthood, a dialogue with speakers and reported speech.
- **Several works** (`works`): The Fathers on Education. Each has its own opener, headnote and running head, and any of: the
  translator's argument, notice or outline set small before the text, chapter headings, endnotes or a glossary after it.
  An `appendix` can reprint a first edition's front matter. Notes, headnotes and repairs are keyed by the site's text slug.

`hyphen_min` (Keith, 1 Dec 2026: no word broken with only two or three letters either side) is on for The Fathers on
Education and for every later title. On the Priesthood was printed before the rule; adding it there changes line breaks, so
it waits for a new printing.

`verify_build.py` compares words. A style lost on a line (italic to roman) passes it, so compare the pages as images as well.

`parse_ccel.py` (CCEL page to JSON) and `autobreak.py` (proposed paragraph breaks) help start a title. The one-off scripts
that made this book's texts from OCR and the EEBO transcription, with the scans' OCR and the record of checks, stay in its
build kit in the print project's files; the build does not need them.

Tests: `python3 -m unittest discover -s print/scripts -p 'test_*.py'`

Fonts are SIL Open Font License (texts beside them). Map data is Natural Earth, public domain.
