-- Security checks. Run in the Supabase SQL editor after all migration files.
-- It pretends to be logged-in users, tries the forbidden actions, and shows a
-- PASS/FAIL table. Every change it tries is undone, so your data stays the same.
--
-- Uses the sample employees:
--   Ana   (a...001, Sales)   acts as the employee
--   Marko (a...002, Sales)   is "another employee"
--   Tom   (a...006, IT)      is made a manager during the test, then set back

drop table if exists pg_temp.results;
create temp table results (n int, test text, result text);
grant all on results to authenticated;

begin;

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
end $$;

reset role;
select set_config('request.jwt.claims', '{}', true);

-- Set Tom back to employee.
update public.profiles set role = 'employee'
  where id = 'a0000000-0000-0000-0000-000000000006';

commit;

select n as "#", test, result from results order by n;
