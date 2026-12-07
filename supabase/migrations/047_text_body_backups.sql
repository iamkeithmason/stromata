-- 047_text_body_backups.sql
--
-- A place to keep a published text's previous body (and its provenance fields) when the body is
-- replaced wholesale, so a swap can be undone. First used 28 Nov 2026 for the Babylonian Captivity,
-- whose body was the 1959 Luther's Works revision and was replaced with Steinhaeuser's 1916 text.
-- RLS on, no policies, no grants: service role only. Nothing public reads it.

CREATE TABLE text_body_backups (
  id          SERIAL PRIMARY KEY,
  text_id     UUID NOT NULL REFERENCES texts(id) ON DELETE CASCADE,
  body        TEXT NOT NULL,
  source_attribution TEXT,
  provenance_notes   TEXT,
  translation_notes  TEXT,
  source_url  TEXT,
  reason      TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE text_body_backups ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON text_body_backups FROM PUBLIC, anon, authenticated;
