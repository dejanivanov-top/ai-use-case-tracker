---
name: new-dashboard-card
description: Add one number, list or small table to the manager Dashboard of the AI Use-Case Tracker, following the project's conventions (only "In use" counts toward hours saved, calculation in src/lib/dashboard.js with a test, card component in src/components/dashboard/, checked against SQL). Use when asked for a new dashboard card, metric, number or breakdown.
---

# Add a dashboard card

The Dashboard (`src/pages/Dashboard.jsx`, managers only) loads all use cases once and passes them to small card components. Every card follows the same five steps, so the numbers stay consistent and correct.

## Rules that never change

- **Hours saved only count use cases with status `In use`.** Use the `IN_USE` constant and the `inUse()` helper from `src/lib/dashboard.js`. Never sum hours of Idea, Testing or Rejected use cases.
- Counting use cases (not hours) includes every status unless the card says otherwise in its title.
- `hours_saved_per_week` comes back from Supabase as a string. Always convert with `Number(...)` before adding.
- No new database queries in a card. Use the `useCases` and `departments` the Dashboard already loaded. If a card truly needs other data, load it once in `Dashboard.jsx` and pass it down.
- Security stays in the database. Do not add RLS changes for a dashboard card: managers can already read every use case.
- Numbers in cards or a simple table are enough. Charts are optional.

## Steps

1. **Write the calculation** as a pure function in `src/lib/dashboard.js`.
   - Input: the `useCases` array (each item has `status`, `ai_tool`, `hours_saved_per_week`, `department: { name }`) and, if needed, `departments`.
   - Output: a plain number or an array of `{ label, value }` rows, sorted largest first. Round hours with `round1()`.
   - Show every department or tool that exists, even with 0, when the card is a breakdown.

2. **Write a test** in `src/lib/dashboard.test.js` with `node:test`. Use the small `sample` array at the top of that file and add a case that proves the "In use only" rule where hours are involved. Run:

   ```
   npm test
   ```

3. **Make the card component** in `src/components/dashboard/<Name>Card.jsx`.
   - Wrap it in `<DashboardCard title="…">` from `src/components/dashboard/DashboardCard.jsx`.
   - The title says in plain words what is counted, for example "Hours saved per week by AI tool".
   - A single number uses `<NumberTile value={…}>label</NumberTile>` inside `<div className="tiles">`. A breakdown uses `<BarRows rows={…} />`. Both live in `DashboardCard.jsx`.
   - Use the theme colours (`text-ink`, `bg-accent`, …), never fixed ones, so the card works in all three themes.

4. **Add the card** in `src/pages/Dashboard.jsx`, inside `band-cols` (the dark part). The top part is only for the total hours and the holes per department.

5. **Check the number against the database.** Open the Supabase SQL editor and run a query that computes the same thing, for example:

   ```sql
   select coalesce(sum(hours_saved_per_week), 0) from use_cases where status = 'In use';
   ```

   Then log in as a manager, open `/dashboard` and compare. They must match. Look at the card in all three themes and on a phone-sized window. Also run `npm run build`.

## Commit

One commit per card, on the current feature branch, with a message that says what was added and that this skill was used, for example:

```
Add hours by department card (new-dashboard-card skill)
```
