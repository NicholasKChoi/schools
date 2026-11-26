# SCH-025 implementer-9 (rework 1)

Ticket SCH-025, branch sch-025-host-review-core, tip ae225c1344a14d09ef13fcb1dd59ac627acbd182 (one new commit on 794d7e5), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-025-host-review-core. Not pushed.

## Files touched
- src/lib/game/review.test.ts: new test "heads a merged cluster from its first non-rejected member in cluster order, not raw order" (a Rome, b Lima, c lima, merge [0,1], reject c; guard raw order b,c,a; heading "rome" on a and b).
- src/lib/client/api.test.ts: `reviewReq` moved next to `removeReq`; `calls` row `reviewRound (host)` added; the two duplicated tests (posts request; resolves parsed view) deleted; error-mapping and network_error tests kept.
- src/lib/game/types.ts: `RevealEntry.phrase` doc replaced with the exact required text.
- Ticket: four Rework 1 boxes ticked.

Pre-existing tests edited: the two deleted duplicates in api.test.ts `describe("reviewRound")`, deleted as the Required-fixes item says; their coverage is now the shared `calls` row.

## Doc claims
types.ts `RevealEntry.phrase`: "a reviewed reveal of such a raw reveal has it only on its schooled clusters and rejected entries" is true per review.ts reviewedCluster (phrase set only on schooled clusters, `baseEntry` drops phrase on others and on no-answer entries) and the rejected map (phrase: rejectedPhrase).

## Tests
review.test.ts + api.test.ts: 81 passed. Full `npm test`: 930 passed, 58 skipped (34 files). No acceptance spec files added.

## Mutation checks
Ran in the `mutate-SCH-025` scratch (checkout.sh scratch of the branch at tip ae225c1; committed state, nothing to copy in). Provisioned with `npm ci` via run.sh (codegen and acceptanceSetup empty). tree-record.sh on the task checkout before the scratch and after removal: identical (hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f, empty status). Each break reset with `git checkout -- <file>` and `git diff --exit-code` (RESET printed). Scratch removed.

review.test.ts:
- R1, review.ts members sort `[...list].sort(by group)` replaced with `[...list]` (heading from raw-order first, the rejected alternative) -> new test "heads a merged cluster ... not raw order": `expected 'lima' to be 'rome'`.
- R2, review.ts:111 `invalid` throws code `"stale_state"` -> the `.code` assertion `toBe("invalid_request")` (frozen-inputs table, invalid rows): `expected 'stale_state' to be 'invalid_request'`; the `toBeInstanceOf(GameError)` assertion still passes, so only `.code` fails (5 invalid rows).
- R3, review.ts:135 `[...union].sort(...)` replaced with `[...union]` -> `expect(first).toEqual(review([[0,1,4],[3,5]],["c","f"]))` in "gives the same review for the same edits in any order" (review.test.ts:356), also the merge arithmetic rows.

api.test.ts, against row `reviewRound (host)` (api.ts:114 broken each time):
- A1 path "review" -> "advance": request shape row, url `toBe`.
- A2 "POST" -> "GET": request shape row, method `toBe`.
- A3 session -> null: request shape row, Authorization `toBe`.
- A4 body argument dropped: request shape row, Content-Type `toBe`.
- A5 body replaced with `{}`: request shape row, body `toEqual`.
- A6 request issued twice: request shape row `toHaveBeenCalledTimes(1)` (also the responses row and error-mapping test).
- A7 success data dropped: "responses > reviewRound (host) resolves the parsed 2xx body", `toEqual`.

## Build, lint, codegen
codegen: none set. build ok. lint and typecheck: zero issues. `npm test` passes. `git status` clean after commit.

## Invariant check
No production code changed (comment only in types.ts); invariants untouched.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Status
needs_review
