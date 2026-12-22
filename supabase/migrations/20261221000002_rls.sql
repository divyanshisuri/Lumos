-- M1 row level security. NOT VERIFIED against a live project.
-- Principle: app_metadata.role is the only role source. It is set server-side
-- (service role or dashboard), never from the browser. Client checks are UX only;
-- these policies are the enforcement.
-- Demo role: reads published content, writes nothing.

alter table public.students enable row level security;
alter table public.books enable row level security;
alter table public.exams enable row level security;
alter table public.sections enable row level security;
alter table public.skills enable row level security;
alter table public.passages enable row level security;
alter table public.questions enable row level security;
alter table public.fun_facts enable row level security;
alter table public.attempts enable row level security;
alter table public.answers enable row level security;
alter table public.imports enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists students_parent_own on public.students;
create policy students_parent_own on public.students
  for all
  using (parent_id = auth.uid() or public.is_admin())
  with check ((parent_id = auth.uid() and public.app_role() = 'parent') or public.is_admin());

drop policy if exists books_read on public.books;
create policy books_read on public.books
  for select using (true);
drop policy if exists books_admin_write on public.books;
create policy books_admin_write on public.books
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists exams_read on public.exams;
create policy exams_read on public.exams
  for select using (true);
drop policy if exists exams_admin_write on public.exams;
create policy exams_admin_write on public.exams
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists sections_read on public.sections;
create policy sections_read on public.sections
  for select using (true);
drop policy if exists sections_admin_write on public.sections;
create policy sections_admin_write on public.sections
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists skills_read on public.skills;
create policy skills_read on public.skills
  for select using (true);
drop policy if exists skills_admin_write on public.skills;
create policy skills_admin_write on public.skills
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists passages_read_published on public.passages;
create policy passages_read_published on public.passages
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.questions q
      where q.passage_id = passages.id and q.status = 'published'
    )
  );
drop policy if exists passages_admin_write on public.passages;
create policy passages_admin_write on public.passages
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists questions_read on public.questions;
create policy questions_read on public.questions
  for select
  using (status = 'published' or public.is_admin());
drop policy if exists questions_admin_write on public.questions;
create policy questions_admin_write on public.questions
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists fun_facts_read on public.fun_facts;
create policy fun_facts_read on public.fun_facts
  for select
  using (status = 'published' or public.is_admin());
drop policy if exists fun_facts_admin_write on public.fun_facts;
create policy fun_facts_admin_write on public.fun_facts
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists attempts_own on public.attempts;
create policy attempts_own on public.attempts
  for all
  using (
    public.is_admin()
    or student_user_id = auth.uid()
    or exists (
      select 1 from public.students s
      where s.id = attempts.student_id and s.parent_id = auth.uid()
    )
  )
  with check (
    not public.is_demo()
    and (
      student_user_id = auth.uid()
      or exists (
        select 1 from public.students s
        where s.id = attempts.student_id and s.parent_id = auth.uid()
      )
      or public.is_admin()
    )
  );

drop policy if exists answers_own on public.answers;
create policy answers_own on public.answers
  for all
  using (
    public.is_admin()
    or student_user_id = auth.uid()
    or exists (
      select 1 from public.attempts a
      join public.students s on s.id = a.student_id
      where a.id = answers.attempt_id and s.parent_id = auth.uid()
    )
  )
  with check (
    not public.is_demo()
    and (
      student_user_id = auth.uid()
      or exists (
        select 1 from public.attempts a
        join public.students s on s.id = a.student_id
        where a.id = answers.attempt_id and s.parent_id = auth.uid()
      )
      or public.is_admin()
    )
  );

drop policy if exists imports_admin on public.imports;
create policy imports_admin on public.imports
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists generation_jobs_admin on public.generation_jobs;
create policy generation_jobs_admin on public.generation_jobs
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log
  for select using (public.is_admin());
drop policy if exists audit_log_insert on public.audit_log;
create policy audit_log_insert on public.audit_log
  for insert with check (auth.uid() is not null and not public.is_demo());

-- Legacy tables referenced by existing pages. Guarded so this file still runs
-- on a fresh project where they do not exist yet.
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'user_stats', 'user_progress', 'announcements',
    'classes', 'class_memberships', 'teachers', 'teacher_announcements',
    'parent_child', 'parent_student_links'
  ] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
    end if;
  end loop;
end $$;

do $$
begin
  if to_regclass('public.profiles') is not null then
    execute 'drop policy if exists profiles_own on public.profiles';
    execute $p$
      create policy profiles_own on public.profiles
        for all
        using (user_id = auth.uid() or public.is_admin())
        with check ((user_id = auth.uid() and not public.is_demo()) or public.is_admin())
    $p$;
  end if;
  if to_regclass('public.user_stats') is not null then
    execute 'drop policy if exists user_stats_own on public.user_stats';
    execute $p$
      create policy user_stats_own on public.user_stats
        for all
        using (user_id = auth.uid() or public.is_admin())
        with check ((user_id = auth.uid() and not public.is_demo()) or public.is_admin())
    $p$;
  end if;
  if to_regclass('public.user_progress') is not null then
    execute 'drop policy if exists user_progress_own on public.user_progress';
    execute $p$
      create policy user_progress_own on public.user_progress
        for all
        using (user_id = auth.uid() or public.is_admin())
        with check ((user_id = auth.uid() and not public.is_demo()) or public.is_admin())
    $p$;
  end if;
  if to_regclass('public.announcements') is not null then
    execute 'drop policy if exists announcements_read on public.announcements';
    execute $p$
      create policy announcements_read on public.announcements
        for select using (true)
    $p$;
    execute 'drop policy if exists announcements_admin_write on public.announcements';
    execute $p$
      create policy announcements_admin_write on public.announcements
        for all using (public.is_admin()) with check (public.is_admin())
    $p$;
  end if;
end $$;

-- Demo daily reset: deletes only the calling demo pattern by role lookup at the
-- Auth layer. Schedule with pg_cron at deploy time, for example:
--   select cron.schedule('demo-daily-reset', '0 3 * * *', $$select public.reset_demo_data()$$);
create or replace function public.reset_demo_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  demo_ids uuid[];
begin
  select coalesce(array_agg(id), '{}') into demo_ids
  from auth.users
  where raw_app_meta_data ->> 'role' = 'demo';

  delete from public.answers where student_user_id = any (demo_ids);
  delete from public.attempts where student_user_id = any (demo_ids);
  delete from public.user_progress where user_id = any (demo_ids);
  delete from public.user_stats where user_id = any (demo_ids);
end;
$$;

revoke execute on function public.reset_demo_data() from public, anon, authenticated;
