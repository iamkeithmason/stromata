-- 056_search_index_for_visitors.sql
--
-- WHY. 054 and 055 did not fully fix STR-294: the first search after a quiet spell
-- could still time out. The cause is a migration applied on 25 Nov 2026
-- (search_texts_body_security_invoker, not in this folder). It made the function run as
-- the visitor, to clear a security-advisor warning. Visitors read `texts` through a
-- row-security rule, and under one Postgres will not use an index for the word match
-- (the @@ operator is not marked leakproof), so every search tested the stored word
-- list of every published text. Checks run as `postgres` skip the rule and miss it:
-- test this function with `set local role anon`.
--
-- WHAT
-- 1. search.matching_texts runs as its owner and returns only the ids of published
--    texts that match. It is the one step that needs the index. It sits in `search`,
--    which the public API does not expose, so it cannot be called from outside.
--    search_texts_body itself stays SECURITY INVOKER.
-- 2. The excerpt is taken from a text's first 20,000 characters when the search matches
--    there, and from the whole text otherwise. The excerpt shown can differ; the
--    results and their order do not.
--
-- MEASURED 2 Jan 2027 as anon, "grace", rolled back: 6,052 database pages read before,
-- 2,148 after; 0.54 s before, 0.23 s after, both with the data in memory.
--
-- The setting from 055 is dropped here: the helper carries its own.

create or replace function search.matching_texts(tsq tsquery)
returns setof uuid
language sql
stable
security definer
set search_path = ''
set enable_seqscan = off
as $$
  select t.id
  from public.texts t
  where t.published
    and t.body_tsv operator(pg_catalog.@@) tsq
$$;

revoke all on function search.matching_texts(tsquery) from public;
grant execute on function search.matching_texts(tsquery) to anon, authenticated, service_role;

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
    from q
    cross join lateral search.matching_texts(q.tsq) as m(id)
    join texts t on t.id = m.id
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
      ts_headline('english',
        case when to_tsvector('english', left(t.body, 20000)) @@ q.tsq
             then left(t.body, 20000) else t.body end,
        q.tsq,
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
