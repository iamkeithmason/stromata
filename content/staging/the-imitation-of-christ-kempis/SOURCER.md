# Sourcer draft — Thomas à Kempis — The Imitation of Christ

- **Author:** Thomas à Kempis
- **Slug:** `the-imitation-of-christ-kempis`
- **Pinned edition:** https://ccel.org/ccel/k/kempis/imitation/cache/imitation.txt
- **Fetched:** https://ccel.org/ccel/k/kempis/imitation/cache/imitation.txt (2026-12-02T04:05:58.631Z)
- **Prospect:** https://app.notion.com/p/Thomas-Kempis-The-Imitation-of-Christ-3ced9194805d810d846df36b0eb0a71b
- **Staged by:** sourcer-agent v0

This is a **draft bundle for review**. Nothing here is published or in the database.
The deterministic clean has been applied to `body.md`; every risky correction is left
un-applied in `ocr-report.md` for you to accept/reject.

## ⚑ Flags

- author-missing: author is not yet in the corpus — create the author record before import

## Proposed metadata (confirm before import)

- Genre: Meditation
- Themes: humility, obedience, contemplation, virtue, sacraments
- OCR quality: high
- Collection shape: **collection** — The work is the classic four-book Imitation; this edition explicitly renumbers the Holy Communion treatise as Book Four, giving four reader-navigable books.
  1. Book One: Thoughts Helpful in the Life of the Soul
  2. Book Two: The Interior Life
  3. Book Three: Internal Consolation
  4. Book Four: On the Blessed Sacrament

## Detection summary (see `ocr-report.md`)

- Scanno flags: 0
- Orphaned footnote markers: 183
- Suspect Greek runs: 0
- Near-homographs to choose: 0

## Bundle files

- ☑ `raw.txt`
- ☑ `body.md`
- ☑ `provenance.yml`
- ☑ `metadata.yml`
- ☑ `ocr-report.md`
- ☑ `SOURCER.md`

## Next steps (editor)

1. Review `body.md` and edit `ocr-report.md`, then run
   `node scripts/detect-scannos.mjs --apply-reviewed=content/staging/the-imitation-of-christ-kempis/ocr-report.md`.
2. Confirm the proposed genre / themes / collection structure in `metadata.yml`.
3. Create the author record (admin Wikipedia lookup) before import — flagged above.
4. Move the reviewed text into the normal import path and publish from the admin UI.
