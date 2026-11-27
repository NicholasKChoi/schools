# SCH-037 acceptance-test report 11

Verdict: NO TESTS WRITTEN (harness limitation, not a failure). Tip bc68999136cf902a572ab77cc6e2d83047fde7c5.

## Harness
- REPO.md configures the Playwright harness (`npm run test:e2e`, specs under `e2e/`). origin/main has `e2e/room-page.spec.ts` and `playwright.config.ts`; the task checkout (forked before the harness merged) has neither. As instructed, the branch was not rebased and no harness files were added.
- Even with the harness, the change is internal to `removePlayer` in `src/lib/game/service.ts`. Its criteria depend on losing specific compare-and-swap writes through a store wrapper and on a hook that moves the clock between a swap and its retry. A browser harness on the in-memory store cannot drive those, so they are not expressible at the Playwright boundary.

## Unit-level evidence (implementer's tests, not mine)
- `npx vitest run src/lib/game/service.test.ts` in the task checkout: 218 passed, 0 failed. I ran this myself.
- The branch diff adds 83 lines to `service.test.ts` and 7 to `service.ts`. Each criterion maps to those unit tests:
  - Criteria 1 and 2 (first `SWAP_ATTEMPTS` swaps lost on a due round, no winning swap writes the removal onto an `answering` doc, the reveal keeps the no-answer entry): unit tests.
  - Criterion 3 (every swap lost gives `stale_state` and writes no removal): unit test.
  - Criterion 4 (retry after a lost swap finalizes a newly due doc first): unit test "finalizes a round that turned due during a lost swap before retrying the removal", with the rework's not-yet-due precondition check.
  - Criteria 5 and 6 (removal on a non-due round, existing tests unchanged): the existing "removePlayer while answering" tests and the rest of the file pass.
- I did not rerun mutation checks and did not run the tests at the base. The implementer and review reports (SCH-037-implementer-9, SCH-037-review-10) hold those records. I did not create a `mutate-<id>` scratch, because I added no tests.

## Code read
- Production change: `removePlayer` now runs `finalizeRound` at the top of each attempt. If the round is still due, `continue` skips the swap. Exhausting the attempts takes the existing `stale_state` path. The comment states the no-version-bump residual window and does not claim "never". This matches Scope.

## Failures
None.

## Criteria not expressible in this harness
- All six criteria. They are service-level concurrency behavior (lost swaps, a clock hook), and the branch has no Playwright harness anyway.

## Commit
No commit; the branch is unchanged. Nothing started, nothing left running.
