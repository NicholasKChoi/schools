# SCH-030 spec gate (report 4)

Verdict: READY

Lint: `ticket-lint.py` printed no errors or warnings. Base read at `origin/main`. SCH-027 is not integrated, so its names came from its ticket and design/M2.md (`PlayerView.drinks: number`).

## Gap from report 2

The gap was a criterion claiming absence of code. Re-spec 1 replaced it with a behavior criterion: the shown count equals `PlayerView.drinks` even when it differs from the reveal's schooled count. It is observable by a test and closed.

## Checked and fine

- Grounded scope: `player-list.tsx` and `room-screen.tsx` `PhaseView` exist (the ended branch has the "Game over" heading, `RevealView` and the link). `summary-view.tsx` is stated as new.
- Criteria are testable. The column threshold is read from computed style (inline `columnCount`), and the sort and non-mutation criteria are behavior. None pins a stale list or count.
- Existing tests: `room-screen.test.tsx` uses `getByText` on prompts and `getAllByText("Schooled!")`, plus a list role named "Answers in". None is ambiguous with the new "Players" list. The Scope rule for existing tests covers the rest.
- Design M2.md matches: UI table rows for player list placement and ended, the 15/16 column split, sort by drinks then join order, and the null-reveal caller row.
- Invariants, risk `standard`, size (~120 LOC), `On merge: none`, and no external service or trust-boundary input are consistent. SCH-032 follows this ticket and edits `player-list.tsx` later, so there is no throwaway work.
- Docs: no README or AGENTS.md mention of these screens (searched in report 2, unchanged).

## Notes

- "Marks the viewer's own row ('you')" in `SummaryView` has no design source; it copies `PlayerList`. It is harmless, but if the implementer drops it nothing fails except its own test.
- `RoomView` in `ended` for a host viewer: the viewer is not a player, so no row is marked. This follows from the stated rule.
