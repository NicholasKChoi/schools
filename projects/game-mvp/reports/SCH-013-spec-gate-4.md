# SCH-013 spec gate (report 4)

**Verdict: READY**

ticket-lint (`--graph`, `--spec`, `origin/main`): no errors or warnings printed.

Dependencies SCH-010, SCH-005 and their transitives (SCH-004, SCH-006, SCH-007) are not integrated; `service.ts` and `service.test.ts` do not exist at `origin/main` (only `src/app/*` and `src/components/harness-fixture*` exist, and nothing references `getRoomView`/`submitAnswer`). I read the dependency tickets and design/M1.md as the end state.

## Checks

- Grounded scope: the signatures the ticket quotes match the dependency tickets and design: `shouldCloseRound(doc, answeredCount, now)`, `startRound(doc, players, prompt, index, now)`, `markRevealed(doc)`, `endGame(doc)`, `buildRoomView`/`ViewInput`, the `RoomStore` methods and arguments (`closeRound`/`putReveal` take `expiresAt`, `putReveal` returns the stored reveal), `computeReveal({ roundIndex, prompt, players, answers })`. The finalize ordering, the exhaustion row, the `submitAnswer` and `advanceRoom` orderings, and the error codes all match the design.
- All six gaps from report 2 are closed by the (respec 1) criteria: round-player-only count (stray host and mid-round-joiner answers), `advanceRoom` bounded swap retry and null re-read, the finalize null re-read, the `putReveal`-returned reveal, no write before an auth/role rejection, the store `round_closed` branch running finalize first, and the code-import search replaced by a normalization-only grouping case. `deps.now()` is read at each trigger check, and the swap cap is a module-local constant.
- Untested hotspots (high risk), each has a failing-able test: close-before-read order (order-recording wrapper); round-player-only answered count; the reveal `putReveal` returns; exactly one swap and `version + 1` under concurrent finalize; swap exhaustion at 3 attempts without error; crash-midway repair; auth/role before any write; finalize before the `from` comparison; concurrent advances; `advanceRoom` retry cap; missing prompt gives `internal`; prompt and answer secrecy in every view; store failure surfaced unchanged. The fresh-`now` rule is exercised by the store-`round_closed` test, which only closes the room if the finalize step re-reads the clock.
- Criteria pin only design constants (3 attempts, `ROUND_GRACE_MS`, `MIN_PLAYERS_TO_START`); normalization samples (`The Beatles`/`beatles`, `Glasses`/`glass`) are in the design's Samples. No search over code. Existing-tests rule is stated as a rule, not a list.
- Invariants (all four in-path entries named), risk `high`, On merge `none`, Open questions none, no new trust-boundary input, no rule-exception clause, LOC 250, diagram present and consistent with Scope. SCH-010's read-only test and comment are explicitly reversed by the existing-tests rule, so no unhandled overlap.

## Notes (non-blocking)

- Nothing pins `advanceRoom` on a doc already `ended` returning `stale_state` for any `from`; the generic "second identical advance gives `stale_state`" criterion covers it if the implementer runs it after the last round. Consider saying so.
- The "Late answer excluded" criterion's store-level half (`store.submitAnswer` rejects after `closeRound`) duplicates SCH-006's contract suite; harmless, but only the service-level half can fail on SCH-013 code.
- SCH-010 still carries its own `getRoomView is read-only` criterion that this ticket reverses; dropping it from SCH-010 before it is implemented would avoid a throwaway test (carried over from report 2).
