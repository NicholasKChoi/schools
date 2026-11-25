# SCH-009 review (11)

- Branch: `sch-009-upstash-redis-store`, tip `3f7785a`, base `origin/main` (1d0cc14; SCH-006 is merged there)
- Mode: full review
- Verdict: **REQUEST CHANGES**

## Blocking findings

1. `src/lib/store/redis.test.ts:173` - test - The `expect((settled as GameError).code).toBe("store_unavailable")` assertion in "rejects with store_unavailable once STORE_TIMEOUT_MS has passed, not before" has no failing break in the implementer's Mutation checks. S5a and S5b fail at line 172 (`toBeInstanceOf(GameError)`), and S5c fails at line 170. S3b ("wrapped with code `internal`") records only the 12 failure-table rows, because each break ran under a `-t` filter. Why it matters: the criterion says the call "rejects with `store_unavailable`". An item with no recorded break is blocking under the review rules. Direction: no code change is needed, only the record. Run this break in the mutate scratch and record the failure: at `redis.ts:141`, the timer rejects with `new GameError("internal", "timed out")` instead of `new Error(...)`. `guarded` then passes the GameError through unchanged. Precondition: the stub's `eval` never settles, so only the timer can settle the call. Before the break the settled value's code is `"store_unavailable"`; after it, `"internal"`. You can also re-run S3b against this test and record that it fails at line 173. If neither break fails the assertion, delete the assertion.

2. `src/lib/store/redis.test.ts:261-264`, `:280-283`, `:293-295` - convention - Three test blocks in the Redis-gated describe repeat the same setup: `newStore()`, `newRoomId()`, and then `expect(await store.createRoom(makeDoc(roomId, …), prompts)).toBe("ok")`. The blocks are "gives every key of a room an expiry", "keeps the room key's expiry through a swap", and the "returns the answer %s as the exact text stored" table. Why it matters: common.md Tests requires setup shared by three or more tests to live in a helper. The contract suite in the same directory already has that helper as `createdRoom(overrides)` (`src/lib/store/room-store.contract.ts:74-79`). Direction: add a `createdRoom(overrides: Partial<RoomDoc> = {})` helper inside the gated describe that returns `{ store, roomId, doc }`. It should build the store with `newStore()`, take the id from `newRoomId()`, and assert `createRoom(...)` is `"ok"`, matching the contract's helper. Use it in all three blocks: pass `{ expiresAt }` in the expiry row, and use the returned `doc` in the swap row. Re-record the mutation breaks for the rows this changes (R5a-c, R12a-g, R14a/b, R15, R16).

## Spec gaps

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Dependency, lockfile, types, lint, build, test | pass | `@upstash/redis` ^1.41.1 is in `dependencies` and in the lockfile (1.41.1 plus `uncrypto`). In the review scratch: `npm ci` succeeded; `npm run lint && npm run typecheck` had 0 issues; `npm run build` passed with all four store env names unset; `npm test` showed 15 files, 391 passed, 58 skipped. `createRedisRoomStore(): RoomStore` and `getRoomStore(): RoomStore` typecheck. |
| 2 | (respec 4) Contract plus Redis rows gated on `REDIS_TEST_*`; CI runs them | unverified (CI part) | `describe.skipIf(!testUrl \|\| !testToken)` reads only `REDIS_TEST_URL`/`REDIS_TEST_TOKEN` (`redis.test.ts:207-210`). I ran it with all four `KV_*`/`UPSTASH_*` names set and no test names: 34 passed, 58 skipped. `ci.yml` adds both service containers with pinned tags and health checks, and sets the two names on the test step. The implementer reports a local compose run of 92 passed, 0 skipped. Unverified: no CI run exists yet (the branch is not pushed), and I could not start containers here (the sandbox denies the Docker socket). Merge still needs the CI log showing the Redis suite with zero skipped. |
| 3 | (respec 2) Redis-only rows | pass (by reading and the record) | Other-type row `redis.test.ts:247-258` (R10a-d). Every-key expiry `:260-277` (R12a-g, R15). Swap keeps expiry `:279-288` (R5a-c, R16). |
| 4 | Key table over every method with literal tag and decimal index | pass | `everyMethod` covers all 12 `RoomStore` methods (`redis.test.ts:57-89`), including `:answers:0` and `:reveal:49`. Breaks S1, S1b, S1c fail it. |
| 5 | `swapRoom` bad version: plain Error, no call | pass | `redis.test.ts:115-126`; S2a, S2b, S2c. |
| 6 | (respec 2) Failure wrapping table, pass-through, timeout | fail (record) | Table `:128-139` (S3a-e), pass-through `:141-149` (S4a/b), timeout `:159-174` (S5a-c). The timeout test's code assertion has no recorded break (blocking 1). |
| 7 | `getRoomStore` env table | pass | `index.test.ts`. KV and UPSTASH rows (I4, I5, I7a-c), half pairs (I6a/b), production (I1a-c, I2), dev memory plus `globalThis` (I3a-d), import is inert (I8a/b). |
| 8 | (respec 1) `server-only` first statement; types.ts and memory.ts unchanged | pass | `redis.test.ts:200-205` (SO1-SO4). `git diff --exit-code origin/main...HEAD -- src/lib/store/types.ts src/lib/store/memory.ts src/lib/store/room-store.contract.ts` is clean. |
| 9 | (respec 1/2) Mutation record | pass | Every named break is recorded: stub S1-S5, I1-I4, I3a; Redis scripts R1-R13. One assertion outside this list lacks a break (blocking 1). |
| 10 | README Development section | pass | The "Room store" subsection names both env pairs, the in-memory fallback, the 503 in production, `REDIS_TEST_*`, and the compose start and stop commands. |
| 11 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- **Room password gates the room** (`src/lib/**`): holds. The store writes hashes inside documents, decides no access, and both modules are `server-only`.
- **Prompts stay hidden until played** (`src/**`): holds. The prompts hash is read only by `getPrompt`, one `HGET` of one index (`redis.ts:200-203`). No method returns the whole hash.
- **One server-side matching function** (`src/**`): holds. Answer text is written with `HSETNX` and read back verbatim; the `s` mark only protects it from the client's JSON parse. No normalization or comparison.
- **No answer shown before the reveal**: not touched (no UI).

## spec-checklist

- Contracts: the names `createRedisRoomStore` and `getRoomStore`, the key layout, and the env names match design/M1.md (Modules lines 48/50, Redis key layout, Environment). CONTEXT.md Key surfaces lists no store names.
- Scope: nothing out of scope. The CI change is limited to the two service containers and two env names. `package.json` scripts are allowed by Scope ("npm scripts or documented commands"). `vercel.json`, `types.ts`, `memory.ts`, and the contract file are untouched.
- No open question is answered with an invented constant. The port, token, and image tags are test-infrastructure choices the ticket gives the implementer.
- Naming: fine.
- Game rules: no component; there is no sameness decision; the store makes no access decision; it returns no payload with all prompts.

## Correctness notes (checked, no defect found)

- Scripts:
  - `ADD_PLAYER` runs its checks in the ticket's order and writes nothing on a non-`ok` result.
  - `SUBMIT_ANSWER` checks the marker before `HSETNX`.
  - `CLOSE_ROUND` uses `SET NX`.
  - `PUT_REVEAL` uses `SET NX` and returns the stored value otherwise.
  - `SWAP_ROOM` compares the string `v`; a missing room gives `false`, so the script returns 0. The plain `HSET` keeps the TTL.
  - `expire_new` uses `PTTL == -1`, so only a new key gets the expiry, and a past value deletes it.
- `@upstash/redis` 1.41.1 claims checked in `node_modules`:
  - `parseRecursive` leaves invalid JSON strings unchanged and turns `"123"` into a number, so the `s` mark is needed and sufficient (no JSON value starts with `s`).
  - `retry: false` sets attempts to 0.
  - `EvalCommand` sends `eval script nkeys ...keys ...args`.
  - An aborted non-function signal resolves with `result: null`, which justifies `Promise.race`.
- `guarded` clears the timer in `finally`. `Promise.race` attaches a handler to `work()`, so a late rejection after a timeout is not unhandled. Errors go through `console.error` with the cause, and a GameError passes through unlogged.
- `index.ts` creates nothing at module scope. The production branch logs once per process through the `globalThis` flag. The memory singleton is on `globalThis`. A half-configured pair counts as absent.

## Linter

`npm run lint && npm run typecheck`: 0 issues.

## Bot reconciliation

There is no `reviewBot` block in REPO.md, so this section is skipped.

## Non-blocking notes

- `src/lib/store/redis.ts:131-135` `byJoinOrder` is a copy of `src/lib/store/memory.ts:14-18`. Sharing it means editing `memory.ts`, which this ticket rules out of scope. It is a follow-up, for example a `store/order.ts` used by both.
- `src/lib/store/redis.test.ts:197-198` copies `LEADING_TRIVIA` and `SERVER_ONLY_IMPORT` verbatim from `src/lib/game/server-only-boundary.test.ts:11-12`. The ticket places the test in `redis.test.ts`, so I do not block on this. Moving both regexes to a `src/test/` helper would leave one definition.
- `index.ts:18-20`: no test pins the KV-over-UPSTASH precedence when both pairs are set. A break that reads UPSTASH first passes every row. The criteria do not require this, but README states the order. One row with both pairs set, expecting the KV values in `toHaveBeenCalledWith`, would cover it.
- The precondition assertions (`toBe("ok")` from `createRoom`/`addPlayer`/`submitAnswer` in the Redis rows, and from the dev-memory `createRoom`) have no recorded breaks. I treat them as the data-condition checks common.md Tests asks for, not as claimed checks.
- The CI health check for `hiett/serverless-redis-http` relies on `wget` in the image and on `GET /` returning 2xx. The implementer's `docker compose up --wait` used the same check and succeeded locally, so this is covered by that run. The CI run is the remaining evidence.

## Coverage

- Files reviewed: `src/lib/store/redis.ts`, `src/lib/store/index.ts`, `src/lib/store/redis.test.ts`, `src/lib/store/index.test.ts`, `.github/workflows/ci.yml`, `compose.redis-test.yaml`, `package.json`, `package-lock.json`, `README.md`.
- Siblings compared: `src/lib/store/memory.ts`, `src/lib/store/memory.test.ts`, `src/lib/store/room-store.contract.ts`, `src/lib/store/types.ts`, `src/lib/game/server-only-boundary.test.ts`.
- Also read: design/M1.md (Store seam, Redis key layout, Environment, Modules); `@upstash/redis` 1.41.1 dist (`parseRecursive`, `HttpClient.request`, `EvalCommand`, `defaultSerializer`).
- Doc claims: every sentence in the implementer's Doc claims list was checked against the code it cites. All hold.
- Hygiene: no ticket ids or factory references in the diff or the commit message.
- REPO.md Review checklist:
  - "Every diff": the diff uses no Next.js API, adds no `"use client"` file, and reads no request data.
  - "Shared code": `next.config.ts` is unchanged.
  - "App UI": not touched.
- UI inspection did not run: the diff changes no UI.
- Not reviewed: the Redis-gated rows and the contract run against a live Redis. Docker is not reachable from this sandbox ("operation not permitted" on `/var/run/docker.sock`). The implementer's local run and the pending CI run are the evidence.
- LSP: not available.
