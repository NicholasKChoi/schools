# SCH-063 spec gate (report 2)

Read at `origin/main`. SCH-057, 058, 059 and 060 are not integrated, so their ticket text stood in for their end state. `ticket-lint.py` gave only sibling-overlap warnings, judged below.

## Notes

- The ticket-lint overlaps with SCH-061 and SCH-062 are about shared test files (`room-screen.test.tsx`, `e2e/helpers.ts`) and `PlayerView.color`. Each ticket edits a different branch of `PhaseView` (reveal, lobby, ended), and all three depend on SCH-058 and SCH-059, which own the shared pieces. The tickets can run in parallel. The only conflict risk is textual, in `room-screen.test.tsx`.
- TASK-GRAPH lists SCH-063's Depends on as `SCH-058,SCH-059,SCH-060`. The ticket also names SCH-057. It is transitive through SCH-059 and 060, but the manager should sync the two.
- Checked and fine:
  - Every named file exists or is marked new. `drinkLabel` is exported from `player-list.tsx`.
  - `TWO_COLUMN_FROM = 16` and the gutter match the code.
  - The ended-screen tests named in item 5 exist at the lines the ticket describes (`room-screen.test.tsx` 335, 352, 355-379). No `e2e/` spec names the ended screen or "Drinks per player".
  - Contracts match `design/M5.md` for `FishTally`, `superlatives`, `playerColor`, and `Fish` (`sm` is 18x9).
  - Risk `standard` and the Invariants field are consistent.
  - Unverified assumptions are listed.
  - No stale docs were found.
  - No rule exceptions are added.

## Spec gaps

- Scope item 3 and the e2e fit criterion - the compact row height "about 38 px or less" cannot meet the fit criterion, so an implementer must guess which to give up. At 30 players in two columns each column holds 15 rows, so rows alone take about 570 px. The room page already uses `py-8` (32 px) and `gap-6`. The card also has an h2 of about 36 px, two pencil lines of about 22 px each, a link of about 24 px, and `gap-4` between children. That is about 200 px of chrome, leaving about 467 px, or at most about 31 px per row. The 38 px number is a guess from the mockup, whose rows are about 45 px. Proposed fix: replace the row-height number with the fit rule, which the e2e spec already measures, and name the levers the implementer may use (a tighter gap between the card's children inside the card, a smaller heading in the card, the count on the name line, row padding), or state the rows' layout outright. Keep the e2e criterion as the proof.
- Acceptance criterion 10 (the e2e) - it says "at least one player at 5 or more" so that "the slash, `+N`, and both labels appear". At 30 players the cap is 6, so `+N` appears only for a player at 7 or more drinks. A player at 5 shows a slash only. Proposed fix: in that criterion change the `+N` threshold to "at least one player at 7 or more", and keep the one at 0, the tie, and a player at 5 or more for the slash. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
