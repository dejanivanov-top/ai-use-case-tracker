# AI Use-Case Tracker

A small web app for a class project. Employees log how they use AI at work, a manager reviews each entry, and a dashboard shows how many hours per week AI saves, by department and by AI tool.

## Decisions so far

- **Database and sign-in:** Supabase project `ai-use-case-tracker` (free plan, Frankfurt region). Sign-in with email and password through Supabase Auth. Email confirmation is turned off.
- **Hosting:** Netlify, deployed from the GitHub repository `dejanivanov-top/ai-use-case-tracker` (branch `main`).
- **Protecting status, manager_comment and role:** a guard trigger in the database (see Security).
- **Cost:** everything runs on free tiers (Supabase, Netlify, GitHub), except the optional AI category (stretch goal), which pays the Anthropic API per use case (well under a cent each).
- **Frontend:** Vite + React + `@supabase/supabase-js`, styled with Tailwind CSS.
- **Look:** time cards. A use case is a punched card (one hole is one hour), the status is a stamp, and Log in is a punch clock. Three themes to choose from in the footer: Turquoise (default), Cyan, Aqua and plum. The choice is remembered in the browser, not in the account. Design and mockup: `docs/superpowers/specs/2026-12-28-time-card-redesign-*`.
- **Screen sizes:** pages fit the screen without scrolling where they can (from 1366 x 650 with the sample data) and never scroll sideways.
- **Sign-up form:** asks for email, password, full name and department; name and department are saved to the user's profile.

## Roles

Every new sign-up is an **employee**. The **manager** role is set by hand in the Supabase dashboard and can never be chosen by the user.

| Role | Can do |
|---|---|
| Employee | Sign up, log in, create use cases. See, edit and delete only their own use cases. See the status and manager comment on their own use cases, but not change them. |
| Manager | Everything an employee can do, plus see all use cases, filter them, change their status, add a comment, and see the dashboard. |

## Required features

All of these must work on the live Netlify link.

### Authentication
- Sign up and log in with email and password. Log out.
- Pages behind login redirect to the login page when the user is not logged in.
- The login page shows the email and password of a demo manager account, so the grader can test both roles (class rule). They come from `VITE_DEMO_MANAGER_EMAIL` and `VITE_DEMO_MANAGER_PASSWORD`, set in Netlify and `.env.local`, never in the code. Everyone can see them, so this account must not belong to a real person.

### Employee: My use cases
- List of the logged-in user's own use cases, newest first, showing title, AI tool, hours saved per week and status.
- Form to create a use case:
  - Title (required)
  - Problem it solves (required, multi-line text)
  - AI tool used (dropdown: ChatGPT, Claude, Copilot, Gemini, Other)
  - Department (dropdown, loaded from the database)
  - Hours saved per week (number, 0 or more)
- Edit and delete their own use cases.
- New use cases start with status **Idea**. The employee sees status and manager comment but cannot change them.

### Manager: Review
- List of all use cases from all employees, with the author's name.
- Filters by status and by department.
- Change status: Idea, Testing, In use, Rejected.
- Add or edit a short manager comment.

### Manager: Dashboard
- Total hours saved per week, counting only use cases with status **In use**.
- Number of use cases per status.
- Hours saved per week by department.
- The most used AI tools.
- Charts are optional. Numbers in cards or a simple table are enough.

### Other
- At least 10 sample use cases across at least 3 departments, so the dashboard shows real numbers.
- A footer link to the GitHub repository.

## Data model

Three tables in Supabase. Columns may be added, but these names stay as they are so everyone in class speaks the same language.

### departments
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| name | text | For example Sales, Marketing, Finance, HR, IT |

### profiles
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key, references auth.users |
| full_name | text | Entered at sign-up |
| department_id | uuid | References departments |
| role | text | `employee` or `manager`, default `employee` |
| created_at | timestamptz | Default now() |

### use_cases
| Column | Type | Notes |
|---|---|---|
| id | uuid | Primary key |
| user_id | uuid | References profiles, the author |
| title | text | Required |
| problem | text | Required |
| ai_tool | text | ChatGPT, Claude, Copilot, Gemini or Other |
| department_id | uuid | References departments |
| hours_saved_per_week | numeric | 0 or more |
| status | text | Idea, Testing, In use or Rejected, default Idea |
| manager_comment | text | Optional, written by the manager |
| created_at | timestamptz | Default now() |
| updated_at | timestamptz | Updated on every change |
| category | text | Stretch goal. Writing, Analysis, Customer support, Coding, Research, Automation or Other. Filled in by AI, nobody types it |
| image_path | text | Stretch goal. Path of the one screenshot in the `use-case-images` bucket, empty when there is none |

A profile row is created automatically by a trigger when someone signs up, using the full name and department sent with the sign-up.

## Security

The security rules live in the database, not in the frontend. Hiding a button is not security: if the database allows it, anyone can do it from the browser console.

- Row Level Security is on for every table.
- Employees can read, create, edit and delete only their own use cases.
- Employees cannot change `status` or `manager_comment`, even on their own rows. Row Level Security works per row, not per column, so a **guard trigger** on `use_cases` enforces this: it rejects changes to these columns by non-managers and forces new rows to status Idea with no comment.
- Managers can read all use cases and update `status` and `manager_comment`.
- Users cannot change their own role. New profiles always get role `employee`; the same kind of guard trigger on `profiles` blocks role changes from the app.
- All logged-in users can read departments. Logged-out visitors can read them too, because the sign-up form needs the list before the user has an account. Nobody can change departments from the app.
- The frontend uses only the Supabase anon (publishable) key. The `service_role` key never goes into the frontend code, the repository or Netlify.
- Nobody sets `category` from the app, not even a manager: the guard trigger refuses it and clears it when the title or problem changes. Only the Edge Function writes it, using the project secret key that Supabase gives Edge Functions.
- Screenshots (stretch goal) live in the PRIVATE storage bucket `use-case-images` (PNG, JPEG or WebP, 5 MB max, set on the bucket). Each file is `<author id>/<use case id>/<random name>`. Storage policies: the author uploads (only for their own use case), views and deletes their own files; managers view all but cannot upload or delete; nobody else sees anything. The guard trigger only accepts an `image_path` that is an uploaded file in that use case's folder, and managers cannot change it on other people's use cases. The app shows images through signed URLs that expire after 1 hour.
- The Anthropic API key is stored only as a Supabase Edge Function secret (`ANTHROPIC_API_KEY`), never in the frontend, the repository or Netlify.

### Required security tests
Log in as an employee and try to:
1. read another employee's use case, and
2. change the status of your own use case.

Both must fail. Repeat the checks after every change to the database rules.

`supabase/tests/security_checks.sql` runs these and twenty-four more checks (17-26 cover screenshots) in the Supabase SQL editor and shows a PASS/FAIL table. It undoes every change it tries. Every row must say PASS.

## Where things live

- `supabase/migrations/`: all SQL for tables, triggers, RLS policies and sample data, so the database can be rebuilt from the code. Dejan runs each file by hand in the Supabase SQL editor, oldest first.
- `supabase/tests/`: SQL checks for the security rules.
- Sample data: 5 departments and 12 use cases by 6 sample employees (`@example.com`, no password, so nobody can log in as them).
- `.env.local` (never committed): `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The same two values are set in Netlify's environment settings. It also holds local test logins for checking the app: an employee (`TEST_EMPLOYEE_*`) and a manager (`TEST_MANAGER_*`).
- `src/lib/supabase.js`: the one Supabase client.
- `src/auth/`: who is logged in (`AuthProvider`, `useAuth()` gives `user`, `profile`, `isManager`) and the login guard (`RequireAuth`).
- `src/pages/`: one file per page. `src/components/`: shared pieces such as the header/footer `Layout`.
- `src/index.css`: the theme colours and the shared looks (card, stamp, holes, buttons). Use the theme colours (`text-ink`, `bg-field`, `bg-accent`…), never fixed ones.
- `src/lib/themes.js` (themes; `index.html` repeats the ids to avoid a flash) and `src/lib/holes.js` (hole calculations). Both are tested, including text contrast in every theme.
- `src/lib/pageCache.js`: remembers what each list page last showed (in memory, per user, emptied on log out), so switching pages is instant while new data loads.
- `src/components/HoleBackground.jsx`: the holes behind every page. Put `data-clear` on text that sits directly on the background, so no holes are drawn behind it.
- `public/_redirects` (`/* /index.html 200`): tells Netlify to send every URL to the app, so refreshing a page doesn't give a 404.
- `netlify.toml`: Netlify build settings (`npm run build`, publish `dist`, Node 22).
- `supabase/functions/categorize-use-case/`: the Edge Function that asks Claude for a category (stretch goal). `supabase/config.toml` turns off its login check, because the database calls it with a shared secret instead.
- `src/lib/images.js` (upload, delete, signed URLs) and `src/lib/imageRules.js` (type and size check, file path, tested): screenshots. `src/components/ImageThumb.jsx` shows one.
- `supabase/scripts/categorize_all.sql`: asks for a category for every use case that has none (run after setup, or to retry).

## Deployment checklist (from the class)

- Netlify site connected to the GitHub repo, so every merge into `main` deploys automatically.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in Netlify's site settings (public key only).
- Supabase Authentication > URL Configuration: Site URL = the Netlify URL.
- Email confirmation off in Supabase.
- Free Supabase projects pause after about a week without activity. Keep the project active from submission until grading.

## Running the app on your computer

```
npm install
npm run dev
```

Then open http://localhost:5173. `npm run build` checks that the app builds the way Netlify will build it. `npm test` runs the tests (dashboard numbers, holes, themes, screenshot rules).

## Custom skills

- `.claude/skills/new-dashboard-card/SKILL.md`: how to add a number to the manager Dashboard (calculation in `src/lib/dashboard.js` with a test, card in `src/components/dashboard/`, only In use counts toward hours, check against SQL). Use it for every new dashboard number.

## Build order

1. Database: tables, triggers, RLS policies and sample data as migrations. Test the security rules before any screens exist.
2. Screens: login and sign-up, My use cases, Review, Dashboard.
3. Deploy to Netlify with the footer link to GitHub, then test everything on the live link.

## GitHub rules (from the class)

- One repository for the whole project: `dejanivanov-top/ai-use-case-tracker`.
- `main` must always be deployable. Never commit directly to `main`.
- Each feature gets its own branch, for example `feature/auth`, `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`.
- Each branch is merged into `main` through a pull request on GitHub.
- Commit often, with messages that say what changed.
- `.env` files are in `.gitignore`. `.env.example` is committed with the variable names and no values.

## Conventions for Claude working in this repo

- Dejan is a beginner: explain each step in plain words.
- Enforce permissions in the database, never only in the UI.
- Keep every schema change in a new versioned migration file.
- Never commit secrets. `.env*` files are ignored by git.
- Keep it small: build only what the spec asks for.
- Update this file when a decision changes.

## Stretch goal: AI category

Optional and ungraded. Each use case gets a category chosen by Claude.

How it works: saving a use case (new, or title/problem changed) fires a database trigger, which sends the id, title and problem to the Edge Function `categorize-use-case` in the background (pg_net). The request carries a shared secret that lives in Supabase Vault (`categorize_webhook_secret`) and in the Edge Function secrets (`CATEGORIZE_WEBHOOK_SECRET`). The function asks Claude (`claude-haiku-5-5`, low effort, answer limited to the seven categories) and writes the category back. Until then the app shows "Categorizing…".

Setup, once:
1. Run `supabase/migrations/20261209210000_auto_category.sql` in the SQL editor.
2. Create an Anthropic API key at platform.claude.com (API keys) and add some credit.
3. Supabase > Edge Functions > Secrets: add `ANTHROPIC_API_KEY` (the key) and `CATEGORIZE_WEBHOOK_SECRET` (the result of `select decrypted_secret from vault.decrypted_secrets where name = 'categorize_webhook_secret';`).
4. Deploy the function with its login check off (`verify_jwt = false`).
5. Run `supabase/scripts/categorize_all.sql` to categorize the existing use cases, then `security_checks.sql` (all PASS).

## Stretch goal: screenshot attachment

Optional and ungraded. An employee can attach one screenshot to a use case on the New/Edit form; it shows as a thumbnail on My use cases and Review.

Setup, once: run `supabase/migrations/20261209220000_use_case_images.sql` in the SQL editor (it creates the bucket, the storage policies and the `image_path` column), then `security_checks.sql` (all PASS). Run the migration before merging the app change, because the app reads `image_path`.

Replacing uploads the new file, saves it on the use case, then deletes the old file. Deleting a use case deletes the row first, then its file (from the app, because Supabase does not let SQL delete storage files). If removing the file fails, only an unused file is left behind.
