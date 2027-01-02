-- 053_author_image_card.sql
--
-- WHY
--
-- /authors draws each portrait 140px wide, but sent the full stored image: 2.0 MB of portraits on a
-- phone's first load and 9.1 MB scrolled to the end (2 Jan 2027, 82 portraits). All of it is Supabase
-- Storage egress, which the free plan shares with Paideia (card "Display-sized, lazy-loaded portraits
-- on /authors", STR-275).
--
-- WHAT
--
-- The address of a small copy, already cut to the author's framing, in the same `authors` bucket.
-- Written by the admin author saves and by scripts/build-portrait-cards.mjs. The file name carries the
-- portrait and framing it was cut from, and the page ignores a card that no longer matches them
-- (scripts/lib/portrait-card.mjs), so null or out of date means "show the full portrait".
--
-- Additive and nullable. Apply it BEFORE the release that carries it: /authors selects this column by name.

ALTER TABLE authors ADD COLUMN image_card_url TEXT;

COMMENT ON COLUMN authors.image_card_url IS
  'Small copy of image_url for author grids, cut to image_focus_x/y and image_zoom. Derived: see scripts/lib/portrait-card.mjs.';
