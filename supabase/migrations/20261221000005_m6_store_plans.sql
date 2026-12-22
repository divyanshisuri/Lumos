-- M6: subscriptions, unlock redemptions, rate limiting. NOT VERIFIED.

alter table public.profiles add column if not exists plan text not null default 'free';
alter table public.profiles add column if not exists plan_status text;
alter table public.profiles add column if not exists stripe_customer_id text;
alter table public.profiles add column if not exists stripe_subscription_id text;
alter table public.profiles add column if not exists plan_updated_at timestamptz;

create table if not exists public.unlock_redemptions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  print_run text,
  redeemed_at timestamptz not null default now(),
  unique (account_id, book_id)
);

create table if not exists public.unlock_attempts (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users (id) on delete cascade,
  attempted_at timestamptz not null default now()
);

alter table public.unlock_redemptions enable row level security;
alter table public.unlock_attempts enable row level security;

drop policy if exists unlock_redemptions_own on public.unlock_redemptions;
create policy unlock_redemptions_own on public.unlock_redemptions
  for select using (account_id = auth.uid() or public.is_admin());

drop policy if exists unlock_attempts_none on public.unlock_attempts;
create policy unlock_attempts_none on public.unlock_attempts
  for select using (public.is_admin());

create or replace function public.redeem_unlock_code(p_book_id uuid, p_code_hash text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  attempts int;
  stored_hash text;
begin
  if auth.uid() is null then return 'not_logged_in'; end if;
  if public.is_demo() then return 'demo_read_only'; end if;
  insert into public.unlock_attempts (account_id) values (auth.uid());
  select count(*) into attempts from public.unlock_attempts
    where account_id = auth.uid() and attempted_at > now() - interval '1 hour';
  if attempts > 10 then return 'rate_limited'; end if;
  select unlock_code_hash into stored_hash from public.books where id = p_book_id;
  if stored_hash is null then return 'no_code_for_book'; end if;
  if stored_hash <> p_code_hash then return 'wrong_code'; end if;
  insert into public.unlock_redemptions (account_id, book_id)
  values (auth.uid(), p_book_id)
  on conflict (account_id, book_id) do nothing;
  if not found then return 'already_redeemed'; end if;
  return 'redeemed';
end;
$$;

revoke execute on function public.redeem_unlock_code(uuid, text) from public;
grant execute on function public.redeem_unlock_code(uuid, text) to authenticated;
