-- 053_search_common_words.sql
--
-- WHY. Searching a common word could time out (STR-294). search_texts_body ranked
-- EVERY matching text, and ranking reads each text's stored word list: for "grace",
-- 521 texts and about 3,500 database pages. Those pages take 10 ms to read when they
-- are in memory and 1 to 3 s when they are not, and on this shared instance they drop
-- out of memory after about 30 idle seconds (measured 2 Jan 2027). Visitors' queries
-- are cancelled at 3 s.
--
-- WHAT. `search.common_words` holds, for each word found in 60 or more published
-- texts (about 3,650 words), how often each text uses it. The function uses those
-- counts to pick a shortlist, then ranks only the shortlist with ts_rank_cd as before.
-- 60 texts for one word, where the count alone already gives the ts_rank_cd order;
-- 150 for several words, where closeness matters too. Words outside the table match
-- fewer than 60 texts, so all of those are ranked.
--
-- CHECKED in rolled-back transactions on production, against the live function: same
-- texts, order and excerpts for grace, faith, prayer, love of god, on the providence
-- of god and "kingdom of heaven"; 18 of 20 the same for "grace or works". "grace" after
-- 33 idle seconds: 1.2 s, against 3 to 4.6 s.
--
-- FRESHNESS. Rebuilt nightly by pg_cron (about 3.5 s). A text published since the last
-- rebuild has no count, and a text with no count is always ranked, so it is findable
-- at once.
--
-- COST. About 6 MB of the 500 MB database allowance. No egress: nothing leaves the
-- database that did not before.
--
-- ACCESS. The function stays SECURITY INVOKER, which is how production has it (036 and
-- 037 say DEFINER; it was altered there since, and anon can read body_tsv). So anon
-- needs to read the counts, which cover published texts only. They sit in their own
-- schema, which the public API does not expose.

create schema if not exists search;

create materialized view search.common_words as
  select w.lexeme,
         array_agg(t.accession_number order by t.accession_number) as text_numbers,
         array_agg(cardinality(w.positions) order by t.accession_number) as counts
  from public.texts t, unnest(t.body_tsv) as w(lexeme, positions, weights)
  where t.published
  group by w.lexeme
  having count(*) >= 60;

-- Unique, so the nightly refresh can run concurrently and never block a search.
create unique index common_words_lexeme_idx on search.common_words (lexeme);

grant usage on schema search to anon, authenticated, service_role;
grant select on search.common_words to anon, authenticated, service_role;

create or replace function public.search_texts_body(term text, max_results int default 20)
returns table (id uuid, rank real, excerpt text, has_before boolean, has_after boolean)
language sql
stable
security invoker
set search_path = public
as $$
  with q as materialized (
    select websearch_to_tsquery('english', coalesce(term, '')) as tsq,
           tsvector_to_array(to_tsvector('english', coalesce(term, ''))) as words
  ),
  matched as materialized (
    select t.id, t.title, t.accession_number
    from texts t, q
    where t.published
      and t.body_tsv @@ q.tsq
  ),
  counted as materialized (
    -- With several words, a text counts for as much as its scarcest one.
    select u.text_number, min(u.n) as n
    from q
    join search.common_words c on c.lexeme = any (q.words)
    cross join lateral unnest(c.text_numbers, c.counts) as u(text_number, n)
    group by u.text_number
  ),
  ordered as materialized (
    select m.id, m.title, c.n,
           row_number() over (order by c.n desc nulls last, m.title) as place
    from matched m
    left join counted c on c.text_number = m.accession_number
  ),
  hits as materialized (
    select o.id, o.title, ts_rank_cd(t.body_tsv, q.tsq) as rank
    from ordered o
    join texts t on t.id = o.id, q
    where o.n is null
       or o.place <= case when cardinality(q.words) > 1 then 150 else 60 end
    order by rank desc, o.title
    limit least(greatest(coalesce(max_results, 20), 1), 50)
  ),
  h as materialized (
    select
      hits.id,
      hits.title,
      hits.rank,
      t.body,
      ts_headline('english', t.body, q.tsq,
        'MaxFragments=1, MaxWords=35, MinWords=15, StartSel="", StopSel=""') as hl
    from hits
    join texts t on t.id = hits.id, q
  )
  select
    h.id,
    h.rank,
    h.hl,
    not starts_with(h.body, h.hl),
    right(h.body, length(h.hl)) <> h.hl
  from h
  order by h.rank desc, h.title
$$;

select cron.schedule(
  'stromata-search-common-words',
  '47 2 * * *',
  'refresh materialized view concurrently search.common_words'
);
