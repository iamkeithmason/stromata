-- 050_print_editions.sql
--
-- WHY
--
-- The Stromata publishes annotated print editions of texts it already hosts.
-- The first, On the Priesthood (Annotated), is a KDP paperback on Amazon
-- (ASIN B0HRQR7VX9). A reader who values a text online is the likeliest buyer
-- of it in print, so every text and collection an edition contains says so,
-- with a quiet "Also in print" block at the end of the text and on the
-- collection page (backlog card "Link print editions from the texts and
-- collections they contain", Keith, 2 Dec 2026).
--
-- An edition may hold one collection (On the Priesthood, six books), several
-- standalone texts (the Fathers on Education volume), or both. So the edition
-- is its own row and a join table names what it contains; adding the next book
-- is an admin row, not a code change.
--
-- WHAT
--
-- `print_editions`       — slug, title, subtitle, isbn, asin, format,
--                          price_label, cover_image_path, published.
-- `print_edition_items`  — (edition, text) or (edition, collection): exactly
--                          one of the two per row. A text page shows editions
--                          linked to the text itself or to its collection.
--
-- Links are plain amazon.co.uk/dp/<ASIN> and amazon.com/dp/<ASIN> (no
-- Associates tag, no location detection: the pages stay statically cached).
--
-- Public read: a published edition and its rows. Writes stay service_role only.

create table public.print_editions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  isbn text,
  asin text not null,
  format text not null default 'Paperback',
  price_label text,
  cover_image_path text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint print_editions_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint print_editions_asin_format check (asin ~ '^[A-Z0-9]{10}$'),
  constraint print_editions_isbn_format check (isbn is null or isbn ~ '^[0-9]{13}$'),
  -- A site path (/print-editions/x.jpg) or an https URL; never a javascript: or data: URL.
  constraint print_editions_cover_path check (cover_image_path is null or cover_image_path ~ '^(/[^/]|https://)')
);

create table public.print_edition_items (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.print_editions(id) on delete cascade,
  text_id uuid references public.texts(id) on delete cascade,
  collection_id uuid references public.collections(id) on delete cascade,
  constraint print_edition_items_one_target check ((text_id is null) <> (collection_id is null)),
  unique (edition_id, text_id),
  unique (edition_id, collection_id)
);

create index print_edition_items_text_id_idx on public.print_edition_items(text_id);
create index print_edition_items_collection_id_idx on public.print_edition_items(collection_id);

comment on table public.print_editions is
  'A Stromata print edition (a KDP paperback) of texts the site hosts. Linked from the texts and collections it contains.';
comment on table public.print_edition_items is
  'What a print edition contains: one row per text or per collection (exactly one of the two).';

alter table public.print_editions enable row level security;
alter table public.print_edition_items enable row level security;

create policy "Published print editions are publicly readable"
  on public.print_editions for select to anon, authenticated
  using (published = true);

create policy "Items of published print editions are publicly readable"
  on public.print_edition_items for select to anon, authenticated
  using (exists (select 1 from public.print_editions e where e.id = print_edition_items.edition_id and e.published));

grant select on public.print_editions to anon, authenticated;
grant select on public.print_edition_items to anon, authenticated;

-- The first edition, live on Amazon since Dec 2026, linked to its collection
-- (and so to all six books). No cover image yet: Keith adds one from
-- /admin/print-editions, and the block shows without a thumbnail until then.
insert into public.print_editions (slug, title, subtitle, isbn, asin, format, price_label, published)
values (
  'on-the-priesthood-annotated',
  'On the Priesthood (Annotated)',
  'A Dialogue in Six Books',
  '9798141584015',
  'B0HRQR7VX9',
  'Paperback',
  '£7.99',
  true
);

insert into public.print_edition_items (edition_id, collection_id)
select e.id, c.id
from public.print_editions e
join public.collections c on c.slug = 'on-the-priesthood'
where e.slug = 'on-the-priesthood-annotated';
