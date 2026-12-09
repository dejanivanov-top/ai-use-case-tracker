# AI Use-Case Tracker

A small internal web app where employees log how they use AI at work, a manager reviews each entry, and a dashboard shows how many hours per week AI saves the company, by tool and by department.

Items marked **(guess)** are assumptions not yet confirmed by the project owner. Confirm or replace them before building on them.

## Goals

1. Make it quick (under a minute) for an employee to log one AI use case.
2. Give managers a simple queue to approve, reject or send back entries.
3. Show leadership a trustworthy number: approved hours saved per week, broken down by tool and by department.
4. Deploy it so the whole company can reach it from a browser.

Non-goals for v1 **(guess)**: integrations with AI tools' own usage logs, payroll or cost calculations, mobile apps, multi-company tenancy.

## Roles

| Role | Can do |
|---|---|
| Employee | Create, edit and withdraw their own entries while they are pending or sent back. See their own entries and status. |
| Manager | Everything an employee can do, plus review entries (approve, reject, send back with a comment) and see the dashboard. **(guess)** A manager reviews entries from their own department only. |
| Admin **(guess)** | Manage users, roles, departments and the list of AI tools. See everything. |

## Core features

### Log a use case (employee)
- Fields: AI tool (pick from list, or "Other" with free text), task description, department (defaults to the user's), estimated hours saved per week, how often it is used **(guess)**, optional link or example.
- Entries start as **Pending**.

### Review (manager)
- Queue of pending entries, newest first, filterable by department and tool.
- Actions: **Approve**, **Reject**, **Send back** (with a required comment). The manager may adjust the hours estimate on approval **(guess)**.
- Every status change is recorded (who, when, comment).

### Dashboard (manager, admin)
- Headline: total approved hours saved per week.
- Breakdown by AI tool and by department (bar charts), plus a trend over time by week.
- Only **Approved** entries count toward totals.
- Export to CSV **(guess)**.

### Status lifecycle
`pending` → `approved` | `rejected` | `sent_back` → (employee edits) → `pending`

## Data model (draft)

- `profiles`: id (auth user), name, email, department_id, role (`employee` | `manager` | `admin`)
- `departments`: id, name
- `ai_tools`: id, name, active
- `use_cases`: id, author_id, department_id, tool_id, tool_other, task, hours_saved_per_week (numeric), frequency, link, status, created_at, updated_at
- `reviews`: id, use_case_id, reviewer_id, action, comment, adjusted_hours, created_at

## Proposed stack (all **guess**, pending owner's preference)

- **Frontend + server:** Next.js (App Router) with TypeScript, Tailwind CSS.
- **Database + auth:** Supabase (Postgres, Supabase Auth, Row Level Security to enforce roles). A Supabase connector is already available to this project.
- **Sign-in:** company Google or Microsoft account via Supabase Auth, or email magic link as a fallback. Not decided.
- **Charts:** Recharts.
- **Hosting:** Vercel, connected to a GitHub repository.

## Open questions

- Sign-in: Google Workspace, Microsoft 365, or email magic link?
- Who are the managers, and does each manager review only their own department?
- Fixed list of departments and AI tools to seed?
- Is "hours saved per week" an estimate the employee enters, or should the app compute it from time-per-task x frequency?
- Where should the code live (new GitHub repo?) and where should it be deployed?

## Conventions for Claude working in this repo

- Enforce permissions in the database with RLS, not only in the UI.
- Keep schema changes in versioned migrations.
- Keep v1 small: ship logging, review and the dashboard before anything else.
- Update this file when a **(guess)** is confirmed or a decision changes.
