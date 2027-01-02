-- 057_author_alternate_names.sql
--
-- WHY. Readers look authors up by names the site does not print: John Huss for Jan Hus,
-- Albertus Magnus for Albert the Great, Dionysius the Areopagite (STR-33). Search matched
-- authors.name alone, so those found no author.
--
-- WHAT. One list of other names per author. They show as "Also known as" on the author
-- page, go into its structured data, and /search matches them (lib/authors/names.ts).
-- Visitors already hold table-level SELECT on authors, so no grant is needed.
--
-- Spellings that differ only in accents or ligatures (Valdés/Valdes, Ælfric/Aelfric) and
-- a leading "Saint" are handled by the matcher. Do not store them.
--
-- UNDO: alter table public.authors drop column alternate_names;

alter table public.authors
  add column if not exists alternate_names text[] not null default '{}';

comment on column public.authors.alternate_names is
  'Other names the author is known by, shown on the author page and matched by search.';
