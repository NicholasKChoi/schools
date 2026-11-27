# SCH-037 spec gate (report 4)

**Verdict: NEEDS_SPEC** (one mechanical gap)

ticket-lint (graph and spec at origin/main): no errors, no warnings.

## Gaps

1. **Acceptance criteria - the Scope behavior "finalize gave up with the round still due and attempts used up: fail with `stale_state`, no removal written" has no criterion - mechanical.**
   - The diagram and Scope state this path (Finalize -> NextAttempt -> StaleState). Criterion 1 only covers lost swaps followed by winning swaps, where a rejection is merely allowed. No test fails if the exhausted case returns a view or a different error code. The existing "gives stale_state after as many lost swaps" test runs on a `revealed` room and never reaches it.
   - Fix: add a criterion for a due `answering` round (an existing "round already due" setup) where every swap is lost. The call rejects with `stale_state`, and no doc with the removed player in `removedPlayerIds` was stored. This covers a Scope case the ticket already states.

## Checked and fine

- The gap from report 2 is closed. Criterion 3 now names a hook that bumps the room version and makes the round due before the removal's first swap, so the retry reloads a due `answering` doc. At the base `removePlayer` swaps the removal onto that doc, so the test fails there. The no-version-change window is an accepted residual in Scope and Out of scope, and the "never" wording is gone from the body.
- Criterion 1 can fail at the base. At `origin/main`, `finalizeRound` gives up after 3 lost swaps and returns the answering doc. The removal loop then swaps onto it (`service.ts` ~L514-L531) and wins. It also catches a fix that swaps the removal on the give-up doc.
- Grounded scope: `removePlayer`, `finalizeRound`, `roundIsDue`, `SWAP_ATTEMPTS`, `setupInterleaved` and the "removePlayer swap retries" describe exist. The comment text "Finalize before removing: a round already due must close with this player still in it" matches the code.
- Existing tests: Scope's rule is adequate. The `removePlayer` swap-count test runs on a `revealed` room, where the new due check adds no swap.
- Docs: `git grep` over `*.md` at origin/main finds no doc about removal finalizing. The comment is in Scope.
- Risk `high` is right. The retry ordering is covered by criterion 3, the give-up path by criterion 1, and the lost-id-before-reveal by criterion 2. Invariants, size (~20 LOC), diagram, On merge `none`, Unverified assumptions `none`, and rule exceptions (none added) show no issues. Item 14: no open ticket touches `removePlayer`.

## Notes

- Criterion 1 says "the swaps of the up-front finalize". Under "finalize inside each attempt" that is the first finalize; state the setup as losing the first `SWAP_ATTEMPTS` swaps, so it holds for either implementation.
- The `(respec 1)` tags in the criteria are process labels and can go.
- The TASK-GRAPH row title still reads "removePlayer never lands on a due round", and its Component is empty (ticket says `web-app`). The manager should reconcile both.
- The `Docs:` line reads `none, \`Document that ...\``; plain `none` is clearer.
