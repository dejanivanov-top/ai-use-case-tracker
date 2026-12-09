-- Stretch goal: an AI-chosen category for every use case.
-- Run this whole file once in the Supabase SQL editor, after the earlier files.
--
-- How it works:
--   1. An employee saves a use case (new, or title/problem edited).
--   2. A trigger asks the Edge Function "categorize-use-case" to pick a category.
--      The request is sent in the background (pg_net), so saving stays fast.
--   3. The Edge Function asks Claude, then writes the category back.
--
-- Nobody can type a category from the app: the guard trigger refuses it.

-------------------------------------------------------------------------------
-- 1. The new column
-------------------------------------------------------------------------------

alter table public.use_cases
  add column category text
  check (category in ('Writing', 'Analysis', 'Customer support', 'Coding',
                      'Research', 'Automation', 'Other'));

create index use_cases_category_idx on public.use_cases (category);

-------------------------------------------------------------------------------
-- 2. Guard trigger: same rules as before, plus category
-------------------------------------------------------------------------------

create or replace function public.guard_use_cases()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    -- SQL editor, dashboard or the Edge Function (secret key): no restrictions.
    if tg_op = 'UPDATE' then new.updated_at := now(); end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Every new use case starts as an Idea without a manager comment.
    -- The category is filled in by the Edge Function, never by the user.
    new.status := 'Idea';
    new.manager_comment := null;
    new.category := null;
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

  -- Nobody, not even a manager, sets the category by hand.
  if new.category is distinct from old.category then
    raise exception 'The category is chosen automatically and cannot be changed';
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

  -- New text means the old category may be wrong: clear it, the
  -- Edge Function fills in a fresh one a moment later.
  if new.title is distinct from old.title or new.problem is distinct from old.problem then
    new.category := null;
  end if;

  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

-------------------------------------------------------------------------------
-- 3. Calling the Edge Function from the database
-------------------------------------------------------------------------------

-- pg_net lets Postgres send HTTP requests in the background.
create extension if not exists pg_net with schema extensions;

-- A random password that only the database and the Edge Function know.
-- It is created here, inside your database, so it never appears in GitHub.
-- You copy it into the Edge Function secrets once (see the setup steps).
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'categorize_webhook_secret') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'categorize_webhook_secret',
      'Shared secret between the database and the categorize-use-case Edge Function');
  end if;
end $$;

-- Sends one use case to the Edge Function.
-- security definer: it may read the Vault secret, which normal users cannot.
create or replace function public.request_use_case_category(
  use_case_id uuid, use_case_title text, use_case_problem text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url     := 'https://ftcmddrufkebdddabzeq.supabase.co/functions/v1/categorize-use-case',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', (select decrypted_secret from vault.decrypted_secrets
                           where name = 'categorize_webhook_secret')),
    body    := jsonb_build_object(
      'id', use_case_id, 'title', use_case_title, 'problem', use_case_problem),
    timeout_milliseconds := 30000
  );
end;
$$;

-- Only the database itself may call it. Without this, any logged-in user
-- could call it from the browser console and run up the AI bill.
revoke execute on function public.request_use_case_category(uuid, text, text)
  from public, anon, authenticated;

create or replace function public.categorize_after_save()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.request_use_case_category(new.id, new.title, new.problem);
  return null;
end;
$$;

-- Runs after a new use case, or after the title or problem changed.
-- Writing the category itself does not run it again (no endless loop).
create trigger categorize_on_insert
  after insert on public.use_cases
  for each row execute function public.categorize_after_save();

create trigger categorize_on_text_change
  after update of title, problem on public.use_cases
  for each row
  when (old.title is distinct from new.title or old.problem is distinct from new.problem)
  execute function public.categorize_after_save();
