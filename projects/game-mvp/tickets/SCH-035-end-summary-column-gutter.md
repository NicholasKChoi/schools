# SCH-035: Give the end summary's two columns a readable gutter at phone widths

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (all only path-adjacent: the change is layout only and touches no answer, matching, or prompt data)
- **Unverified assumptions**: CSS multi-column layout (`column-gap`, `break-inside`) and flex text wrapping render as intended in mobile Safari and Chrome at 375-430 px; jsdom computes no layout, so unit tests can only check styles, not rendered positions
- **LOC estimate**: 10 (the `ul` and `li`/name span class and style in `summary-view.tsx`; test additions excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item "End summary two-column layout has no gap between columns"; seen on preview schools-ems4dutgv (f332635) at 390x844 with 30 players; flagged as a risk in reports/SCH-030-review-6.md and reports/SCH-030-review-8.md

## Context

With 16 or more players the end summary (`SummaryView`) lays its rows out in two columns, but the left column's drink count sits right against the right column's name ("1 drink Alexandra"), so rows read as run together. This is a phone website, so the fix has to read clearly at 375-430 px with names up to the 20-character limit, and 30 players must still fit one screen for a screenshot.

### Cause

In `src/components/room/summary-view.tsx`, `SummaryView` renders `<ul className="gap-1" style={{ columnCount }}>`. In a multi-column container the `gap` shorthand sets `column-gap`, so `gap-1` pins the gutter to 4 px (it adds no row gap). Each `li` is a flex row whose drink count is pushed to the column's right edge with `ml-auto`, so the count ends 4 px from the next column's name. Separately, the name span keeps its min-content width: at 375 px (page is `max-w-md px-4`, so each column is about 165 px) a long single-word name of up to `NAME_MAX_LEN` characters next to a "12 drinks" label has no room, and review 6 predicted it would spill into the neighbouring column.

### Evidence

Seen on the preview at 390x844 with 30 players (M2.6 scripted playtest). `summary-view.test.tsx` checks only row order, the 15/16 column-count threshold, and row contents, and jsdom loads no Tailwind CSS and computes no layout, so no existing test looks at the gutter or at a long name; reviews 6 and 8 noted both risks without a gate that could fail on them.

### Ruled out

The column threshold (`TWO_COLUMN_FROM = 16`) and the sort are correct; the same `drinkLabel` row in `PlayerList` is a single column and is unaffected.

Docs: none, `Document the end-of-game summary layout`

## Scope

- `src/components/room/summary-view.tsx`, `SummaryView`: replace the 4 px column gap with a gutter wide enough that a row's drink count and the next column's name are visibly separate at 375 px, 390 px, and 430 px. Keep the existing row spacing between rows. Set the gutter in a way a unit test can read as a computed style (as the existing test already does for `columnCount`), since jsdom does not load the Tailwind classes.
- Same component: a name up to `NAME_MAX_LEN` (20) characters, with or without the "you" marker and with a drink label up to the largest realistic count, must stay inside its own column at 375 px. The whole name stays readable (wrap it within the column; do not truncate with an ellipsis, since the screen is shared as a screenshot). The drink label stays on the right and never wraps.
- The layout must still show 30 players on one screen at 375x667 and 390x844 with a mix of short and 20-character names. If wrapped long names push 30 rows past one screen, the implementer reports the measured height and the choice made rather than silently shrinking text.
- `src/components/room/summary-view.test.tsx`: add the tests below. Existing tests keep their assertions.
- Searched `docs/`, `README.md`, `AGENTS.md`, and CONTEXT.md for statements the change makes untrue: none describe the summary's column gap (CONTEXT.md names the file only).

**Out of scope:** changing `TWO_COLUMN_FROM`, the sort, the "you" marker, `PlayerList`, a third column, font-size changes, the acceptance harness.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] In the two-column case (16+ players) the list's computed column gap is wider than the base's 4 px and wide enough to separate a right-aligned drink count from the next column's name; a unit test reads it from the computed style and fails at the base. The one-column case (15 or fewer) is unaffected.
- [ ] A name of 20 characters with no spaces, and a name of 20 characters with spaces, each render in full (the whole text is in the DOM, not cut off) alongside the drink label in a two-column list, and the name element is allowed to shrink and break inside its column (a unit test on the rendered styles of the name element fails at the base, where it keeps its min-content width and spills).
- [ ] The drink label and the "you" marker never wrap or shrink; a test checks the label element's computed style keeps it on one line.
- [ ] The existing tests (sort order, 15 vs 16 column threshold, 30 players rendered, own-row marker, no ids or secrets) pass unchanged.
- [ ] The implementer's report records a real-browser check on the preview at 375x667 and 390x844 with 30 players including several 20-character names: gutter visible, no overlap between columns, all rows on one screen or the measured overflow and decision. Review treats a missing record as a `test` finding.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-11-26 (review)

Findings (review at tip 76765d7, reports/SCH-035-review-4.md):
- `summary-view.test.tsx:71` the case "renders %s in full" has no mutation record that breaks it.
- Implementer report: no "Bug regression at base" record. The `"4px"` mutation is not the base (the base sets no inline column gap).
- Criterion 5: the browser check used a self-built page, not `/r/<id>`, and its list-only height omits ~84px of page header. At 375x667 the real overflow is ~113px, not ~29px.
- `summary-view.test.tsx:52` (text): the test name mentions "the base".

Required fixes:
- [ ] (test) Mutate `summary-view.tsx:19` `{p.name}` to `{p.name.slice(0, 19)}`, run the tests, and record both "renders %s in full" rows failing on `getByText`. Revert the mutation.
- [ ] (test) Record a Bug regression check at base: run the new tests against the base `summary-view.tsx` in a `regress-SCH-035` scratch and record the 5 failures, each on its intended assertion.
- [ ] (test) Re-measure on the running app (`commands.preview`) at `/r/<id>` with 30 players (12 at 20-char names) at 375x667 and 390x844, using the full-page height. Record the figures and restate the one-screen decision from them (the worst-case overflow at 375x667 is allowed if reported).
- [ ] (text) Rename the test at `summary-view.test.tsx:52` to `it("separates the two columns by at least 16px", () => {`.

Do not change component behavior.
