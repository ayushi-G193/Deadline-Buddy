-- =====================================================================
-- DeadlineBuddy: Terms 1–6 and the master subject list
-- Run this ONCE in Supabase -> SQL Editor -> New query -> Run,
-- after schema.sql. Safe to run more than once. Deletes nothing.
-- =====================================================================

-- ---------- 1. Every course belongs to a term (existing courses go to Term 2) ----------

alter table public.courses
  add column if not exists term smallint not null default 2;

alter table public.courses drop constraint if exists courses_term_check;
alter table public.courses
  add constraint courses_term_check check (term between 1 and 6);

create index if not exists courses_user_term_idx on public.courses (user_id, term);

-- ---------- 2. Master list of subjects for each term ----------
-- Every logged-in student can read it. Nobody can change it from the app;
-- edit it here in Supabase (Table Editor -> course_catalog).

create table if not exists public.course_catalog (
  id     uuid primary key default gen_random_uuid(),
  term   smallint not null check (term between 1 and 6),
  name   text not null,
  code   text,
  color  text not null default '#6366f1',
  sort   int not null default 0,
  unique (term, name)
);

alter table public.course_catalog enable row level security;

drop policy if exists "anyone logged in can read the catalog" on public.course_catalog;
create policy "anyone logged in can read the catalog" on public.course_catalog
  for select to authenticated
  using (true);

grant select on public.course_catalog to authenticated;

-- Term 2 subjects
insert into public.course_catalog (term, name, code, color, sort) values
  (2, 'Optimisation with Spreadsheets',            'OWS',  '#6366f1', 1),
  (2, 'Economic Environment',                      'EE',   '#0ea5e9', 2),
  (2, 'Cost and Management Accounting',            'CMA',  '#10b981', 3),
  (2, 'Human Resource Management',                 'HRM',  '#f59e0b', 4),
  (2, 'Information Systems',                       'IS',   '#ef4444', 5),
  (2, 'Corporate Finance',                         'CF',   '#ec4899', 6),
  (2, 'Legal and Ethical Perspectives for Managers','LEPM','#8b5cf6', 7)
on conflict (term, name) do nothing;

-- To add another term's subjects later, copy the block above and change the term number, e.g.
-- insert into public.course_catalog (term, name, code, color, sort) values
--   (3, 'Subject name', 'CODE', '#6366f1', 1)
-- on conflict (term, name) do nothing;

-- ---------- 3. Give each student their term's subjects automatically ----------
-- The app calls this when a student opens a term. It adds the term's subjects once;
-- if the student later deletes one, it is not added back.

alter table public.profiles
  add column if not exists seeded_terms smallint[] not null default '{}';

create or replace function public.seed_term_subjects(p_term smallint)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  added integer := 0;
begin
  if auth.uid() is null then
    return 0;
  end if;

  -- One request at a time per student, so two open tabs can't add subjects twice
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));

  if exists (select 1 from profiles where id = auth.uid() and p_term = any (seeded_terms)) then
    return 0;
  end if;

  -- Nothing in the master list for this term yet: try again next time
  if not exists (select 1 from course_catalog where term = p_term) then
    return 0;
  end if;

  insert into courses (user_id, term, name, code, color)
  select auth.uid(), c.term, c.name, c.code, c.color
  from course_catalog c
  where c.term = p_term
    and not exists (
      select 1 from courses x
      where x.user_id = auth.uid() and x.term = p_term and lower(x.name) = lower(c.name)
    )
  order by c.sort;
  get diagnostics added = row_count;

  update profiles
  set seeded_terms = array_append(seeded_terms, p_term)
  where id = auth.uid();

  return added;
end;
$$;

grant execute on function public.seed_term_subjects(smallint) to authenticated;

-- Make the API notice the new column, table and function straight away
notify pgrst, 'reload schema';
