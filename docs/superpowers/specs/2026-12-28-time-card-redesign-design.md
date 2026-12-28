# Time card redesign

## Why

Dejan finds the current app "usual and boring". It should have a look of its own, built on what the app measures: hours saved. It must stay easy to use for logging and reviewing.

## Goals

- One look for every page, for employees and managers: use cases are punched time cards, one hole is one hour, and the status is a stamp.
- Three colour sets that each person can choose from inside the app.
- A Review page that is quick to scan.
- Works on phones, with a keyboard, and with readable contrast in all three colour sets.

## Not included

- No changes to the database, security rules, Edge Function or what each role can do.
- No new form fields and no new packages.

## Approaches considered

1. **The week:** hours fill a Monday to Friday calendar. Clear, but needs several weeks once savings pass 40 hours.
2. **Poster:** one huge number in two strong colours. Loudest, but tiring on working pages.
3. **Time cards (picked by Dejan):** playful and specific to this app. Cards take more room, so Review uses a compact list.

For the colours, Dejan chose to keep all three sets selectable instead of picking one.

## Colours

| Set | Background | Dark | Text | Accent | Soft | Line | Muted text |
|---|---|---|---|---|---|---|---|
| Turquoise (default) | #2BD9C6 | #073B4C | #062F3D | #FFD84D | #D3F7F2 | #A9DDD6 | #3C6470 |
| Cyan | #38D3F8 | #132A6B | #0F2157 | #FF8A66 | #DAF5FE | #A8D8EA | #465580 |
| Aqua and plum | #17D4DC | #43125C | #34104A | #FFB3E0 | #D5F7F8 | #A5DADF | #66507A |

- Status colours are the same in every set: In use #08724F, Testing #A34B00, Rejected #C01F46, Idea #3B4FB8.
- The colour picker is in the footer of every page, including Log in and Sign up. (Claude's call)
- The choice applies at once and is remembered in that browser, not in the user's account. This avoids a database change. (Claude's call)
- The saved colours load before the page appears, so there is no flash of the default set.
- Font: Gabarito, replacing Inter.

## Pages

- **Log in and Sign up:** headline and punched holes on the left, form card on the right. Same fields as today.
- **My use cases:** a summary sentence replaces the three number boxes. Each use case is a card with title, tool, category, hours, holes, screenshot, manager comment, status stamp, Edit and Delete. Newest first.
- **New and Edit use case:** same fields. Hours can be typed or set by clicking the holes; typing still allows half hours. Edit also shows the status and manager comment, read-only.
- **Review:** the three filters, a compact list on the left (newest first) and the selected use case on the right with its screenshot, status stamps, comment and Save. On small screens the details open from the list, with a way back. Unsaved changes are kept when moving between use cases or when the list refreshes itself.
- **Dashboard:** total hours saved is the headline, next to holes per department. Below: use cases per status and most used AI tools. The separate "In use" and "Adoption rate" boxes go away: the first repeats the status count, and the second is not in the spec. (Claude's call)

## Rules

- Holes are decoration for screen readers; the number is always written next to them.
- Dashboard holes stand for one hour until a department passes 16 hours. After that each hole stands for more hours, and the page says how many.
- On a use case, up to 16 holes are shown. Above 16 hours, only the number is shown.
- "Categorizing…" still shows until the category arrives.
- Deleting asks for confirmation in a dialog that matches the app, replacing the browser's own pop-up.
- Loading, empty and error states match the new look. Errors say what happened.
- Buttons, fields and links have a visible keyboard focus. Movement is off for people who ask for reduced motion.

## Checking it

- Tests for the hole calculation and for remembering the colour set, plus the existing tests, lint and build.
- Every page checked as employee and as manager, in all three colour sets, at desktop and phone width.
- Text contrast of at least 4.5:1 in all three sets.

## Also updated

`CLAUDE.md` and the `new-dashboard-card` skill, so future dashboard cards follow the new look.

## Left to the builder

File structure, exact spacing, and how small screens return from details to the list. The mockup shown to Dejan is the visual reference.
