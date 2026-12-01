-- 048_readings.sql
--
-- WHY
--
-- A `collection` is one work in parts (the Great Didactic's chapters): each
-- text carries a single `collection_id`, and the collection's byline is
-- derived from its texts. That model cannot hold an editor's selection across
-- authors, such as "The Fathers on Education" (Basil, Chrysostom, Jerome,
-- Augustine), the companion to a Stromata print edition. A text in such a
-- selection may also belong to a work, or to more than one selection.
--
-- So a Reading is its own thing (Keith, 1 Dec 2026): an editor's ordered set of
-- texts with an introduction, and a one-line note per text on why it is there.
-- The reader page shows "Part of <Reading>, 2 of 4" with a link to the next
-- text, which is the second-text prompt the retention goal is after.
--
-- WHAT
--
-- `readings`       — title, subtitle, slug, the editor's introduction, published.
-- `reading_texts`  — (reading, text, position, note). Many-to-many: a text can
--                    sit in several Readings, and in a collection as well.
--
-- Public read follows 023: a published Reading is readable; its rows are
-- readable when the Reading AND the text are both published, so a draft text
-- never leaks through a Reading. Writes stay service_role only (no policy).

create table public.readings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  introduction text,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint readings_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.reading_texts (
  reading_id uuid not null references public.readings(id) on delete cascade,
  text_id uuid not null references public.texts(id) on delete cascade,
  position integer not null check (position > 0),
  note text check (note is null or char_length(note) <= 280),
  primary key (reading_id, text_id),
  unique (reading_id, position) deferrable initially deferred
);

create index reading_texts_text_id_idx on public.reading_texts(text_id);

comment on table public.readings is
  'An editor''s ordered selection of texts across authors (a "Reading"), with an introduction. Distinct from collections, which are one work in parts.';
comment on column public.reading_texts.note is
  'One sentence on why this text is in the Reading (max 280 chars). Shown on the Reading page.';

alter table public.readings enable row level security;
alter table public.reading_texts enable row level security;

create policy "Published readings are publicly readable"
  on public.readings for select to anon, authenticated
  using (published = true);

create policy "Reading links for published readings and texts are publicly readable"
  on public.reading_texts for select to anon, authenticated
  using (
    exists (select 1 from public.readings r where r.id = reading_texts.reading_id and r.published)
    and exists (select 1 from public.texts t where t.id = reading_texts.text_id and t.published)
  );

grant select on public.readings to anon, authenticated;
grant select on public.reading_texts to anon, authenticated;

-- The first Reading, unpublished: Keith writes the introduction and publishes
-- it from /admin/readings. Texts are matched by slug, so a missing one is
-- simply skipped rather than failing the migration.
insert into public.readings (slug, title, subtitle)
values ('fathers-on-education', 'The Fathers on Education', 'Four early Christian writers on how the young should be taught');

insert into public.reading_texts (reading_id, text_id, position)
select r.id, t.id, v.position
from public.readings r
cross join (values
  ('address-to-young-men-on-the-right-use-of-greek-literature', 1),
  ('the-golden-book-on-the-education-of-children', 2),
  ('letter-107-to-laeta', 3),
  ('on-the-catechising-of-the-uninstructed', 4)
) as v(slug, position)
join public.texts t on t.slug = v.slug
where r.slug = 'fathers-on-education';
