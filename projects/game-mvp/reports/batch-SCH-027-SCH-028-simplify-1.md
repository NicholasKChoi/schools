# Batch SCH-027..SCH-028 simplify pass

simplify-proof: sch-027-review-and-drinks commit 7c05760ff9bf8a0de6192023b52efd770a4e233b

## sch-027-review-and-drinks (TRIM)
Invoked the /simplify skill (Skill tool) in the checkout; 4 review agents (reuse, simplification, efficiency, altitude) ran on `git diff 1121213...HEAD`.

Applied (commit 7c05760, parent 7517fe8):
- api.test.ts: restored stray dropped space in `type Room = ...`.
- service.test.ts: widened `view` and `snapshot` to `HostRoom`; deleted duplicate helpers `stateOf` and `roomState` and repointed callers.

Skipped (behavior-adjacent or larger refactors beyond a quality trim):
- `nextReview` returning a changed flag instead of identity check in `reviewRound`.
- Shared swap-retry helper across finalize/advance/review/remove.
- Hoisting `rawReveal` out of retry loops / end-of-game double read.
- Single reviewed-reveal/drinks source in service and rules.
- Test table restructures (guard rows, string-driven branch, groupOf helper), `say`/`advanceFrom` aliases, route wrapper, comment on `PlayerView.drinks`.

Verification: `npm test` 993 passed, 58 skipped; `npm run lint` and `npm run typecheck` clean. No browser/e2e tests run. Nothing pushed.

## sch-028-reveal-review-controls (SKIP)
Not trimmed, per instruction.
