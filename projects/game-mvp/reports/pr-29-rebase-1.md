# pr-29 rebase 1

Rebased sch-031-rejoin-proof onto origin/main (605ff06) after #28 squash-merged. Replayed with `--onto origin/main 4267149`.

Conflict: src/lib/game/service.test.ts, two `describe` blocks added at the same spot. Resolved by keeping both blocks (main's skip tests first, then the child's "a fresh request with the same session"), closing the first block before the second. No assertion changed.

Verified: origin/main is an ancestor of HEAD; the 2 own commits replay in order; the diff against main is 2 files, +205, identical to the child's original own diff.

| branch | new tip | own commits | PR base | footer updated |
|---|---|---|---|---|
| sch-031-rejoin-proof | b8d5127 (was 4fb9b01) | 2 | main | already correct (single-PR stack), no change needed |

Force-pushed with lease. No branches aborted. No builds or tests run.
