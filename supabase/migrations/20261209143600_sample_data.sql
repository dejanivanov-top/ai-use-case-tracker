-- AI Use-Case Tracker: sample data.
-- 5 departments, 6 sample employees and 12 use cases, so the dashboard shows
-- real numbers. Run this in the Supabase SQL editor AFTER the schema file.
--
-- The sample employees have no password, so nobody can log in as them.
-- They exist only as authors of the sample use cases.

-------------------------------------------------------------------------------
-- Departments
-------------------------------------------------------------------------------

insert into public.departments (id, name) values
  ('d0000000-0000-0000-0000-000000000001', 'Sales'),
  ('d0000000-0000-0000-0000-000000000002', 'Marketing'),
  ('d0000000-0000-0000-0000-000000000003', 'Finance'),
  ('d0000000-0000-0000-0000-000000000004', 'HR'),
  ('d0000000-0000-0000-0000-000000000005', 'IT');

-------------------------------------------------------------------------------
-- Sample employees (the sign-up trigger creates their profiles)
-------------------------------------------------------------------------------

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.email, '',
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('full_name', u.full_name, 'department_id', u.department_id),
  now(), now(), '', '', '', ''
from (values
  ('a0000000-0000-0000-0000-000000000001'::uuid, 'ana.sales@example.com',     'Ana Petrova',    'd0000000-0000-0000-0000-000000000001'),
  ('a0000000-0000-0000-0000-000000000002'::uuid, 'marko.sales@example.com',   'Marko Ilic',     'd0000000-0000-0000-0000-000000000001'),
  ('a0000000-0000-0000-0000-000000000003'::uuid, 'lena.marketing@example.com','Lena Novak',     'd0000000-0000-0000-0000-000000000002'),
  ('a0000000-0000-0000-0000-000000000004'::uuid, 'ivan.finance@example.com',  'Ivan Kovac',     'd0000000-0000-0000-0000-000000000003'),
  ('a0000000-0000-0000-0000-000000000005'::uuid, 'sara.hr@example.com',       'Sara Jovanovic', 'd0000000-0000-0000-0000-000000000004'),
  ('a0000000-0000-0000-0000-000000000006'::uuid, 'tom.it@example.com',        'Tom Horvat',     'd0000000-0000-0000-0000-000000000005')
) as u(id, email, full_name, department_id);

-------------------------------------------------------------------------------
-- Sample use cases (mixed statuses so every dashboard number has data)
-------------------------------------------------------------------------------

insert into public.use_cases
  (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at)
values
  ('a0000000-0000-0000-0000-000000000001', 'Draft follow-up emails after calls',
   'Writing a personal follow-up after every sales call took most of Friday afternoon.',
   'ChatGPT', 'd0000000-0000-0000-0000-000000000001', 3, 'In use', 'Great, share the prompt with the team.', now() - interval '30 days'),
  ('a0000000-0000-0000-0000-000000000001', 'Summarise long RFP documents',
   'Tender documents are 60+ pages; finding the requirements took hours.',
   'Claude', 'd0000000-0000-0000-0000-000000000001', 4, 'In use', null, now() - interval '25 days'),
  ('a0000000-0000-0000-0000-000000000002', 'Prepare account briefs before meetings',
   'Collecting news and history about a client before a meeting was slow.',
   'Copilot', 'd0000000-0000-0000-0000-000000000001', 2, 'Testing', 'Check the facts it pulls in.', now() - interval '12 days'),
  ('a0000000-0000-0000-0000-000000000003', 'First drafts of social media posts',
   'We need 15 posts a week and the blank page slows us down.',
   'ChatGPT', 'd0000000-0000-0000-0000-000000000002', 5, 'In use', null, now() - interval '28 days'),
  ('a0000000-0000-0000-0000-000000000003', 'Generate campaign image ideas',
   'Briefing the designer needs visual ideas we did not have.',
   'Gemini', 'd0000000-0000-0000-0000-000000000002', 1.5, 'Idea', null, now() - interval '3 days'),
  ('a0000000-0000-0000-0000-000000000004', 'Explain budget variances in plain words',
   'Monthly variance comments for department heads took a full day.',
   'Claude', 'd0000000-0000-0000-0000-000000000003', 6, 'In use', 'Approved for the monthly close.', now() - interval '40 days'),
  ('a0000000-0000-0000-0000-000000000004', 'Write Excel formulas',
   'Complex lookups and pivots took long to build and debug.',
   'Copilot', 'd0000000-0000-0000-0000-000000000003', 2, 'Testing', null, now() - interval '9 days'),
  ('a0000000-0000-0000-0000-000000000004', 'Auto-approve expense reports',
   'Wanted AI to approve small expenses without a person checking.',
   'Other', 'd0000000-0000-0000-0000-000000000003', 3, 'Rejected', 'Approvals must stay with a person for audit reasons.', now() - interval '20 days'),
  ('a0000000-0000-0000-0000-000000000005', 'Draft job descriptions',
   'Each new job ad took two to three hours to write from scratch.',
   'ChatGPT', 'd0000000-0000-0000-0000-000000000004', 2.5, 'In use', null, now() - interval '35 days'),
  ('a0000000-0000-0000-0000-000000000005', 'Answer common policy questions',
   'The same holiday and sick-leave questions arrive by email every day.',
   'Claude', 'd0000000-0000-0000-0000-000000000004', 4, 'Testing', 'Make sure answers link to the policy page.', now() - interval '7 days'),
  ('a0000000-0000-0000-0000-000000000006', 'Explain error logs',
   'Reading long stack traces to find the cause of support tickets.',
   'Claude', 'd0000000-0000-0000-0000-000000000005', 5, 'In use', null, now() - interval '22 days'),
  ('a0000000-0000-0000-0000-000000000006', 'Write PowerShell scripts for laptop setup',
   'Setting up each new laptop by hand took half a day.',
   'Copilot', 'd0000000-0000-0000-0000-000000000005', 3, 'Idea', null, now() - interval '1 day');
