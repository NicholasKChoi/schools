# SCH-082 acceptance-test 7

Branch sch-082-free-removed-player-name, tested tip 308b847; tip after my commit 64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07.

## Tests written

`e2e/removed-player-name.spec.ts`, through the HTTP API (remove, join, state), with the in-memory store the Playwright config boots.

- A removed player's name joins as a new player and the removed token stays removed. After the host removes Bob, `join` with `"  bOB "` returns 201. The host's state view lists `["Ann", "bOB"]`, and Bob's old token gets 403 `player_removed`. This covers the service-test criterion at the API boundary.
- The removed name goes to the first new join only. `join` "Bob" returns 201, then "bob" returns 409 `name_taken`.
- A name held by a player who was not removed is still taken. With Bob removed, `join` "ann" returns 409 `name_taken`.

The store contract criteria and the service criteria are already covered by the contract suite and `service.test.ts` in the diff. I did not duplicate them.

## Results

- The new spec and `e2e/fish-color-api.spec.ts` (an existing removal test) ran in one `run.sh` command: `npx playwright install chromium && npx playwright test ...`. All 5 passed.
- After trimming the spec, the new spec alone passed 3 of 3. Lint and typecheck passed (`npm run lint && npm run typecheck`).
- Commit: 64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07. It contains the test file only.
- Skipped tests: none.

## Mutation checks

All breaks ran in the `mutate-SCH-082` scratch checkout. I provisioned it with `npm ci` and `npx playwright install chromium`, run through `run.sh`. Every break was reset with `git checkout -- <file>` followed by `git diff --exit-code`, which was clean each time. The scratch is removed.

| Break | Test and assertion it failed |
|---|---|
| `src/lib/store/memory.ts:109`: ignore the removed list (`&& true`). This reproduces the base. | Test 1 `expect(joined.status()).toBe(201)`, got 409. Test 2 first join, expected 201, got 409. |
| `src/lib/store/memory.ts:109`: skip the name check whenever the removed list is non-empty. This is the wrong alternative, since it ignores which id holds the name. | Test 2 second join, expected 409, got 201. Test 3 `ann`, expected 409, got 201. |
| `src/lib/game/service.ts:119`: disable the `player_removed` throw (`&& false`). | Test 1 stale token status, expected 403, got 200. |
| `src/lib/game/schemas.ts:134`: `nameKey` not lowercased. This is the rejected case-sensitive alternative. | Test 2 second join, expected 409, got 201. Test 3 `ann`, expected 409, got 201. |
| `src/lib/game/schemas.ts:133`: display name not trimmed. | Test 1 names `toEqual(["Ann","bOB"])`. |

I deleted three assertions no break could fail independently: the new id differs from Bob's, the new id is in the view, and Bob's id is not in the view. The `toEqual` on names already covers them.

Task checkout record (`tree-record.sh`), clean before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. Before and after match, and the status listing was empty both times.

## Failures

None.

## Criteria not expressible in this harness

The Redis store criteria (Lua `ADD_PLAYER`, store contract on a real instance). The harness has no Redis (`REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are not set), so this is the known environmental gap. The Redis path is not exercised by the e2e server.

## Verdict
verdict: PASS
tip: 64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07
