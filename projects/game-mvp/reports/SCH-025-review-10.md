# SCH-025 review (10), delta mode

- Branch `sch-025-host-review-core`, tip `ae225c1344a14d09ef13fcb1dd59ac627acbd182`, delta `794d7e5..HEAD` (3 files: review.test.ts, api.test.ts, types.ts; no production logic).
- **Verdict: APPROVE**

## Required fixes, checked

1. Cluster-order heading test: PASS. `review.test.ts:237-242` uses a Rome, b Lima, c lima, merge [0,1], reject c. The guard `ids(raw)` toEqual `["b","c","a"]` holds before the act. The heading `"rome"` is asserted on a and b. Raw order would give `lima`, so a wrong implementation fails it. The break R1 (member sort dropped at review.ts:~80) is recorded with `expected 'lima' to be 'rome'`.
2. Missing breaks: PASS by record and by reading. R2 (`invalid` throws `stale_state`) fails only the `.code` assertion, since `toBeInstanceOf` still passes. R3 (drop the sort of `[...union]`) fails the `first` assertion. I traced it. The last op `[4,1]` touches `[0,1]`, so the union is `{4,1,0}` and an unsorted merge gives `[4,1,0]`, not `[0,1,4]`. I did not re-run the mutations (this gate runs none). I could not run the tests either, because the scratch has no installed dependencies. Both rest on the implementer's run: 81 tests in the two files and the full `npm test` pass, with lint and typecheck clean.
3. api.test.ts duplication: PASS. `reviewReq` sits next to `removeReq` (`:33-36`). The `calls` row `reviewRound (host)` (`:148-155`) is POST `/api/rooms/room1/review` with body `reviewReq` and session host. The two duplicate tests are deleted. The error-mapping and `network_error` tests are kept (`:273-286`). A1 to A7 are re-recorded against the new row. The shared request-shape, call-count and responses tests cover each of them. The deletions are named in the implementer's report as the Required-fixes item.
4. `types.ts:100-105` doc: PASS. The text matches the required replacement verbatim, with only the line wrapping differing. It is accurate against review.ts (phrase only on schooled clusters and rejected entries for a legacy raw reveal).

## Delta check

- The diff touches nothing else. No production logic changed (a comment only in types.ts). No test outside these edits changed on the delta.
- Whole-branch test files: unchanged since review 8 apart from the above. No assertion weakened.

## Acceptance criteria

Criterion 7 (heading, rework 1) now passes. Criteria 11, 13 and 18, which review 8 held on finding 2 and finding 3, now pass. All other criteria were passing in review 8 and are untouched by the delta.

## Invariants

All four were unchanged by this delta (comment and tests only) and still hold, as in review 8.

## Notes

- The non-blocking notes of review 8 (legacy-phrase seeding versus design/M2.md:116, the reveal returned by reference, `PlayerIdSchema` reuse) stand, and none is a blocker.

## Coverage

- Reviewed the full delta diff and the implementer's report 9. UI inspection not applicable. No review bot configured. Lint, typecheck and the test suites were not re-run by me (no installed dependencies in the scratch); I relied on the implementer's record.
