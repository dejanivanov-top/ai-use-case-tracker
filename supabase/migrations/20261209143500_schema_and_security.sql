-- AI Use-Case Tracker: tables, triggers and security rules.
-- Run this whole file once in the Supabase SQL editor.

-------------------------------------------------------------------------------
-- 1. Tables
-------------------------------------------------------------------------------

create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text,
  department_id uuid references public.departments (id),
  role          text not null default 'employee'
                check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null
                       check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
  status               text not null default 'Idea'
                       check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- Indexes so lists, filters and security checks stay fast.
create index profiles_department_id_idx   on public.profiles (department_id);
create index use_cases_user_id_idx        on public.use_cases (user_id);
create index use_cases_department_id_idx  on public.use_cases (department_id);
create index use_cases_status_idx         on public.use_cases (status);
create index use_cases_created_at_idx     on public.use_cases (created_at desc);

-------------------------------------------------------------------------------
-- 2. Helper: is the logged-in user a manager?
-------------------------------------------------------------------------------

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'manager'
  );
$$;

-------------------------------------------------------------------------------
-- 3. New sign-up -> profile (always role employee)
-------------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, department_id, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), new.email),
    -- Only accept a department that really exists; anything else becomes empty.
    (select d.id from public.departments d
      where d.id::text = new.raw_user_meta_data ->> 'department_id'),
    'employee'  -- never taken from the sign-up data
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-------------------------------------------------------------------------------
-- 4. Guard triggers
--    RLS decides WHICH ROWS a user may touch. These triggers decide WHICH
--    COLUMNS. They only apply to app users (auth.uid() is set). The SQL editor
--    and the Table Editor run without a logged-in user, so a manager role can
--    still be set by hand there.
-------------------------------------------------------------------------------

-- profiles: nobody can change a role (or an id) from the app.
create or replace function public.guard_profiles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null then
    if new.role is distinct from old.role then
      raise exception 'You cannot change a role';
    end if;
    if new.id is distinct from old.id then
      raise exception 'You cannot change a profile id';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_profiles
  before update on public.profiles
  for each row execute function public.guard_profiles();

-- use_cases: only managers set status and manager_comment.
create or replace function public.guard_use_cases()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    -- SQL editor / dashboard: no restrictions.
    if tg_op = 'UPDATE' then new.updated_at := now(); end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Every new use case starts as an Idea without a manager comment.
    new.status := 'Idea';
    new.manager_comment := null;
    new.created_at := now();
    new.updated_at := now();
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'You cannot change the author of a use case';
  end if;

  if not public.is_manager()
     and (new.status is distinct from old.status
          or new.manager_comment is distinct from old.manager_comment) then
    raise exception 'Only a manager can change status or manager comment';
  end if;

  -- A manager reviewing someone else's use case may only change
  -- status and manager_comment, not the employee's own text or numbers.
  if old.user_id <> uid
     and (new.title is distinct from old.title
          or new.problem is distinct from old.problem
          or new.ai_tool is distinct from old.ai_tool
          or new.department_id is distinct from old.department_id
          or new.hours_saved_per_week is distinct from old.hours_saved_per_week
          or new.created_at is distinct from old.created_at) then
    raise exception 'Managers can only change status and manager comment on other people''s use cases';
  end if;

  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger guard_use_cases
  before insert or update on public.use_cases
  for each row execute function public.guard_use_cases();

-------------------------------------------------------------------------------
-- 5. Row Level Security
-------------------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- Table permissions (RLS then narrows these down row by row).
revoke all on public.departments, public.profiles, public.use_cases from anon, authenticated;
grant select on public.departments to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.use_cases to authenticated;

-- departments: everyone can read the list. The sign-up form needs it before
-- the user is logged in, so anon can read it too. Nobody can change it from the app.
create policy "Anyone can read departments"
  on public.departments for select
  to anon, authenticated
  using (true);

-- profiles
create policy "Users read their own profile, managers read all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- No insert policy: profiles are created only by the sign-up trigger.
-- No delete policy: profiles are removed when the auth user is deleted.

-- use_cases
create policy "Employees read their own use cases, managers read all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "Users create use cases as themselves"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users edit their own use cases, managers edit all"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "Users delete their own use cases"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));
