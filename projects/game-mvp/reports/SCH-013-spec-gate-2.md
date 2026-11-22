# SCH-013 spec gate (report 2)

**Verdict: NEEDS_SPEC**

ticket-lint (`--graph`, `--spec`, `origin/main`): exit 0, no errors or warnings.

Dependencies SCH-010, SCH-005 and their transitives (SCH-004, SCH-006, SCH-007) are all unintegrated. `service.ts` and `service.test.ts` are new files from SCH-010, and the ticket says so. I read the SCH-010, SCH-007 and SCH-005 tickets and the M1 design for their end state, since no code exists at `origin/main` for them. Every design name and ordering the ticket quotes matches: the finalize ordering, the `submitAnswer` and `advanceRoom` orderings, the exhaustion row, the error codes, and the `ViewInput` and `buildRoomView` shapes.

## Gaps

1. **Acceptance criteria (Closing the round) - the mutation "count all answered ids, not only `round.playerIds`" cannot fail.**
   - Scope requires `answeredCount` to count only answered ids that belong to `round.playerIds`.
   - The service blocks the host and mid-round joiners with `not_in_round`, so no service-level flow stores an answer for a non-round id. The listed cases ("a round with 2 round players and a third who joined later closes when the 2 answer", "host does not count") therefore pass under an unfiltered `listAnsweredIds().length`.
   - Without a stray answer in the store, the implementer can ship the unfiltered count and every listed test passes.
   - This is a decision on the round-close trigger of a high-risk ticket.
   - Fix: add a criterion. A round with 2 round players, one answered normally plus an answer written directly through `store.submitAnswer` for the host id or a mid-round joiner, stays `answering` before the deadline plus grace. The stray id has no reveal entry once the round closes.

2. **Acceptance criteria (`advanceRoom`) - the bounded swap retry in `advanceRoom` and the null re-read have no test.**
   - Scope says a lost swap re-reads (null gives `room_not_found`), repeats from the `from` comparison, makes at most 3 attempts in total, then gives `stale_state`. The same null re-read rule exists in the finalize step.
   - The only related criterion is the two concurrent advances, which are satisfied by the plain `from` mismatch with no lost swap.
   - A lost swap is an action a revert does not undo, and an implementation that throws or returns on the first lost swap passes every listed test.
   - Fix: add criteria using a store wrapper.
     - First `swapRoom` returns `false` and the doc is unchanged: the advance succeeds on the retry, `version` rises by exactly 1, and exactly one round is started.
     - `swapRoom` returns `false` on every call while `getRoom` keeps returning the matching doc: `stale_state`, with `swapRoom` called exactly 3 times.
     - `getRoom` returns null on the re-read: `room_not_found`. Do the same for the finalize re-read.

3. **Acceptance criteria (finalize idempotence) - "use the reveal `putReveal` returns, whichever writer won" is not pinned.**
   - Reveals are deterministic from the same answers, so the real memory store cannot tell "use the returned reveal" from "use the locally computed one". Every listed criterion passes under the wrong choice.
   - Fix: add a criterion with a store wrapper whose `putReveal` returns a different, pre-stored reveal (the other writer won). The views and the stored reveal equal the returned one, not the one `computeReveal` just produced.

4. **Acceptance criteria (`advanceRoom`, `submitAnswer`) - auth must precede any write, but nothing asserts no write happened.**
   - Scope orders `not_host` before the finalize step, and the invariant "Room password gates the room" requires auth before any read or write of room state. The finalize step is a write (`closeRound`, `putReveal`, `swapRoom`).
   - The criteria only check the error code. An implementation that finalizes first and then throws `not_host`, or `unauthorized` for a wrong token, passes.
   - Fix: add a case on a due round (all answered, or the deadline plus grace passed, with no earlier view call). A player-session advance (`not_host`), a no-auth or wrong-token `getRoomView` and advance (`unauthorized`), and a host-session `submitAnswer` (`not_in_round`) each leave the room `answering`, `version` unchanged, and no reveal stored.

5. **Acceptance criteria, first bullet - a search-style criterion over code.** "imports `normalizeAnswer` and `computeReveal` ... and no other answer-comparison code" is only confirmable by reading imports.
   - Fix: delete the clause, because the reveal-content test already proves the one matching function. Strengthen that test with a pair that only `computeReveal` groups (`The Beatles` and `beatles`, or `Glasses` and `glass`), so any separate comparison in the service fails it.

6. **Scope (`submitAnswer`) - ambiguous behavior when `store.submitAnswer` returns `"round_closed"`.**
   - The chain `"round_closed"` -> `round_closed` -> finalize step -> view does not say whether the finalize step runs before the error is thrown.
   - Both readings are defensible: a closed marker with the doc still `answering` after a crash or a race. The criterion "a service-level submit in that state gives `round_closed`" does not pin it. The implementer guesses, and the outcome of the room after the call differs.
   - Fix: state the rule and test it. The recommendation is to run the finalize step, then throw `round_closed`, so the late submitter repairs the room. The test asserts the room is `revealed` after the call. The alternative is to assert the room stays `answering` and is repaired by the next call. Either choice must be stated and tested.

## Notes (non-blocking)

- The import list mentions "`ROOM_ID_ATTEMPTS`-style constants". `ROOM_ID_ATTEMPTS` bounds id generation, not swap attempts, and the 3-attempt cap has no constant in the design. Drop the phrase, or name a local constant for the cap.
- SCH-010 adds a criterion and tests ("`getRoomView` is read-only, a late round stays in `answering`") that this ticket reverses. That is deliberate and the ticket handles it with an explicit rule. Consider dropping that SCH-010 criterion before SCH-010 is implemented, to avoid the throwaway test.
- SCH-010's `getRoomView` may carry a comment or doc line saying "no finalize step here". The ticket's Docs line says none becomes untrue, but a seam comment in `service.ts` would. Add "update any such comment" to Scope.
- The existing-tests rule says "any other test keeps its assertions". A SCH-010 test that advances the fake clock past `deadline + ROUND_GRACE_MS`, or answers with every round player, in `answering` would now be closed by `getRoomView`. State that such a test is changed under the same rule.
- The ticket does not name the `expiresAt` argument for `closeRound` and `putReveal`. `doc.expiresAt` is implied by the store signature; spelling it out is cheap.
- Checked and fine: risk `high` is correct (strongModelTriggers: concurrency, order of operations, invariant behavior). Invariants cover all five entries. Open questions are none. On merge `none` is correct. There is no new trust-boundary input (parsed request types only). Unverified assumptions `none` is acceptable, since the ticket only runs against the memory store behind the contract suite. No rule-exception clauses are added. LOC is 250 (under 400). The diagram is present and matches the Scope.
