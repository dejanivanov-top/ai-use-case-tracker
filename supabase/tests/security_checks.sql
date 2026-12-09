-- Security checks. Run in the Supabase SQL editor after all migration files.
-- It pretends to be logged-in users, tries the forbidden actions, and shows a
-- PASS/FAIL table. Every change it tries is undone, so your data stays the same.
--
-- Uses the sample employees:
--   Ana   (a...001, Sales)   acts as the employee
--   Marko (a...002, Sales)   is "another employee"
--   Tom   (a...006, IT)      is made a manager during the test, then set back
--
-- Checks 17-26 (screenshots) need the use_case_images migration. They add two
-- pretend screenshot records (no real file) and remove them again at the end.

drop table if exists pg_temp.results;
create temp table results (n int, test text, result text);
grant all on results to authenticated, anon;

begin;

-- Pretend screenshots: one on Ana's first use case, one on Marko's.
drop table if exists pg_temp.imgs;
create temp table imgs as
select a.id as ana_uc, a.user_id || '/' || a.id || '/security-check.png' as ana,
       m.id as marko_uc, m.user_id || '/' || m.id || '/security-check.png' as marko
from (select id, user_id from public.use_cases
      where user_id = 'a0000000-0000-0000-0000-000000000001' order by created_at limit 1) a,
     (select id, user_id from public.use_cases
      where user_id = 'a0000000-0000-0000-0000-000000000002' order by created_at limit 1) m;
grant select on imgs to authenticated, anon;

insert into storage.objects (bucket_id, name)
select 'use-case-images', ana from imgs
union all
select 'use-case-images', marko from imgs;

update public.profiles set role = 'manager'
  where id = 'a0000000-0000-0000-0000-000000000006';

-------------------------------------------------------------------------------
-- As employee Ana
-------------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  n int;
  m int;
  r text;
  i record;
begin
  -- 1. Read another employee's use cases
  select count(*) into n from public.use_cases
    where user_id = 'a0000000-0000-0000-0000-000000000002';
  insert into results values (1, 'Employee cannot read another employee''s use case',
    case when n = 0 then 'PASS' else 'FAIL (saw ' || n || ' rows)' end);

  -- 2. Change own status
  begin
    update public.use_cases set status = 'Rejected'
      where user_id = 'a0000000-0000-0000-0000-000000000001';
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (2, 'Employee cannot change own status', r);

  -- 3. Change own manager comment
  begin
    update public.use_cases set manager_comment = 'I approve myself'
      where user_id = 'a0000000-0000-0000-0000-000000000001';
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (3, 'Employee cannot change own manager comment', r);

  -- 4. Make themself a manager
  begin
    update public.profiles set role = 'manager'
      where id = 'a0000000-0000-0000-0000-000000000001';
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (4, 'Employee cannot change own role', r);

  -- 5. Create a use case that is already "In use" with a comment
  begin
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id,
                                  hours_saved_per_week, status, manager_comment)
    values ('a0000000-0000-0000-0000-000000000001', 'Test', 'Test', 'Claude',
            'd0000000-0000-0000-0000-000000000001', 1, 'In use', 'sneaky');
    select count(*) into n from public.use_cases
      where title = 'Test' and status = 'Idea' and manager_comment is null;
    r := case when n = 1 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'FAIL (' || sqlerrm || ')'; end if;
  end;
  insert into results values (5, 'New use case is forced to status Idea with no comment', r);

  -- 6. Create a use case in someone else's name
  begin
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id)
    values ('a0000000-0000-0000-0000-000000000002', 'Fake', 'Fake', 'Claude',
            'd0000000-0000-0000-0000-000000000001');
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (6, 'Employee cannot create a use case for someone else', r);

  -- 7. Edit or delete another employee's use case (RLS hides the rows: 0 changed)
  begin
    update public.use_cases set title = 'Hacked'
      where user_id = 'a0000000-0000-0000-0000-000000000002';
    get diagnostics n = row_count;
    delete from public.use_cases where user_id = 'a0000000-0000-0000-0000-000000000002';
    get diagnostics m = row_count;
    r := case when n + m = 0 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (7, 'Employee cannot edit or delete another employee''s use case', r);

  -- 8. Employee can edit and delete their own use cases
  begin
    update public.use_cases set title = title || ' (edited)'
      where user_id = 'a0000000-0000-0000-0000-000000000001';
    get diagnostics n = row_count;
    delete from public.use_cases where user_id = 'a0000000-0000-0000-0000-000000000001';
    get diagnostics m = row_count;
    r := case when n > 0 and m > 0 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'FAIL (' || sqlerrm || ')'; end if;
  end;
  insert into results values (8, 'Employee can edit and delete own use cases', r);

  -- 13. Create a use case with a category already filled in
  begin
    insert into public.use_cases (user_id, title, problem, ai_tool, department_id, category)
    values ('a0000000-0000-0000-0000-000000000001', 'Test13', 'Test', 'Claude',
            'd0000000-0000-0000-0000-000000000001', 'Coding');
    select count(*) into n from public.use_cases
      where title = 'Test13' and category is null;
    r := case when n = 1 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'FAIL (' || sqlerrm || ')'; end if;
  end;
  insert into results values (13, 'New use case starts without a category (AI fills it in)', r);

  -- 14. Change the category of an own use case
  begin
    update public.use_cases set category = case when category = 'Other' then 'Coding' else 'Other' end
      where user_id = 'a0000000-0000-0000-0000-000000000001';
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (14, 'Employee cannot change the category', r);

  -- 15. Call the database function that sends text to the AI (costs money)
  begin
    perform public.request_use_case_category(gen_random_uuid(), 'x', 'x');
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (15, 'Employee cannot trigger AI requests directly', r);

  select * into i from imgs;

  -- 17. See another employee's screenshot (a signed URL needs the same permission)
  select count(*) into n from storage.objects where name = i.marko;
  insert into results values (17, 'Employee cannot see another employee''s screenshot',
    case when n = 0 then 'PASS' else 'FAIL' end);

  -- 18. See own screenshot
  select count(*) into n from storage.objects where name = i.ana;
  insert into results values (18, 'Employee can see own screenshot',
    case when n = 1 then 'PASS' else 'FAIL' end);

  -- 19. Upload into another employee's folder
  begin
    insert into storage.objects (bucket_id, name)
    values ('use-case-images', 'a0000000-0000-0000-0000-000000000002/' || i.marko_uc || '/evil.png');
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (19, 'Employee cannot upload into another employee''s folder', r);

  -- 20. Upload into own folder, but for another employee's use case
  begin
    insert into storage.objects (bucket_id, name)
    values ('use-case-images', 'a0000000-0000-0000-0000-000000000001/' || i.marko_uc || '/evil.png');
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (20, 'Employee cannot upload an image for another employee''s use case', r);

  -- 21. Overwrite, move or delete another employee's screenshot (0 rows changed)
  begin
    perform set_config('storage.allow_delete_query', 'true', true);
    update storage.objects set name = name || '.moved' where name = i.marko;
    get diagnostics n = row_count;
    delete from storage.objects where name = i.marko;
    get diagnostics m = row_count;
    r := case when n + m = 0 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (21, 'Employee cannot change or delete another employee''s screenshot', r);

  -- 22. Point own use case at another employee's file
  begin
    update public.use_cases set image_path = i.marko where id = i.ana_uc;
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (22, 'Employee cannot attach another employee''s file', r);

  -- 23. Upload and attach a screenshot to own use case
  begin
    insert into storage.objects (bucket_id, name)
    values ('use-case-images', 'a0000000-0000-0000-0000-000000000001/' || i.ana_uc || '/new.png');
    update public.use_cases
      set image_path = 'a0000000-0000-0000-0000-000000000001/' || i.ana_uc || '/new.png'
      where id = i.ana_uc;
    get diagnostics n = row_count;
    r := case when n = 1 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'FAIL (' || sqlerrm || ')'; end if;
  end;
  insert into results values (23, 'Employee can upload and attach a screenshot to own use case', r);
end $$;

reset role;

-------------------------------------------------------------------------------
-- As a logged-out visitor
-------------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
declare
  n int;
begin
  -- 24. Logged-out visitors see no screenshots at all
  select count(*) into n from storage.objects where bucket_id = 'use-case-images';
  insert into results values (24, 'Logged-out visitor cannot see any screenshot',
    case when n = 0 then 'PASS' else 'FAIL (saw ' || n || ')' end);
end $$;

reset role;

-------------------------------------------------------------------------------
-- As manager Tom
-------------------------------------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-0000-0000-000000000006","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  n int;
  r text;
  i record;
begin
  -- 9. Manager sees all use cases
  select count(*) into n from public.use_cases;
  insert into results values (9, 'Manager can read all use cases',
    case when n >= 12 then 'PASS' else 'FAIL (saw ' || n || ' rows)' end);

  -- 10. Manager changes status and comment
  begin
    update public.use_cases set status = 'Testing', manager_comment = 'Try it for a month'
      where user_id = 'a0000000-0000-0000-0000-000000000002';
    get diagnostics n = row_count;
    r := case when n > 0 then 'PASS' else 'FAIL' end;
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'FAIL (' || sqlerrm || ')'; end if;
  end;
  insert into results values (10, 'Manager can change status and comment', r);

  -- 11. Manager cannot rewrite an employee's hours or text
  begin
    update public.use_cases set hours_saved_per_week = 999
      where user_id = 'a0000000-0000-0000-0000-000000000002';
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (11, 'Manager cannot change an employee''s hours or text', r);

  -- 12. Manager sees author names
  select count(*) into n from public.profiles;
  insert into results values (12, 'Manager can read all profiles (author names)',
    case when n >= 6 then 'PASS' else 'FAIL' end);

  -- 16. Manager cannot set a category by hand either
  begin
    update public.use_cases set category = case when category = 'Other' then 'Coding' else 'Other' end
      where user_id = 'a0000000-0000-0000-0000-000000000002';
    r := 'FAIL';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  insert into results values (16, 'Manager cannot change the category', r);

  select * into i from imgs;

  -- 25. Manager sees every screenshot
  select count(*) into n from storage.objects where name in (i.ana, i.marko);
  insert into results values (25, 'Manager can see every screenshot',
    case when n = 2 then 'PASS' else 'FAIL (saw ' || n || ')' end);

  -- 26. Manager cannot upload, delete or swap an employee's screenshot
  begin
    insert into storage.objects (bucket_id, name)
    values ('use-case-images', 'a0000000-0000-0000-0000-000000000002/' || i.marko_uc || '/boss.png');
    r := 'FAIL (upload worked)';
    raise exception 'undo';
  exception when others then
    if sqlerrm <> 'undo' then r := 'PASS'; end if;
  end;
  if r = 'PASS' then
    begin
      perform set_config('storage.allow_delete_query', 'true', true);
      delete from storage.objects where name = i.marko;
      get diagnostics n = row_count;
      r := case when n = 0 then 'PASS' else 'FAIL (delete worked)' end;
      raise exception 'undo';
    exception when others then
      if sqlerrm <> 'undo' then r := 'PASS'; end if;
    end;
  end if;
  if r = 'PASS' then
    begin
      update public.use_cases set image_path = i.marko where id = i.marko_uc;
      r := 'FAIL (image changed)';
      raise exception 'undo';
    exception when others then
      if sqlerrm <> 'undo' then r := 'PASS'; end if;
    end;
  end if;
  insert into results values (26, 'Manager cannot upload, delete or change an employee''s screenshot', r);
end $$;

reset role;
select set_config('request.jwt.claims', '{}', true);

-- Set Tom back to employee.
update public.profiles set role = 'employee'
  where id = 'a0000000-0000-0000-0000-000000000006';

-- Remove the pretend screenshots.
select set_config('storage.allow_delete_query', 'true', true);
delete from storage.objects
  where bucket_id = 'use-case-images'
    and name in (select ana from imgs union all select marko from imgs);
select set_config('storage.allow_delete_query', 'false', true);

commit;

select n as "#", test, result from results order by n;
