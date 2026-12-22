-- M8: delete_user RPC, audit triggers, action rate limiting. NOT VERIFIED.

create or replace function public.delete_user()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not logged in'; end if;
  delete from public.answers where student_user_id = auth.uid();
  delete from public.attempts where student_user_id = auth.uid();
  delete from public.students where parent_id = auth.uid();
  delete from public.unlock_redemptions where account_id = auth.uid();
  delete from public.unlock_attempts where account_id = auth.uid();
  if to_regclass('public.user_progress') is not null then
    execute 'delete from public.user_progress where user_id = $1' using auth.uid();
  end if;
  if to_regclass('public.user_stats') is not null then
    execute 'delete from public.user_stats where user_id = $1' using auth.uid();
  end if;
  if to_regclass('public.profiles') is not null then
    execute 'delete from public.profiles where user_id = $1' using auth.uid();
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_user() from public, anon;
grant execute on function public.delete_user() to authenticated;

create table if not exists public.action_rate_limits (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null,
  action text not null,
  created_at timestamptz not null default now()
);

alter table public.action_rate_limits enable row level security;

drop policy if exists action_rate_limits_admin on public.action_rate_limits;
create policy action_rate_limits_admin on public.action_rate_limits
  for select using (public.is_admin());

create or replace function public.allow_action(p_action text, p_limit int, p_minutes int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  recent int;
begin
  if auth.uid() is null then return false; end if;
  select count(*) into recent from public.action_rate_limits
    where actor_id = auth.uid() and action = p_action
      and created_at > now() - make_interval(mins => p_minutes);
  if recent >= p_limit then return false; end if;
  insert into public.action_rate_limits (actor_id, action) values (auth.uid(), p_action);
  return true;
end;
$$;

revoke execute on function public.allow_action(text, int, int) from public, anon;
grant execute on function public.allow_action(text, int, int) to authenticated;

create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.audit_log (actor_id, action, target, detail)
  values (auth.uid(), tg_op, tg_table_name, jsonb_build_object('id', coalesce(new.id, old.id)));
  return coalesce(new, old);
end;
$$;

drop trigger if exists questions_audit on public.questions;
create trigger questions_audit
  after insert or update or delete on public.questions
  for each row execute function public.write_audit_log();

drop trigger if exists books_audit on public.books;
create trigger books_audit
  after insert or update or delete on public.books
  for each row execute function public.write_audit_log();
