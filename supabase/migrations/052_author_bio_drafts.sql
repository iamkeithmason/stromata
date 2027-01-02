-- 052_author_bio_drafts.sql
--
-- WHY
--
-- On 2 Jan 2027, 106 live authors had a published text: 71 with a raw Wikipedia
-- bio, 9 with none, 24 with a bio whose source was never recorded. Author pages
-- are search landing pages, so Keith asked (backlog card STR-202, approved 31 Dec
-- 2026) for house-voice bios, drafted by Claude and approved one at a time from
-- his phone at /admin/review/authors.
--
-- WHAT
--
-- `author_bio_drafts`, one row per author with a draft or a decision:
--   draft         the proposed bio, edited in the queue, never shown to readers
--   state         pending, held, or approved
--   replaced_bio  the live bio as it stood before the last approval, so an
--                 approval can be undone
-- The live fields stay where they are: approving writes authors.bio and sets
-- authors.bio_source to "Editorial, <date>". Which authors still need work is
-- read from those two fields (scripts/lib/author-bios.mjs), not stored here.
--
-- A table of its own, not columns on `authors`: the author page selects `*` with
-- the public key, so a draft column there would be readable by anyone (the
-- exposure 026 closed for texts and collections). RLS is on with no policy, and
-- the default grants are revoked.
--
-- Additive: no existing row or column changes.

CREATE TABLE author_bio_drafts (
  author_id    UUID PRIMARY KEY REFERENCES authors (id) ON DELETE CASCADE,
  draft        TEXT,
  state        TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'approved', 'held')),
  replaced_bio TEXT,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE author_bio_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON author_bio_drafts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON author_bio_drafts TO service_role;

COMMENT ON TABLE author_bio_drafts IS
  'Drafted author bios awaiting Keith at /admin/review/authors. Admin only; the live bio is authors.bio.';
