-- Stretch goal: one screenshot per use case.
-- Run this whole file once in the Supabase SQL editor, after the earlier files.
--
-- How it works:
--   * Images live in a PRIVATE storage bucket "use-case-images". No file has a
--     public web address; every view goes through the policies below.
--   * Each file is saved as  <author's user id>/<use case id>/<random name>.png
--     so the folder names say who owns it and which use case it belongs to.
--   * The column use_cases.image_path remembers which file belongs to the
--     use case (empty = no screenshot). One column = one image per use case.
--   * The app shows an image through a signed URL: a temporary link that
--     Supabase only hands out if these policies allow it, valid for 1 hour.

-------------------------------------------------------------------------------
-- 1. The new column
-------------------------------------------------------------------------------

alter table public.use_cases
  add column image_path text;

-------------------------------------------------------------------------------
-- 2. The private bucket, with its limits
--    Supabase itself refuses other file types and files over 5 MB,
--    even if someone skips the form.
-------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('use-case-images', 'use-case-images', false, 5242880,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public             = false,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-------------------------------------------------------------------------------
-- 3. Storage policies: who may do what with the files
--    storage.foldername('A/B/file.png') gives {A, B}:
--    [1] is the author's user id, [2] is the use case id.
-------------------------------------------------------------------------------

-- View (and create signed URLs): the author, or any manager.
create policy "Authors and managers view use case images"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'use-case-images'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
         or (select public.is_manager()))
  );

-- Upload: only into your own folder, and only for a use case that is yours.
create policy "Authors upload images for their own use cases"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'use-case-images'
    and array_length(storage.foldername(name), 1) = 2
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.use_cases uc
      where uc.id::text = (storage.foldername(name))[2]
        and uc.user_id = (select auth.uid())
    )
  );

-- Delete: only your own files. Managers cannot delete screenshots.
create policy "Authors delete their own use case images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'use-case-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- No update policy: files are never overwritten or moved. Replacing a
-- screenshot means uploading a new file and deleting the old one.

-------------------------------------------------------------------------------
-- 4. Guard trigger: same rules as before, plus image_path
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
    -- The screenshot is added after the use case exists (its folder needs the id).
    new.status := 'Idea';
    new.manager_comment := null;
    new.category := null;
    new.image_path := null;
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
  -- status and manager_comment, not the employee's own text, numbers or image.
  if old.user_id <> uid
     and (new.title is distinct from old.title
          or new.problem is distinct from old.problem
          or new.ai_tool is distinct from old.ai_tool
          or new.department_id is distinct from old.department_id
          or new.hours_saved_per_week is distinct from old.hours_saved_per_week
          or new.image_path is distinct from old.image_path
          or new.created_at is distinct from old.created_at) then
    raise exception 'Managers can only change status and manager comment on other people''s use cases';
  end if;

  -- A screenshot must be a file the author uploaded for THIS use case:
  -- <author id>/<use case id>/<file name>, and it must really exist.
  if new.image_path is not null and new.image_path is distinct from old.image_path then
    if new.image_path !~ ('^' || old.user_id::text || '/' || old.id::text || '/[^/]+$')
       or not exists (select 1 from storage.objects o
                      where o.bucket_id = 'use-case-images' and o.name = new.image_path) then
      raise exception 'The image must be a file uploaded for this use case';
    end if;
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
