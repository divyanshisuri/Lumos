-- RLS gate tests for M1. NOT VERIFIED (no reachable Supabase project yet).
-- Prerequisite: run scripts/seed-test-users.mjs against a TEST project, paste the
-- printed user ids below, apply migrations, then run:
--   psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
-- Every check raises an exception on failure and prints PASS on success.
-- The whole file runs in one transaction and rolls back.

begin;

-- Catalog gate: fails if any public table used by the app has RLS off.
do $$
declare
  missing text;
begin
  select string_agg(tablename, ', ') into missing
  from pg_tables
  where schemaname = 'public' and not rowsecurity;
  if missing is not null then
    raise exception 'FAIL: public tables without RLS: %', missing;
  end if;
  raise notice 'PASS: every public table has RLS on';
end $$;

-- Paste ids printed by scripts/seed-test-users.mjs.
-- admin_user, parent_a, parent_b, student_a, student_b, demo_user
-- They are read from psql variables so the same file works on any test project:
--   psql ... -v admin_id=... -v parent_a=... -v parent_b=... \
--            -v student_a=... -v student_b=... -v demo_id=...

insert into public.students (id, parent_id, nickname, year_level)
values
  ('11111111-1111-4111-8111-111111111111', :'parent_a', 'Child A', 'Year 5'),
  ('22222222-2222-4222-8222-222222222222', :'parent_b', 'Child B', 'Year 5')
on conflict (id) do nothing;

insert into public.fun_facts (id, body, source_link, status)
values
  ('66666666-6666-4666-8666-666666666666', 'Published fact fixture', 'https://example.org/fact', 'published'),
  ('77777777-7777-4777-8777-777777777777', 'Draft fact fixture', 'https://example.org/fact', 'draft')
on conflict (id) do nothing;

insert into public.questions (id, subject, year_level, question_text, status, source)
values
  ('33333333-3333-4333-8333-333333333333', 'Reading', 'Year 5', 'Published fixture', 'published', 'book'),
  ('44444444-4444-4444-8444-444444444444', 'Reading', 'Year 5', 'Draft fixture', 'draft', 'book')
on conflict (id) do nothing;

insert into public.attempts (id, student_user_id, mode)
values ('55555555-5555-4555-8555-555555555555', :'student_a', 'practice')
on conflict (id) do nothing;

insert into public.answers (attempt_id, question_id, student_user_id, answer_given, is_correct)
values ('55555555-5555-4555-8555-555555555555', '33333333-3333-4333-8333-333333333333', :'student_a', 'A', true)
on conflict do nothing;

create or replace function pg_temp.as_student(uid uuid, role text)
returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'app_metadata', json_build_object('role', role))::text, true);
  execute 'set local role authenticated';
end $$;

create or replace function pg_temp.expect(count_ok boolean, label text)
returns void language plpgsql as $$
begin
  if not count_ok then
    raise exception 'FAIL: %', label;
  end if;
  raise notice 'PASS: %', label;
end $$;

-- Student B cannot read Student A's answers.
select pg_temp.as_student(:'student_b', 'student');
select pg_temp.expect(
  (select count(*) from public.answers where student_user_id = :'student_a') = 0,
  'student cannot read another student answers');

-- Student A reads own answers, and only published questions.
select pg_temp.as_student(:'student_a', 'student');
select pg_temp.expect(
  (select count(*) from public.answers where student_user_id = :'student_a') >= 1,
  'student reads own answers');
select pg_temp.expect(
  (select count(*) from public.questions where id = '33333333-3333-4333-8333-333333333333') = 1
  and (select count(*) from public.questions where id = '44444444-4444-4444-8444-444444444444') = 0,
  'student sees published questions only');

-- Non-admin cannot write content.
do $$
begin
  begin
    insert into public.questions (subject, year_level, question_text, status, source)
    values ('Reading', 'Year 5', 'Sneaky insert', 'published', 'book');
    raise exception 'FAIL: non-admin inserted a question';
  exception when insufficient_privilege or others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'PASS: non-admin cannot write questions';
  end;
end $$;

-- Parent B cannot read Parent A's children; Parent A can.
select pg_temp.as_student(:'parent_b', 'parent');
select pg_temp.expect(
  (select count(*) from public.students where id = '11111111-1111-4111-8111-111111111111') = 0,
  'parent cannot read another family');
select pg_temp.as_student(:'parent_a', 'parent');
select pg_temp.expect(
  (select count(*) from public.students where id = '11111111-1111-4111-8111-111111111111') = 1,
  'parent reads own children');

-- Admin reads everything and can write content.
select pg_temp.as_student(:'admin_id', 'admin');
select pg_temp.expect(
  (select count(*) from public.questions where id = '44444444-4444-4444-8444-444444444444') = 1
  and (select count(*) from public.answers where student_user_id = :'student_a') >= 1,
  'admin reads drafts and student answers');
do $$
begin
  insert into public.questions (subject, year_level, question_text, status, source)
  values ('Reading', 'Year 5', 'Admin fixture', 'draft', 'book');
  raise notice 'PASS: admin can write questions';
end $$;

-- Demo reads published content but writes nothing.
select pg_temp.as_student(:'demo_id', 'demo');
select pg_temp.expect(
  (select count(*) from public.questions where status = 'published') >= 1,
  'demo reads published questions');
do $$
begin
  begin
    insert into public.attempts (student_user_id, mode)
    values (current_setting('request.jwt.claims', true)::json ->> 'sub', 'practice');
    raise exception 'FAIL: demo inserted an attempt';
  exception when insufficient_privilege or others then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'PASS: demo cannot write attempts';
  end;
end $$;

-- Logged out: anon reads published questions, books and published facts only.
set local role anon;
perform set_config('request.jwt.claims', '{}', true);
select pg_temp.expect(
  (select count(*) from public.questions where id = '33333333-3333-4333-8333-333333333333') = 1
  and (select count(*) from public.questions where id = '44444444-4444-4444-8444-444444444444') = 0,
  'anon sees published questions only');
select pg_temp.expect(
  (select count(*) from public.fun_facts where id = '66666666-6666-4666-8666-666666666666') = 1
  and (select count(*) from public.fun_facts where id = '77777777-7777-4777-8777-777777777777') = 0,
  'anon sees published fun facts only');
do $$
begin
  begin
    perform count(*) from public.answers;
    raise exception 'FAIL: anon read answers';
  exception when insufficient_privilege then
    raise notice 'PASS: anon cannot read answers';
  end;
  begin
    perform count(*) from public.students;
    raise exception 'FAIL: anon read students';
  exception when insufficient_privilege then
    raise notice 'PASS: anon cannot read students';
  end;
  begin
    perform count(*) from public.books;
    raise exception 'FAIL: anon read the books table directly';
  exception when insufficient_privilege then
    raise notice 'PASS: anon cannot read the books table directly';
  end;
end $$;
select pg_temp.expect(
  (select count(*) from public.books_public) >= 0,
  'anon can read the safe books view');
do $$
begin
  begin
    perform count(*) from public.exams;
    raise exception 'FAIL: anon read exams';
  exception when insufficient_privilege then
    raise notice 'PASS: anon cannot read exams';
  end;
end $$;

reset role;
rollback;
