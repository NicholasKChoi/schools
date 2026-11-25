# SCH-009 implementer report (12): Rework 1

- Ticket: SCH-009, the Upstash Redis room store and env-based store selection. This is the Rework 1 pass, and both Required fixes are ticked.
- Branch: `sch-009-upstash-redis-store`, base `origin/main`.
- Tip: `45e9ea0be297f81a3aa64d74b472c83b73e96fc7`. It adds one commit, "test: Share the created-room setup across the Redis store rows", on top of 3f7785a.
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-009-upstash-redis-store`
- Status: **needs_review**

## Checkout

- `checkout.sh task` reused the checkout at 3f7785a, and the tip did not change.
- The checkout has no `origin/sch-009-upstash-redis-store` ref, so the own-commit check was skipped, as common.md allows.

## Files touched

- `src/lib/store/redis.test.ts`:
  - Added `createdRoom(overrides: Partial<RoomDoc> = {})` inside the Redis-gated describe. It builds the store with `newStore()`, makes the doc with `makeDoc(newRoomId(), overrides)`, asserts that `createRoom` returns `"ok"`, and returns `{ store, roomId, doc }`. This matches the shape of `room-store.contract.ts:74-79`.
  - The three blocks now use it:
    - "gives every key of a room an expiry" calls `createdRoom({ expiresAt })`.
    - "keeps the room key's expiry through a swap" uses the returned `doc`.
    - The "returns the answer %s as the exact text stored" table calls `createdRoom()`.
- No production code changed. The ticket's checklist boxes are ticked.

## Tests run

- `npm run lint` and `npm run typecheck`: 0 issues.
- `npm test` with no Redis env: 15 files, **391 passed, 58 skipped**.
- Local run against the compose containers:
  - Commands: `npm run redis-test:up`, then `REDIS_TEST_URL=http://localhost:8079 REDIS_TEST_TOKEN=local-test-token npx vitest run src/lib/store/redis.test.ts`.
  - That run: **92 passed (92), 0 skipped**.
  - Full `npm test` with the same env: **449 passed (449), 0 skipped**.
  - Afterwards `redis-cli dbsize` was 0, so every key the run created was removed.
  - The Docker commands ran outside the sandbox because the sandbox denies `/var/run/docker.sock`.
- `npm run build` with all four store env names unset: passed. `fonts.googleapis.com` was allowed for the existing `next/font/google`.
- `git diff --exit-code origin/main...HEAD -- src/lib/store/types.ts src/lib/store/memory.ts`: clean.
- `git diff --stat origin/main`: the same 9 files as before, with no tool noise.
- No acceptance spec was added or edited.

## Pre-existing tests edited

None outside this branch. The only test changed is the branch's own `redis.test.ts`, as the review asked.

## Doc claims

None added or changed.

## Pinned outputs

None.

## Mutation checks

How the checks ran:
- **Scratch:** all checks ran in the `mutate-SCH-009` scratch at 45e9ea0, created with `checkout.sh scratch ... mutate-SCH-009 sch-009-upstash-redis-store sch-009-upstash-redis-store`. The task checkout was clean when I recorded it, so nothing needed copying.
- **Provisioning:** `npm ci --cache .npmcache`. There is no codegen and no acceptance setup.
- **Redis:** the breaks ran against the local compose Redis behind SRH.
- **Baseline:** the scratch run before any break was 92 passed.
- **Each break:** applied with `perl -0777 -pi` to `src/lib/store/redis.ts` and run with `vitest -t <test name>`. The file was then reset with `git checkout -- src/lib/store/redis.ts`, and `git diff --exit-code` printed "reset ok" for every break. No breaks stacked.

**Tree record (`tree-record.sh` on the task checkout):**
- Before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- **The two match.**

**Required fix 1: the timeout test's code assertion** (`redis.test.ts:173`, "rejects with store_unavailable once STORE_TIMEOUT_MS has passed, not before"):
- **T1:** at `redis.ts:141`, the timer rejects with `new GameError("internal", "timed out")`. The test failed at `redis.test.ts:173:41`: `expected 'internal' to be 'store_unavailable'`.
- **S3b (re-run):** at `redis.ts:150`, the wrapper throws `GameError("internal", …)`. The same test failed at the same line with the same message.

**Required fix 2: re-recorded breaks for the rows the helper changed.** These line numbers are after the edit.

"keeps the room key's expiry through a swap" (expiry assertion at `:289`, getRoom assertion at `:288`):

| Break | Change at `redis.ts` | Failure |
|---|---|---|
| R5a | swap script `DEL`s the key, then recreates it (`:49`) | `:289`, `expected -1 to be 1795654171760` |
| R5b | swap script `PERSIST`s the key (`:49`) | `:289`, `expected -1 to be <expiresAt>` |
| R5c | swap sets `PEXPIREAT` from `next.expiresAt` (`:49`, `:194`) | `:289`, `expected 1795654233232 to be 1795654173232` (+60 s) |
| R16 | swap writes `v` but not `doc` (`:49`) | `:288`, `getRoom` `expected {…} to deeply equal {…}` |

"gives every key of a room an expiry" (per-key expiry assertion at `:281`, key list at `:276`):

| Break | Expiry line removed (or other change) | Failure |
|---|---|---|
| R12a | room key, `:34` | `:281`, `[key, pexpiretime] toEqual [key, expiresAt]` |
| R12b | prompts, `:42` | `:281`, same assertion |
| R12c | players, `:59` | `:281`, same assertion |
| R12d | names, `:60` | `:281`, same assertion |
| R12e | answers, `:67` | `:281`, same assertion |
| R12f | closed marker, `:73` | `:281`, same assertion |
| R12g | reveal, `:79` | `:281`, same assertion |
| R15 | `closeRound` never sets the marker (`:72` removed) | `:276`, `expected [ …(6) ] to deeply equal [ …(7) ]` |

"returns the answer %s as the exact text stored":
- **R14a:** no mark in either read script, and `unmark` returns the value as given.
  - Rows `123`, `true`, `null`, `["a"]`, and `{"a":1}` failed at `:297` (`listAnswers`): `{ '42': 123 }`, `{ '42': true }`, `{ '42': null }`, `{ '42': ['a'] }`, and `{ '42': {a:1} }` against the text.
  - Row `s` failed at `:298` (`listAnsweredIds`): `expected [ 42 ] to deeply equal [ '42' ]`.
- **R14b:** `unmark` strips every leading `s`. Row `s` failed at `:297`: `expected { '42': '' } to deeply equal { '42': 's' }`.

**Not re-run, and why:**
- The other-type row (R10a-d) did not change.
- The stub tests, `index.test.ts`, and the contract-run breaks are unchanged from report 10.

**Stated choices:** none new in this pass. R5c is the "new expiry from `next`" alternative, and R14b is the "strip any `s`" alternative.

## Codegen, build, lint

- codegen: not set.
- build: passes.
- lint and typecheck: 0 issues.
- Every stage was reproduced.

## Invariant check

No production code changed, so the invariant checks in report 10 still hold:
- Room password gates the room: upheld.
- Prompts stay hidden until played: upheld.
- One server-side matching function: upheld.
- No answer shown before the reveal: not touched.

## Unverified assumptions added

None.

## Env names

`vercel env ls` was not run again. Report 10 already confirmed `KV_REST_API_URL` and `KV_REST_API_TOKEN`, and this pass changes no lookup.

## Out-of-scope findings

None new. The findings in report 10 still stand: the contract suite's insertion-order row is weak on Redis, and the build fetches Google Fonts.

## Processes

- The compose containers were stopped with `npm run redis-test:down`, and `docker ps` lists nothing.
- The scratch was removed with `checkout.sh remove`.
- No server is running.

## CI

Not run, because nothing was pushed. Merge still needs the CI log showing the Redis suite with zero skipped.
