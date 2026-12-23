-- Legal guardrails + scale: least-privilege grants, anon restrictions, indexes.
-- NOT VERIFIED against a live project.

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- Anon may read only published-filtered content. The books table itself is
-- never anon-readable: it holds unlock_code_hash, and the redeem RPC compares
-- that hash directly, so exposing it would expose the code. Anon reads the
-- books_public view instead, which has no hash column.
grant select on public.questions to anon;
grant select on public.fun_facts to anon;

create or replace view public.books_public with (security_invoker = true) as
  select id, title, subject, years, tests, cover_url, amazon_url,
    sample_pages, featured, preview_question_ids, asin
  from public.books;

grant select on public.books_public to anon, authenticated;

-- Authenticated read access to shared reference and published content.
-- Admin content writes also need table privileges; RLS still decides rows.
grant select, insert, update, delete on public.questions, public.books,
  public.fun_facts, public.exams, public.sections, public.skills,
  public.passages to authenticated;
grant select on public.announcements to authenticated;

-- Authenticated own-data tables. RLS restricts rows to the owner or admin.
grant select, insert, update, delete on public.students,
  public.attempts, public.answers to authenticated;

-- Admin-managed content. RLS restricts writes to app_metadata admins.
grant select, insert, update, delete on public.imports,
  public.generation_jobs to authenticated;
grant insert on public.audit_log to authenticated;
grant select on public.audit_log to authenticated;

-- Unlock outcomes are readable by their owner. Attempts stay private.
grant select on public.unlock_redemptions to authenticated;
grant select on public.unlock_attempts, public.action_rate_limits to authenticated;

do $$
begin
  if to_regclass('public.profiles') is not null then
    execute 'grant select, insert, update, delete on public.profiles to authenticated';
  end if;
  if to_regclass('public.user_stats') is not null then
    execute 'grant select, insert, update, delete on public.user_stats to authenticated';
  end if;
  if to_regclass('public.user_progress') is not null then
    execute 'grant select, insert, update, delete on public.user_progress to authenticated';
  end if;
  if to_regclass('public.announcements') is not null then
    execute 'grant select, insert, update, delete on public.announcements to authenticated';
  end if;
end $$;

-- Reference tables must not be readable while logged out.
drop policy if exists exams_read on public.exams;
create policy exams_read on public.exams
  for select using (auth.uid() is not null);
drop policy if exists sections_read on public.sections;
create policy sections_read on public.sections
  for select using (auth.uid() is not null);
drop policy if exists skills_read on public.skills;
create policy skills_read on public.skills
  for select using (auth.uid() is not null);
drop policy if exists passages_read_published on public.passages;
create policy passages_read_published on public.passages
  for select
  using (
    auth.uid() is not null
    and (
      public.is_admin()
      or exists (
        select 1 from public.questions q
        where q.passage_id = passages.id and q.status = 'published'
      )
    )
  );

do $$
begin
  if to_regclass('public.announcements') is not null then
    execute 'drop policy if exists announcements_read on public.announcements';
    execute $p$
      create policy announcements_read on public.announcements
        for select using (auth.uid() is not null)
    $p$;
  end if;
end $$;

-- Scale: index every column used in a filter.
create index if not exists questions_status_subject_year_idx
  on public.questions (status, subject, year_level);
create index if not exists questions_skill_idx on public.questions (skill_slug);
create index if not exists questions_book_idx on public.questions (book_id);
create index if not exists answers_question_idx on public.answers (question_id);
create index if not exists answers_attempt_idx on public.answers (attempt_id);
create index if not exists attempts_mode_started_idx on public.attempts (mode, started_at);
create index if not exists unlock_attempts_actor_time_idx
  on public.unlock_attempts (account_id, attempted_at);
create index if not exists action_rate_actor_idx
  on public.action_rate_limits (actor_id, action, created_at);
create index if not exists imports_created_by_idx on public.imports (created_by, created_at);
create index if not exists generation_jobs_created_by_idx
  on public.generation_jobs (created_by, created_at);
create index if not exists audit_log_actor_idx on public.audit_log (actor_id, created_at);
create index if not exists fun_facts_status_idx on public.fun_facts (status);

do $$
begin
  if to_regclass('public.profiles') is not null then
    execute 'create index if not exists profiles_user_idx on public.profiles (user_id)';
  end if;
  if to_regclass('public.user_stats') is not null then
    execute 'create index if not exists user_stats_user_idx on public.user_stats (user_id)';
  end if;
  if to_regclass('public.user_progress') is not null then
    execute 'create index if not exists user_progress_user_q_idx on public.user_progress (user_id, question_id)';
  end if;
end $$;
