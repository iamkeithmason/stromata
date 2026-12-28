-- 051_print_edition_apparatus.sql
--
-- WHY
--
-- A print edition carries apparatus the site lacks: the translator's notes with
-- repaired Greek, his introduction, a preface, a timeline, a map, questions for
-- reading, a frontispiece. It lived in files in a kit outside the repo. The epic
-- "One Edition, Two Outputs (Web and Print)" wants one source of truth, so the
-- book is an export and the site can show the same material later (backlog card
-- STR-252).
--
-- WHAT
--
-- `print_edition_apparatus`: one row per edition and kind, the content as JSONB
-- in the shape print/scripts/edition.py reads. It hangs off `print_editions`
-- (050) and not `collections`, because an edition may bundle standalone texts:
-- The Fathers on Education has no collection of its own.
--
-- Not public. No page reads it yet, and the preface and questions are the
-- editor's own writing, so there is no read policy and no grant to anon or
-- authenticated. The card that first shows a kind on the site adds the policy
-- for that kind. Reads and writes are service_role only.

create table public.print_edition_apparatus (
  edition_id uuid not null references public.print_editions(id) on delete cascade,
  kind text not null,
  content jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (edition_id, kind),
  constraint print_edition_apparatus_kind check (kind in (
    'corrections', 'notes', 'introduction', 'map', 'frontispiece', 'timeline', 'preface', 'questions'
  ))
);

create function public.touch_print_edition_apparatus() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger print_edition_apparatus_touch before update on public.print_edition_apparatus
  for each row execute function public.touch_print_edition_apparatus();

comment on table public.print_edition_apparatus is
  'A print edition''s apparatus (notes, corrections, introduction, preface, timeline, map, questions, frontispiece), one row per kind. Read by print/scripts/edition.py. Not public.';

alter table public.print_edition_apparatus enable row level security;
revoke all on public.print_edition_apparatus from anon, authenticated;
grant select, insert, update, delete on public.print_edition_apparatus to service_role;
revoke execute on function public.touch_print_edition_apparatus() from public, anon, authenticated;
