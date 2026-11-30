# SCH-063 spec gate (report 4)

Read at `origin/main`. SCH-057, 058, 059 and 060 are not integrated, so their ticket text stood in for their end state. `ticket-lint.py` gave only sibling-overlap warnings with SCH-061 and SCH-062, judged below.

## Notes

- Both gaps from gate report 2 are closed. Item 3 now states a fit rule with the levers the implementer may use, in place of the row-height number. The e2e criterion asks for a player at 7 or more drinks for `+N`, and it asserts the slash, `+N`, both labels, and the pill are on screen.
- The sibling-overlap warnings are about shared test files (`room-screen.test.tsx`, `e2e/helpers.ts`), `README.md`, and `PlayerView.color`. SCH-061 edits the reveal and SCH-063 edits the ended branch of `PhaseView`. All the tickets depend on SCH-058 and SCH-059, which own the shared pieces. They can run in parallel, and the only risk is a textual conflict in the test files.
- The graph row for SCH-063 lists `SCH-058,SCH-059,SCH-060`, which matches the ticket. SCH-057 is reached through SCH-059 and SCH-060.
- SCH-064 depends on SCH-063. That is a different ticket's concern.
- The "slash" criteria (2) are tested in jsdom, which cannot see the mockup's CSS `::after`. The implementer must render the slash as a countable element, or mark full groups with a testable attribute. Item 1 could say so, but a competent implementer will pick one, so this does not block.
- Checked and fine:
  - The existing tests named in item 5 exist. They are `room-screen.test.tsx` lines 335, 352, 355-359 and 376. No other `src/`, `e2e/`, README, or docs text names "Game over", "Create a new room", or "Drinks per player".
  - `drinkLabel` and the 16-player threshold exist.
  - Contracts match `design/M5.md`.
  - Risk `standard` fits: no `criticalPaths` symbol changes behavior, and the Invariants field is consistent.
  - Unverified assumptions are listed.
  - The ticket adds no rule exceptions, no On merge items, and no input validation.
  - The size is about 150 LOC.
  - Open questions: none.

## Verdict
verdict: READY
