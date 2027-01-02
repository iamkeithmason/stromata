-- 055_search_always_uses_index.sql
--
-- WHY. After 054, a cold search for "grace" could still time out (1 of 15 calls on
-- 2 Jan 2027). Postgres thinks `texts` is small, because its main table is 2 MB, and
-- sometimes scans it instead of using texts_body_tsv_idx. A scan tests the stored word
-- list of every text, which live outside the main table and are the slow cold read 054
-- exists to avoid: 2.2 s of a 2.8 s search in the plan measured that day.
--
-- WHAT. Inside this function only, table scans are off, so the match uses the index.

alter function public.search_texts_body(text, int) set enable_seqscan = off;
