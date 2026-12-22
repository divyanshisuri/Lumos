-- M2: section assignment, book manager fields. NOT VERIFIED (no reachable project).

alter table public.questions add column if not exists section_id uuid references public.sections (id) on delete set null;
create index if not exists questions_section_idx on public.questions (section_id);

alter table public.books add column if not exists featured boolean not null default false;
alter table public.books add column if not exists preview_question_ids uuid[] not null default '{}';
alter table public.books add column if not exists asin text;
