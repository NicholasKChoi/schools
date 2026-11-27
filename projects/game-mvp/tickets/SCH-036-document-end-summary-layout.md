# SCH-036: M2 design: document the end-of-game summary layout

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (path-adjacent only: the ticket changes no code)
- **Unverified assumptions**: none
- **LOC estimate**: 5 (one table row in the M2 design doc; no code)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md docs item "Document the end-of-game summary layout", from the follow-up to SCH-035

## Context

`SummaryView` (`src/components/room/summary-view.tsx`) lays the ended screen out in one or two columns, wraps long names inside their column, and keeps the drink label on the right. The only doc that describes the screen is the `Ended` row of the UI table in `projects/game-mvp/design/M2.md`, which gives the sort, the 30-player fit and "two columns above 15 players" but nothing about wrapping, the label, the gutter, or the viewer's "you" marker. Risk is `standard` rather than `low` because `CONTEXT.md` `## Design docs` lists M2.md as authoritative for drinks and host controls.

## Scope

Docs touched: only `$PROJECT_DIR/design/M2.md`, the `Ended (room-screen.tsx -> summary-view.tsx)` row of the UI table (the table with the `Reveal`, `Answering`, and `Player list` rows). Searched `README.md` (no mention of the summary or its columns), `AGENTS.md`, `CONTEXT.md` (names the file only), the M1 design doc (mentions the summary only as a future store consumer), and `docs/` (absent at `origin/main`): no other doc covers the layout.

Code described, all at `origin/main` (9a0bb4c): `src/components/room/summary-view.tsx` `SummaryView` and `TWO_COLUMN_FROM`; the drink label comes from `drinkLabel` in `src/components/room/player-list.tsx`.

Claims verified correct against the code, to keep:
- Every player in the view is listed, sorted by drinks descending, ties in the view's order (join order); `summary-view.test.tsx` covers the sort.
- Two columns from 16 players, one column below (the row's "above 15" is the same rule).

Claims missing or imprecise to add or fix (state the rules; do not quote pixel or rem values, since the gutter is tuned in code):
- The row says two columns "above 15 players"; make the threshold match `TWO_COLUMN_FROM` (16 or more) in the form the rest of the row uses, without a second source for the number if the doc can point at the constant.
- A name wraps inside its own column (a long unbroken name breaks mid-word), never truncated with an ellipsis, so it cannot run into the neighbouring column.
- The drink label (`drinkLabel`) and the viewer's own "you" marker stay on one line at full size; the drink label is right-aligned in its column.
- The two columns are separated by a gutter wide enough that one column's drink label reads apart from the next column's name at phone widths.
- The 30-player-fit sentence ("compact so 30 players fit a 390x844 viewport without scrolling") is a design target the code does not enforce; keep it as a target and do not present it as measured.

**Out of scope:** any code or test change; `README.md`, `CONTEXT.md`, and the M1 design doc; the rest of the UI table.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The `Ended` row of the UI table in `design/M2.md` states the sort (drinks descending, ties by join order), (respec 1) the column rule (one column up to 15 players, two columns from 16 players), that names wrap inside their column without truncation, that the drink label and the viewer's own "you" marker each stay on one line, that the drink label is right-aligned, and that a gutter separates the columns.
- [ ] No statement in the row contradicts `SummaryView` at `origin/main`, and the row quotes no pixel, rem, or measured-height value.
- [ ] Only the `Ended` row of `design/M2.md` changes; no code, test, or other doc is touched.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Criterion 1 omitted the viewer's "you" marker and quoted the constant name `TWO_COLUMN_FROM` instead of stating the rule.
- Criterion 1 now names the "you" marker and states one column up to 15 players, two columns from 16.
- No branch work exists; nothing else changed.
