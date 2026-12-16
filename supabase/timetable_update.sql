-- =====================================================================
-- DeadlineBuddy: section timetables (classes from Google Calendar)
-- Run this in Supabase -> SQL Editor -> New query -> Run, after schema.sql and terms_update.sql.
-- Safe to run more than once. Deletes nothing of yours.
--
-- How it works: one student per section pastes their Google Calendar secret iCal link once.
-- The sync-timetables Edge Function reads that calendar, keeps ONLY class sessions for that
-- section (titles like "Session No: 20 - IS(D)-RPR-(CR B1)"), and saves them here.
-- Every student in the same programme and section then sees those classes. Nobody can read
-- the link itself, and nothing else from the volunteer's calendar is ever saved.
-- =====================================================================

-- ---------- 1. One calendar link per section ----------
-- section is '' for programmes with a single section (PGP-Finance, PGP-LSM)

create table if not exists public.timetable_sources (
  id                uuid primary key default gen_random_uuid(),
  programme         text not null check (programme in ('PGP', 'PGP-Finance', 'PGP-LSM')),
  section           text not null default '',
  ics_url           text not null,
  connected_by      uuid references public.profiles(id) on delete set null,
  connected_by_name text,
  last_synced_at    timestamptz,
  last_error        text,
  class_count       integer not null default 0,
  created_at        timestamptz not null default now(),
  unique (programme, section)
);

-- Locked: the app never reads this table directly (the link is a secret).
-- Students only see a summary through my_timetable() below.
alter table public.timetable_sources enable row level security;
revoke all on public.timetable_sources from anon, authenticated;
-- The sync function (server key) reads the links and students' sections
grant select on public.timetable_sources to service_role;
grant select on public.profiles to service_role;

-- ---------- 2. The class sessions themselves ----------

create table if not exists public.class_sessions (
  id          uuid primary key default gen_random_uuid(),
  source_id   uuid not null references public.timetable_sources(id) on delete cascade,
  programme   text not null,
  section     text not null default '',
  uid         text not null,          -- the calendar event's own id
  course_code text,                   -- IS, LEPM, CF ... matched to the student's subject codes
  session_no  integer,
  faculty     text,
  room        text,
  title       text not null,
  starts_at   timestamptz not null,
  ends_at     timestamptz,
  unique (source_id, uid)
);

create index if not exists class_sessions_section_start_idx
  on public.class_sessions (programme, section, starts_at);

alter table public.class_sessions enable row level security;

-- Students see the classes of their own programme and section only
drop policy if exists "classes of my section" on public.class_sessions;
create policy "classes of my section" on public.class_sessions
  for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.programme = class_sessions.programme
      and coalesce(p.section, '') = class_sessions.section
  ));

revoke all on public.class_sessions from anon, authenticated;
grant select on public.class_sessions to authenticated;
grant select on public.class_sessions to service_role;

-- ---------- 3. What a student sees about their section's timetable ----------

create or replace function public.my_timetable()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  prog text;
  sec  text;
  src  public.timetable_sources;
begin
  if auth.uid() is null then
    return null;
  end if;
  select programme, coalesce(section, '') into prog, sec from profiles where id = auth.uid();
  if prog is null then
    return jsonb_build_object('connected', false, 'programme', null, 'section', null);
  end if;
  select * into src from timetable_sources where programme = prog and section = sec;
  if not found then
    return jsonb_build_object('connected', false, 'programme', prog, 'section', sec);
  end if;
  return jsonb_build_object(
    'connected', true,
    'programme', prog,
    'section', sec,
    'connected_by_name', src.connected_by_name,
    'is_mine', src.connected_by = auth.uid(),
    'last_synced_at', src.last_synced_at,
    'last_error', src.last_error,
    'class_count', src.class_count
  );
end;
$$;

-- ---------- 4. Connect (or replace) the section's calendar link ----------
-- The first person in a section connects it. After that only they can change it,
-- unless the link has stopped working, in which case anyone in the section can fix it.

create or replace function public.connect_timetable(p_url text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prog text;
  sec  text;
  me   text;
  url  text := btrim(coalesce(p_url, ''));
  src  public.timetable_sources;
begin
  if auth.uid() is null then
    raise exception 'Please log in again.';
  end if;
  select programme, coalesce(section, ''), name into prog, sec, me from profiles where id = auth.uid();
  if prog is null then
    raise exception 'Pick your programme first.';
  end if;
  if prog = 'PGP' and sec = '' then
    raise exception 'Pick your section first.';
  end if;
  if url !~ '^https://calendar\.google\.com/calendar/ical/[^/?#\s]+/[^/?#\s]+/basic\.ics$' then
    raise exception 'That doesn''t look like a Google Calendar iCal link. It should start with https://calendar.google.com/calendar/ical/ and end with basic.ics.';
  end if;

  select * into src from timetable_sources where programme = prog and section = sec for update;
  if not found then
    insert into timetable_sources (programme, section, ics_url, connected_by, connected_by_name)
    values (prog, sec, url, auth.uid(), me);
  elsif src.connected_by = auth.uid() or src.connected_by is null or src.last_error is not null then
    update timetable_sources
    set ics_url = url, connected_by = auth.uid(), connected_by_name = me,
        last_error = null, last_synced_at = null
    where id = src.id;
  else
    raise exception '% already connected your section''s timetable.', coalesce(src.connected_by_name, 'A classmate');
  end if;

  return my_timetable();
end;
$$;

-- ---------- 5. Disconnect: only the person who connected it ----------

create or replace function public.disconnect_timetable()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prog text;
  sec  text;
begin
  select programme, coalesce(section, '') into prog, sec from profiles where id = auth.uid();
  delete from timetable_sources
  where programme = prog and section = sec and connected_by = auth.uid();
  if not found then
    raise exception 'Only the person who connected the timetable can remove it.';
  end if;
  return my_timetable();
end;
$$;

-- ---------- 6. Used only by the sync-timetables Edge Function ----------
-- Replaces a section's classes with the latest from the calendar (or records why it failed).

create or replace function public.save_timetable_sync(p_source uuid, p_sessions jsonb, p_error text default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  src   public.timetable_sources;
  saved integer := 0;
begin
  select * into src from timetable_sources where id = p_source for update;
  if not found then
    return 0;
  end if;

  if p_error is not null then
    update timetable_sources set last_error = p_error, last_synced_at = now() where id = p_source;
    return 0;
  end if;

  delete from class_sessions where source_id = p_source;

  insert into class_sessions
    (source_id, programme, section, uid, course_code, session_no, faculty, room, title, starts_at, ends_at)
  select p_source, src.programme, src.section, s.uid, s.course_code, s.session_no, s.faculty, s.room,
         s.title, s.starts_at, s.ends_at
  from jsonb_to_recordset(coalesce(p_sessions, '[]'::jsonb)) as s(
    uid text, course_code text, session_no integer, faculty text, room text,
    title text, starts_at timestamptz, ends_at timestamptz)
  where s.uid is not null and s.starts_at is not null and s.title is not null
  on conflict (source_id, uid) do nothing;
  get diagnostics saved = row_count;

  update timetable_sources
  set last_synced_at = now(), last_error = null, class_count = saved
  where id = p_source;

  return saved;
end;
$$;

-- Students can call the first three; only the server (service role) can call the sync one
revoke all on function public.my_timetable() from public, anon;
revoke all on function public.connect_timetable(text) from public, anon;
revoke all on function public.disconnect_timetable() from public, anon;
revoke all on function public.save_timetable_sync(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.my_timetable() to authenticated;
grant execute on function public.connect_timetable(text) to authenticated;
grant execute on function public.disconnect_timetable() to authenticated;
grant execute on function public.save_timetable_sync(uuid, jsonb, text) to service_role;

notify pgrst, 'reload schema';
