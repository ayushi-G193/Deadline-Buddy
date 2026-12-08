-- =====================================================================
-- DeadlineBuddy: Terms 1–6, programmes, and the master subject list
-- Run this in Supabase -> SQL Editor -> New query -> Run, after schema.sql.
-- Safe to run more than once (also safe if you ran an older version of this file).
-- Deletes nothing.
-- =====================================================================

-- ---------- 1. Every course belongs to a term (existing courses go to Term 2) ----------

alter table public.courses
  add column if not exists term smallint not null default 2;

alter table public.courses drop constraint if exists courses_term_check;
alter table public.courses
  add constraint courses_term_check check (term between 1 and 6);

create index if not exists courses_user_term_idx on public.courses (user_id, term);

-- ---------- 2. Each student's programme and section ----------
-- PGP has sections A–H; PGP-Finance and PGP-LSM have one section each.

alter table public.profiles add column if not exists programme text;
alter table public.profiles add column if not exists section text;
alter table public.profiles add column if not exists seeded_terms smallint[] not null default '{}';

alter table public.profiles drop constraint if exists profiles_programme_check;
alter table public.profiles
  add constraint profiles_programme_check
  check (programme is null or programme in ('PGP', 'PGP-Finance', 'PGP-LSM'));

-- New signups: save the programme and section chosen on the signup form
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  prog text := nullif(new.raw_user_meta_data ->> 'programme', '');
begin
  if prog not in ('PGP', 'PGP-Finance', 'PGP-LSM') then
    prog := null;
  end if;
  insert into public.profiles (id, name, roll_no, email, programme, section)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'roll_no', ''),
    new.email,
    prog,
    nullif(new.raw_user_meta_data ->> 'section', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------- 3. Master list of subjects for each programme and term ----------
-- Every logged-in student can read it. Nobody can change it from the app;
-- edit it here in Supabase (Table Editor -> course_catalog).

create table if not exists public.course_catalog (
  id         uuid primary key default gen_random_uuid(),
  programme  text not null default 'PGP',
  term       smallint not null check (term between 1 and 6),
  name       text not null,
  code       text,
  color      text not null default '#6366f1',
  sort       int not null default 0
);

-- Older version of this file had no programme column: its rows were all PGP
alter table public.course_catalog add column if not exists programme text not null default 'PGP';

alter table public.course_catalog drop constraint if exists course_catalog_term_name_key;
alter table public.course_catalog drop constraint if exists course_catalog_programme_term_name_key;
alter table public.course_catalog
  add constraint course_catalog_programme_term_name_key unique (programme, term, name);

alter table public.course_catalog drop constraint if exists course_catalog_programme_check;
alter table public.course_catalog
  add constraint course_catalog_programme_check check (programme in ('PGP', 'PGP-Finance', 'PGP-LSM'));

alter table public.course_catalog enable row level security;

drop policy if exists "anyone logged in can read the catalog" on public.course_catalog;
create policy "anyone logged in can read the catalog" on public.course_catalog
  for select to authenticated
  using (true);

grant select on public.course_catalog to authenticated;

insert into public.course_catalog (programme, term, name, code, color, sort) values
  -- PGP (sections A–H), Term 2
  ('PGP', 2, 'Optimisation with Spreadsheets',              'OWS',  '#6366f1', 1),
  ('PGP', 2, 'Economic Environment',                        'EE',   '#0ea5e9', 2),
  ('PGP', 2, 'Cost and Management Accounting',              'CMA',  '#10b981', 3),
  ('PGP', 2, 'Human Resource Management',                   'HRM',  '#f59e0b', 4),
  ('PGP', 2, 'Information Systems',                         'IS',   '#ef4444', 5),
  ('PGP', 2, 'Corporate Finance',                           'CF',   '#ec4899', 6),
  ('PGP', 2, 'Legal and Ethical Perspectives for Managers', 'LEPM', '#8b5cf6', 7),
  -- PGP-Finance, Term 2
  ('PGP-Finance', 2, 'Security Analysis and Portfolio Management', 'SAPM', '#6366f1', 1),
  ('PGP-Finance', 2, 'Financial Econometrics',                     'FE',   '#0ea5e9', 2),
  ('PGP-Finance', 2, 'Macroeconomics',                             'MACRO','#10b981', 3),
  ('PGP-Finance', 2, 'Corporate Finance',                          'CF',   '#f59e0b', 4),
  ('PGP-Finance', 2, 'Cost and Management Accounting',             'CMA',  '#ef4444', 5),
  ('PGP-Finance', 2, 'Management Theory and Practice',             'MTP',  '#ec4899', 6),
  -- PGP-LSM, Term 2
  ('PGP-LSM', 2, 'Social Psychology',                 'SP',    '#6366f1', 1),
  ('PGP-LSM', 2, 'Design Thinking and Innovation',    'DTI',   '#0ea5e9', 2),
  ('PGP-LSM', 2, 'Macroeconomics',                    'MACRO', '#10b981', 3),
  ('PGP-LSM', 2, 'Sociology for Management',          'SFM',   '#f59e0b', 4),
  ('PGP-LSM', 2, 'Statistical Thinking and Analysis', 'STA',   '#ef4444', 5),
  ('PGP-LSM', 2, 'Financial Management',              'FM',    '#ec4899', 6),
  ('PGP-LSM', 2, 'Readings in Literature',            'RIL',   '#8b5cf6', 7)
on conflict (programme, term, name) do nothing;

-- To add another term's subjects later, copy a line above and change the term, e.g.
-- insert into public.course_catalog (programme, term, name, code, color, sort) values
--   ('PGP', 3, 'Subject name', 'CODE', '#6366f1', 1)
-- on conflict (programme, term, name) do nothing;

-- ---------- 4. Task types: allow 'project' ----------

alter table public.tasks drop constraint if exists tasks_type_check;
alter table public.tasks
  add constraint tasks_type_check check (type in ('assignment','quiz','exam','presentation','project'));

-- ---------- 5. Each subject belongs to a programme ----------
-- The app only offers subjects from the student's current programme, so someone who moves
-- from PGP-Finance to PGP stops seeing Finance subjects. Nothing is deleted.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'courses' and column_name = 'programme'
  ) then
    alter table public.courses add column programme text;

    -- Sort out existing subjects, once. A subject that is only on another programme's list
    -- goes to that programme; everything else goes to the student's current programme.
    update public.courses c
    set programme = coalesce(
      (select k.programme from public.course_catalog k
       where k.term = c.term and lower(k.name) = lower(c.name) and k.code is not distinct from c.code
       order by (k.programme = p.programme) desc nulls last, k.programme
       limit 1),
      p.programme)
    from public.profiles p
    where p.id = c.user_id;
  end if;
end;
$$;

-- New subjects get the student's current programme
create or replace function public.set_course_programme()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.programme is null then
    select programme into new.programme from profiles where id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists courses_set_programme on public.courses;
create trigger courses_set_programme
  before insert on public.courses
  for each row execute function public.set_course_programme();

-- ---------- 6. Give each student their programme's subjects automatically ----------
-- The app calls this when a student opens a term. It adds that term's subjects for the
-- student's programme once; if the student later deletes one, it is not added back.

create or replace function public.seed_term_subjects(p_term smallint)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  added integer := 0;
  moved integer := 0;
  prog  text;
begin
  if auth.uid() is null then
    return 0;
  end if;

  -- One request at a time per student, so two open tabs can't add subjects twice
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));

  select programme into prog from profiles where id = auth.uid();
  if prog is null then
    return 0; -- the app asks the student to pick a programme first
  end if;

  if exists (select 1 from profiles where id = auth.uid() and p_term = any (seeded_terms)) then
    return 0;
  end if;

  -- Nothing in the master list for this programme and term yet: try again next time
  if not exists (select 1 from course_catalog where programme = prog and term = p_term) then
    return 0;
  end if;

  -- Subjects both programmes share (e.g. Corporate Finance) move across with their tasks,
  -- as do any added before the student had picked a programme
  update courses x
  set programme = prog
  where x.user_id = auth.uid()
    and x.term = p_term
    and x.programme is distinct from prog
    and (x.programme is null or exists (
      select 1 from course_catalog c
      where c.programme = prog and c.term = p_term and lower(c.name) = lower(x.name)
    ));
  get diagnostics moved = row_count;

  insert into courses (user_id, programme, term, name, code, color)
  select auth.uid(), prog, c.term, c.name, c.code, c.color
  from course_catalog c
  where c.programme = prog
    and c.term = p_term
    and not exists (
      select 1 from courses x
      where x.user_id = auth.uid() and x.term = p_term and lower(x.name) = lower(c.name)
    )
  order by c.sort;
  get diagnostics added = row_count;

  update profiles
  set seeded_terms = array_append(seeded_terms, p_term)
  where id = auth.uid();

  return added + moved;
end;
$$;

grant execute on function public.seed_term_subjects(smallint) to authenticated;

-- Make the API notice the new columns, table and function straight away
notify pgrst, 'reload schema';
