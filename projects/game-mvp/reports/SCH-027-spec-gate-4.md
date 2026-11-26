# SCH-027 spec gate (run 4)

**Verdict: READY**

ticket-lint (--graph, --spec, origin/main): no errors, no warnings.

## Earlier gaps (reports/SCH-027-spec-gate-2.md), all closed

1. Hand-computed drink expectations: the three-rounds criterion now says expected values come from the test's inputs, not from `roundDrinks` or the code under test.
2. Missing-reveal failure path: a criterion covers `advanceRoom` (next round and last round) and `reviewRound` throwing `internal` with no write.
3. On merge: the item now names the Key surfaces entry and both Component model bullets (HTTP API route list, Game service function list), as `; `-separated items.

## Checks

- Grounding: at origin/main, `advancedDoc`, `advanceRoom`, `finalizeRound`, `revealInput`, `buildView`, `SWAP_ATTEMPTS`, `startRound`, `endGame` (plain `Error`), `buildRoomView`, the advance route (the template for the new route), `room-view-fixture.ts` and `api.test.ts` exist as described. Names from SCH-025 and SCH-026 match their tickets, and those tickets leave the `RoomDoc.review`, `RoomDoc.drinks`, `PlayerView.drinks`, `lockDrinks` and `buildView` work to this one. SCH-029 uses the same names.
- Base behavior quoted is correct: `buildRoomView` already accepts a reveal in `ended`, so the "no live drinks in ended" test can fail. The base advance from `revealed` does not read the reveal, so the new `getReveal` read is a real change and is covered by a criterion.
- Existing-test search: the Scope rule (drinks on every `PlayerView` or `players` pin, `review: null` on `startRound` results, `review` rows in `api.test.ts`) covers what I found, and it is stated as a rule, not a list.
- No pinned counts, line numbers or closed lists in the criteria. Expected drink values are hand-computed from inputs.
- Open questions: none. Decisions agree with design/M2.md.
- Risk `high` is right (swap-guarded transition, order of operations, concurrency). Each hotspot has a test criterion that fails when the logic breaks:
  - lock before `startRound` clears the review;
  - lock computed from the fresh doc of each attempt;
  - at most one lock per round;
  - review kept on the last round;
  - no-op review does not swap;
  - guard re-checked between attempts;
  - removed players skipped;
  - missing reveal writes nothing.
- Invariants, contracts, diagrams (present), docs (no stale code-repo docs; CONTEXT.md is in On merge), input validation (the review body goes through zod `ReviewRequestSchema`), unverified assumptions (swap and `getReveal` listed), rule exceptions (none added): no gap.
- Size: 250 LOC, one unit. No throwaway work against SCH-029 or SCH-030.

## Notes (non-blocking)

- The `buildRoomView` criterion says the unit test fails if it "calls `applyReview` or `roundDrinks` on a non-`revealed` phase". Call counts are not observable from a pure function. The observable form is already in the `ended` drinks criterion (the live part is not added in `ended`) and in "reveal is passed through as given". The implementer should test those.
- The "(respec 1) Every `RoomView` in `revealed` or `ended`..." criterion repeats its second clause. Tidy it when the ticket is next touched.
- SCH-026 and SCH-027 both edit `advancedDoc`, `startRound`'s callers and `buildRoomView`. Rebase on SCH-026's tip.
- SCH-025 must rewrite the `RevealEntry.schooled` doc comment (carried over from run 2).
