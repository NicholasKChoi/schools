# SCH-037 spec gate (report 6)

**Verdict: READY**

ticket-lint (graph and spec at origin/main): no errors, no warnings.

## Checked

- The gap from report 4 is closed. Criterion 3 covers the exhausted case: a due `answering` round with every swap lost. The call rejects with `stale_state` and no doc stores the removal. A wrong fix that returns a view, uses another code, or swaps the removal onto the due doc fails it.
- Criterion 1 fails at the base. `finalizeRound` (service.ts ~L327) spends the first 3 swaps and gives up. The removal swap is the 4th, wins, and writes an `answering` doc with the removed id. The "lose the first SWAP_ATTEMPTS swaps" setup also holds under either implementation choice.
- Criterion 4 fails at the base. `setupInterleaved` runs the hook before the first swap. The up-front finalize sees a not-due round and makes no swap. The removal's first swap is lost, `loadRoom` returns a due `answering` doc, and the retry swaps onto it.
- Grounded: `removePlayer`, `finalizeRound`, `roundIsDue`, `SWAP_ATTEMPTS`, `setupInterleaved`, the "round already due" rows, and the "removePlayer swap retries" describe all exist. The quoted comment text matches the code.
- Existing tests: the swap-count test at ~L1656 runs on a `revealed` room, so the new due check adds no swap. The Scope rule for swap-count tests covers the rest.
- Docs: no doc covers removal finalizing, and the comment is in Scope.
- Risk `high` is right. Order of operations is covered by criteria 1 and 4, the give-up path by 3, and the lost-id-before-reveal by 2. The residual no-version-change window is stated as accepted in Scope and Out of scope.
- Item 14: no other open ticket touches `removePlayer`. Item 17: no exception clauses are added. Invariants, size (~20 LOC), diagram, On merge `none`, Unverified assumptions `none`, and Open questions `none` show no issues.

## Notes

- The TASK-GRAPH row title still reads "removePlayer never lands on a due round", and its Component is empty (the ticket says `web-app`). The manager should reconcile both.
