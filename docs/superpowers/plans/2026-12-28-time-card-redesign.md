# Time card redesign: implementation plan

> **For agentic workers:** use superpowers:executing-plans, task by task. Steps use checkboxes.

**Goal:** Give every page the time card look from the approved mockup, with three themes and sizes that fit the screen where they can.

**Architecture:** Theme colours are CSS variables chosen by `data-theme` on `<html>`. Shared looks are component classes in `src/index.css`. Calculations (holes, themes, canvas position) are pure functions in `src/lib/` with tests; React components draw them. One canvas in `Layout` draws the hole background for all pages.

**Tech stack:** Existing only: Vite, React 19, Tailwind 4, supabase-js, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-28-time-card-redesign-design.md` and the mockup next to it.

## Global constraints

- No database, security, Edge Function or package changes. No new form fields.
- Employees never send `status` or `manager_comment`. Review sends only those two.
- Hours count only for `In use`. New dashboard numbers follow the `new-dashboard-card` skill.
- Themes: `turquoise` (default), `cyan`, `plum`; hex values from the spec. Font: Gabarito.
- Text contrast at least 4.5:1. Visible focus. No movement with reduced motion.
- Every page fits 1366 x 650 with the sample data; nothing scrolls sideways at 360 px.
- Work on `feature/time-card-redesign`. Never commit to `main`.

## Review focus

1. A review comment typed but not saved, then another use case opened or the list refreshed: the text is still there. (Task 5)
2. Wrong password: no stamp, the card stays, the error shows. (Task 3)
3. Hours of 0, 0.5, 16, 17 and 100: holes never overflow a card. (Task 1)
4. Browser storage blocked or holding an unknown theme: the app opens in Turquoise. (Task 1)
5. A very long list: the hole background still draws at the bottom of the page. (Task 1)

### Task 1: Calculations

**Files:** create `src/lib/holes.js`, `src/lib/holes.test.js`, `src/lib/themes.js`, `src/lib/themes.test.js`.

**Produces:**
- `holeFills(hours, min = 8) -> number[]`: one 0..1 value per hole, `[]` above `MAX_HOLES` (16).
- `hoursPerHole(largest) -> number`: 1 up to 16 hours, then the first of 2, 5, 10, 20, 50, 100... that needs at most 16 holes.
- `hoursText(n) -> string`: `1 hour`, `2.5 hours`.
- `canvasWindow(scrolled, viewHeight, pageHeight) -> { top, height }`: the part of the page to draw, at most two screens tall.
- `THEMES: { id, name, field }[]`, `readTheme(storage) -> id`, `applyTheme(id)`.

- [ ] Write failing tests: `holeFills(2.5)` is `[1,1,.5,0,0,0,0,0]`; 0 and `''` give 8 empty; 16 gives 16; 17 and 100 give `[]`. `hoursPerHole` of 0, 16, 17, 40, 100, 161 is 1, 1, 2, 5, 10, 20. `canvasWindow(5000, 800, 30000)` is `{top: 4800, height: 1600}` and never passes the page end. `readTheme` returns `turquoise` for empty, unknown and throwing storage.
- [ ] Run `npm test`, see them fail, implement, see them pass, commit.

### Task 2: Look, themes, frame and hole background

**Files:** rewrite `src/index.css`, `src/components/Layout.jsx`; create `src/components/HoleBackground.jsx`, `ThemePicker.jsx`, `Holes.jsx`, `Loading.jsx`, `src/lib/wave.js`; modify `index.html`, `public/favicon.svg`, `StatusBadge.jsx`, `src/auth/RequireAuth.jsx`; delete `Logo.jsx`.

**Produces:** `<Holes hours />`; `<StatusBadge status />` drawn as a stamp; `startWave(element)`; attribute `data-clear` keeps holes away from an element; classes `card btn link field-input stamp holes page-head`.

- [ ] `index.html` sets `data-theme` before the page draws.
- [ ] The canvas redraws only while something moves, ignores touch, and follows theme, size and content changes.
- [ ] `npm run build` and `npm run lint` pass; commit.

### Task 3: Log in and Sign up

**Files:** create `src/components/PunchClock.jsx`, `ErrorMessage.jsx`; modify `Login.jsx`, `SignUp.jsx`, `RequireAuth.jsx`; delete `AuthCard.jsx` once nothing uses it.

**Produces:** `<PunchClock headline clockedIn onDone>form</PunchClock>`. `RedirectIfLoggedIn` gives its pages `holdRedirect(bool)` through the outlet context, so the stamp can play before the app opens.

- [ ] Wrong password shows the error without a stamp; success stamps, then opens the page the visitor wanted. Commit.

### Task 4: My use cases and the form

**Files:** create `src/components/ConfirmDialog.jsx`, `HoursField.jsx`; modify `MyUseCases.jsx`, `UseCaseForm.jsx`, `ImageThumb.jsx`; delete `CategoryBadge.jsx` when unused.

- [ ] Cards, delete dialog (Escape cancels, Cancel has first focus), two-column form, clickable holes, paste anywhere on the page. Commit.

### Task 5: Review

**Files:** modify `Review.jsx`.

- [ ] List and details, drafts kept per use case, details open from the list below 961 px with a way back. Commit.

### Task 6: Dashboard

**Files:** modify `Dashboard.jsx` and the cards; delete `KpiCard.jsx`; update `.claude/skills/new-dashboard-card/SKILL.md`.

- [ ] Headline total, holes per department with the scale in words, status tiles, tool bars. Commit.

### Task 7: Check and document

- [ ] `npm test`, `npm run lint`, `npm run build`.
- [ ] In a real browser as employee and manager: every page in three themes at the spec's five sizes; the five review focus points; contrast.
- [ ] Update `CLAUDE.md`. Push and open a pull request. Do not merge.
