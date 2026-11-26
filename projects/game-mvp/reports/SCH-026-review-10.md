# SCH-026 review (pass 10, delta)

- Branch `sch-026-remove-player-server`, tip `c85e690`, base `origin/main` (63ee338, unchanged since pass 8). Delta mode: `3378c76..c85e690`, which is one commit (`c85e690`, "test: Rename remove-player tests to state only what they assert").
- Scratch: `worktrees/review-sch-026-remove-player-server`.
- **Verdict: APPROVE.**

## Required fixes from review-8

1. `src/lib/game/service.test.ts:1653`: landed verbatim. The title is now `it("gives stale_state after as many lost swaps as advance", async () => {`. It keeps both facts (`stale_state`, and the same swap count as advance) and drops "writing nothing".
2. `src/lib/game/service.test.ts:1555`: landed verbatim. The title is now `it("returns without a swap for a repeat removal", async () => {`. It keeps both facts (the call resolves with no swap, and it is a repeat removal) and drops "the host's view".
3. `src/app/api/rooms/api.test.ts:404`: landed verbatim. The title is now `it("returns 200 with a view without the removed player", async () => {`. It keeps both facts (status 200, and the removed player is left out) and drops "the host's".
4. `src/lib/game/schemas.test.ts:147`, the `["no player id", {}, false]` row: the break is now in the record. Implementer-9's Mutation checks show `schemas.ts:54` changed to `.optional()`, and `× no player id` failed alone (1 failed, 68 passed). That is the dictated break, and it fails on this row's own assertion. Neither the row nor `schemas.ts:54` changed after the record was taken, so the row stays with no code change.

## Delta scope

`git diff 3378c76..HEAD --stat` shows 2 files with 3 insertions and 3 deletions: exactly the three title lines, with no assertion or production change. Across the whole branch, `git diff origin/main...HEAD` on test paths differs from pass 8 only in these three titles. No test was deleted or weakened.

## Blocking findings

None.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

The ticket's Rework 1 tags no criterion `(rework N)` or `(respec N)` beyond those already passed in review-8, and the delta changes no production code. All 17 criteria keep their review-8 verdicts: pass. The titles of criteria 6, 8, and 13, which review-8 flagged, now state only what the tests assert.

## Invariants

The delta is test titles only, so no invariant can be affected. Review-8's findings stand: all four touched invariants hold.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this step was skipped.

## Lint

`npm run lint && npm run typecheck` (run after `npm ci` in the scratch): 0 issues.

## Non-blocking notes

Review-8's notes still stand: the design's "always writes all three" drift, and finalize running only before the retry loop.

## Coverage

- Reviewed: the full delta (2 files), the four Required fixes, the record in implementer-9, and the whole-branch diff of the test files against the Bar.
- No UI change, so no UI inspection was needed. No REVIEW.md, LESSONS.md has no entries, and no LSP tool was available (none needed for title-only changes).
