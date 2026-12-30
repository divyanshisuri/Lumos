-- Fix (run before 05): profiles and announcements are used by the app
-- (onboarding upserts profiles; admin/index read announcements) but no
-- migration creates them, so 05 (alter table profiles) and 07 (grant on
-- announcements) fail on a fresh project. Create them now, with the same
-- RLS policies migration 02 would have added if they had existed then.
-- Columns taken from the app's own usage in pages/onboarding.html,
-- pages/dashboard.html, pages/login.html, pages/admin.html, index.html.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text,
  display_name text,
  first_name text,
  last_name text,
  year_level text,
  school text,
  subjects_enrolled text[] not null default '{}',
  onboarding_complete boolean not null default false,
  parent_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  type text not null default 'info',
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.announcements enable row level security;

drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles
  for all
  using (user_id = auth.uid() or public.is_admin())
  with check ((user_id = auth.uid() and not public.is_demo()) or public.is_admin());

drop policy if exists announcements_read on public.announcements;
create policy announcements_read on public.announcements
  for select using (true);

drop policy if exists announcements_admin_write on public.announcements;
create policy announcements_admin_write on public.announcements
  for all using (public.is_admin()) with check (public.is_admin());
