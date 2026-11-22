# SCH-013 ticket author (report 3, re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-013-game-service-rounds.md

## Summary

SCH-013 "Add game service rounds: finalize step, submit answer, advance, end of game" (web-app, M1, risk high, about 250 LOC of business logic, depends on SCH-010 and SCH-005) was rewritten in place to fold in the six blocking gaps of `reports/SCH-013-spec-gate-2.md`, plus the non-blocking notes that change what the implementer does. A `## Re-spec 1 - 2026-11-22` section was added. The ticket covers M1.3 to M1.6. The diagram is unchanged: the read/act/record flowchart for the finalize step and `advanceRoom`, which still matches Scope. Open questions: none. No overlap with other tickets beyond what was already known: SCH-010's "getRoomView is read-only" criterion is deliberately reversed here.

## Gaps folded in

1. **Round-player-only count.** New `(respec 1)` criterion: a stray answer for the host id or a mid-round joiner, written directly through `store.submitAnswer`, does not close a 2-player round before deadline plus grace, and it gets no reveal entry. The test fails if the trigger counts every answered id.
2. **`advanceRoom` swap retry and null re-reads.** New `(respec 1)` criterion with three store-wrapper cases:
   - The first swap is lost, then the retry succeeds: `version` goes up by 1 and exactly one round starts.
   - Every swap is lost: `stale_state`, with `swapRoom` called exactly 3 times.
   - The re-read returns null: `room_not_found`.

   The finalize-step null re-read case (`room_not_found`) is in the putReveal criterion.
3. **The reveal `putReveal` returns.** Scope now says that reveal is the one the views show. New `(respec 1)` criterion: a wrapper's `putReveal` returns a different reveal that another writer stored, and the views and the stored reveal must equal that one.
4. **No write before auth or role rejection.** New `(respec 1)` criterion on a round that is due to close. Each of these leaves the room `answering`, with `version` unchanged and no reveal:
   - a player-session advance
   - a no-auth or wrong-token view or advance
   - a host-session submit
5. **Import clause.** Removed from the first criterion. The reveal-content criterion now adds a pair that only the design's normalization groups (`The Beatles`/`beatles` or `Glasses`/`glass`). The SCH-005 ticket confirms these samples.
6. **The store returning `round_closed` in `submitAnswer`.** As directed, Scope now runs the finalize step first and then throws `round_closed`.
   - Correction to the gate's proposed test: the finalize trigger (`shouldCloseRound`) ignores the close marker. So a marker on a round that is not otherwise due would leave the room `answering` even with the right order, and could not tell the two orders apart.
   - The criterion therefore uses a store wrapper that, inside `store.submitAnswer`, calls `closeRound` and moves the fake clock to `deadline + ROUND_GRACE_MS`. That stands in for another request closing the round during the write. The room must be `revealed` after the call.
   - To make this test work, Scope now says the trigger reads `deps.now()` at each check instead of using a `now` the caller captured earlier.

## Non-blocking notes applied

- The `ROOM_ID_ATTEMPTS`-style phrase is gone. The 3-attempt cap is now one module-local constant shared by the finalize step and `advanceRoom`.
- `closeRound` and `putReveal` take `doc.expiresAt`.
- The existing-tests rule now also covers SCH-010 tests that view an `answering` round which is now due to close.
- Scope now says to update any comment in `service.ts` that says "no finalize step / read-only".
- Not applied: dropping SCH-010's read-only criterion. That is a change to SCH-010, which is outside this ticket. The manager may want to re-spec SCH-010 to drop it and avoid a throwaway test.

## Lint

`ticket-lint.py --graph --spec origin/main`: exit 0, no errors or warnings. The spec-gate self-check is skipped because the ticket is high risk; spec-gate runs on it. `git fetch` printed a `.gitmodules` permission warning (sandbox) and no error.

## Open questions

none
