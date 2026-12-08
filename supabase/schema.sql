-- =====================================================================
-- DeadlineBuddy: database setup
-- Paste this whole file into Supabase -> SQL Editor -> New query -> Run.
-- Safe to run more than once.
-- Then also run supabase/terms_update.sql (adds Terms 1–6 and the subject list).
-- =====================================================================

-- ---------- 1. Tables ----------

create table if not exists public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  name        text not null,
  roll_no     text,
  email       text,
  batch       text,
  section     text,
  created_at  timestamptz not null default now()
);

create table if not exists public.courses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name        text not null,
  code        text,
  faculty     text,
  credits     numeric,
  color       text not null default '#6366f1',
  created_at  timestamptz not null default now()
);

create table if not exists public.tasks (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  course_id       uuid references public.courses(id) on delete set null,
  title           text not null,
  type            text not null check (type in ('assignment','quiz','exam','presentation','project')),
  due_at          timestamptz not null,
  is_group        boolean not null default false,
  group_name      text,
  group_members   text,
  priority        text not null default 'medium' check (priority in ('high','medium','low')),
  status          text not null default 'pending' check (status in ('pending','in_progress','completed')),
  weightage       numeric check (weightage is null or (weightage >= 0 and weightage <= 100)),
  submission_mode text,
  notes           text,
  completed_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Fast dashboard query: "my tasks, sorted by due date"
create index if not exists tasks_user_due_idx   on public.tasks (user_id, due_at);
create index if not exists courses_user_idx     on public.courses (user_id);

-- ---------- 2. Keep updated_at fresh ----------

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------- 3. Create a profile automatically when a student signs up ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, roll_no, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'roll_no', ''),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Anyone who signed up before this script ran also gets a profile
insert into public.profiles (id, name, email)
select u.id, split_part(u.email, '@', 1), u.email
from auth.users u
on conflict (id) do nothing;

-- ---------- 4. Row-level security: each student sees only their own data ----------

alter table public.profiles enable row level security;
alter table public.courses  enable row level security;
alter table public.tasks    enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "own courses" on public.courses;
create policy "own courses" on public.courses
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Logged-in users can reach these tables through the API (RLS above still applies)
grant select, insert, update, delete on public.profiles, public.courses, public.tasks to authenticated;
