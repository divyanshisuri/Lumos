-- M1 foundation: roles, content schema, student profiles.
-- NOT VERIFIED against a live project (Supabase unreachable from the dev sandbox).
-- Apply to a test project first. Never edit production directly.

create extension if not exists pgcrypto;

create or replace function public.app_role()
returns text
language sql
stable
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'role',
    'student'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select public.app_role() = 'admin';
$$;

create or replace function public.is_demo()
returns boolean
language sql
stable
as $$
  select public.app_role() = 'demo';
$$;

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null,
  year_level text not null,
  target_tests text[] not null default '{}',
  test_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject text not null,
  years text[] not null default '{}',
  tests text[] not null default '{}',
  cover_url text,
  amazon_url text,
  sample_pages jsonb not null default '[]'::jsonb,
  unlock_code_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  verify_before_launch boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete cascade,
  name text not null,
  question_count int,
  time_minutes int,
  weight_note text,
  position int not null default 0,
  verify_before_launch boolean not null default true,
  created_at timestamptz not null default now(),
  unique (exam_id, name)
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  subject text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.passages (
  id uuid primary key default gen_random_uuid(),
  title text,
  body text not null,
  source text not null default 'book',
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  year_level text not null,
  skill_slug text,
  question_text text not null,
  question_type text not null default 'mcq',
  options jsonb,
  correct_answer text,
  answer_index int,
  explanation text,
  hint text,
  difficulty smallint not null default 3 check (difficulty between 1 and 5),
  book_id uuid references public.books (id) on delete set null,
  book_page int,
  passage_id uuid references public.passages (id) on delete set null,
  media jsonb,
  source text not null default 'book',
  status text not null default 'draft'
    check (status in ('draft', 'in_review', 'published', 'retired')),
  import_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'questions'
      and column_name = 'difficulty' and data_type = 'text'
  ) then
    alter table public.questions alter column difficulty drop default;
    alter table public.questions alter column difficulty type smallint
      using (case lower(difficulty)
        when 'easy' then 1
        when 'medium' then 3
        when 'hard' then 5
        else 3
      end);
    alter table public.questions alter column difficulty set default 3;
  end if;
end $$;

alter table public.questions add column if not exists year_level text;
alter table public.questions add column if not exists skill_slug text;
alter table public.questions add column if not exists question_type text not null default 'mcq';
alter table public.questions add column if not exists answer_index int;
alter table public.questions add column if not exists hint text;
alter table public.questions add column if not exists book_id uuid references public.books (id) on delete set null;
alter table public.questions add column if not exists book_page int;
alter table public.questions add column if not exists passage_id uuid references public.passages (id) on delete set null;
alter table public.questions add column if not exists media jsonb;
alter table public.questions add column if not exists source text not null default 'book';
alter table public.questions add column if not exists status text not null default 'draft';
alter table public.questions add column if not exists import_key text;
alter table public.questions add column if not exists updated_at timestamptz not null default now();

create unique index if not exists questions_import_key_idx
  on public.questions (import_key) where import_key is not null;

create table if not exists public.fun_facts (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  source_link text,
  skill_slug text,
  status text not null default 'draft'
    check (status in ('draft', 'in_review', 'published', 'retired')),
  created_at timestamptz not null default now()
);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid references auth.users (id) on delete cascade,
  student_id uuid references public.students (id) on delete cascade,
  exam_id uuid references public.exams (id) on delete set null,
  mode text not null default 'practice' check (mode in ('practice', 'mock', 'placement')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  check (student_user_id is not null or student_id is not null)
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  student_user_id uuid references auth.users (id) on delete cascade,
  answer_given text,
  is_correct boolean,
  time_seconds int,
  created_at timestamptz not null default now()
);

create table if not exists public.imports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users (id) on delete set null,
  kind text not null,
  filename text,
  status text not null default 'draft',
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users (id) on delete set null,
  params jsonb not null default '{}'::jsonb,
  status text not null default 'queued',
  cost_aud numeric(10, 4),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists questions_student_feed_idx
  on public.questions (subject, year_level, status);
create index if not exists answers_student_idx
  on public.answers (student_user_id, created_at);
create index if not exists attempts_student_idx
  on public.attempts (student_user_id, started_at);
create index if not exists students_parent_idx
  on public.students (parent_id);
