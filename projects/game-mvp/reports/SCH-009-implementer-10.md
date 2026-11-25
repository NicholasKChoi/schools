# SCH-009 implementer report (10)

- Ticket: SCH-009, Add the Upstash Redis room store and env-based store selection
- Branch: `sch-009-upstash-redis-store`, base `origin/main` (1d0cc14)
- Tip: `3f7785a9b65330a68d8231418a10736500c3a16f` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-009-upstash-redis-store`
- Status: **needs_review**

## Files touched

- `package.json`: `@upstash/redis` ^1.41.1 in `dependencies`; scripts `redis-test:up` / `redis-test:down` (docker compose).
- `package-lock.json`: `@upstash/redis` 1.41.1 and its dependency `uncrypto` 0.1.3 (no other lockfile changes).
- `src/lib/store/redis.ts` (new): `createRedisRoomStore(redis)`. Key helpers, one Lua script per method through `redis.eval`, and a `guarded` wrapper (Promise.race timeout, `console.error` plus `GameError("store_unavailable")`, GameError pass-through).
- `src/lib/store/index.ts` (new): `getRoomStore()`. Env lookup, lazy client with `retry: false`, production throws with one `console.error`, and a memory store kept on `globalThis` with one `console.warn`.
- `src/lib/store/redis.test.ts` (new): stub-client tests (always run), a `server-only` first-statement test, and the Redis-gated contract run plus Redis-only rows.
- `src/lib/store/index.test.ts` (new): env table with `vi.stubEnv`, `vi.mock("@upstash/redis")`, and `vi.resetModules`.
- `compose.redis-test.yaml` (new): `redis:7.4.2-alpine` plus `hiett/serverless-redis-http:0.0.10` on port 8079 with token `local-test-token`, both with health checks.
- `.github/workflows/ci.yml`: the same two images as service containers of job `ci`, with health checks; the test step gets `REDIS_TEST_URL` / `REDIS_TEST_TOKEN`. Other steps and triggers are unchanged.
- `README.md`: new "Room store" subsection under Development.
- Ticket file: Unverified assumptions gained one implementer note (see below).

## Design choices (implementer's per ticket)

- **Every method is one `eval`.** Reads go through scripts too, so the stub needs only `eval`, and free text can be marked (see the next point).
- **Free text is marked.** By default the client JSON-parses string results and each string in an array result, so an answer `"123"` would come back as a number and `'["a"]'` as an array. `listAnswers` and `listAnsweredIds` use scripts that prefix each element with `s`, which makes it invalid JSON so the client leaves it alone, and the store strips the prefix. JSON documents (doc, prompt, player, reveal) are read whether they arrive as a string or already parsed.
- **Expiry.** `createRoom` sets `PEXPIREAT` on the room and prompts keys. The other scripts call `expire_new`, which sets `PEXPIREAT expiresAt` only when `PTTL == -1`: a newly created key gets the expiry and an existing key keeps the room's. A past value deletes the key at once.
- **Timeout uses `Promise.race`, not the client `signal`.** In 1.41.1, `HttpClient.request` turns an aborted non-function signal into a 200 response with `result: null`, so the call would resolve with null instead of rejecting.
- **Script results are checked.** A status that is not in the method's allowed set throws inside the wrapper, so it becomes `store_unavailable`.

## Tests run

- `npm test` (no Redis env): 15 files, **391 passed, 58 skipped** (the 58 are the Redis-gated rows).
- **Local run against the compose containers**, from the task checkout:
  - Command: `npm run redis-test:up`, then `REDIS_TEST_URL=http://localhost:8079 REDIS_TEST_TOKEN=local-test-token npx vitest run src/lib/store/redis.test.ts`
  - Result: **92 passed (92), 0 skipped**.
  - Full suite with the same env: 449 passed, 0 skipped (at the commit before the last 1-test addition; the final redis file run is the 92 above).
  - Afterwards `redis-cli dbsize` was 0: the run removed every key it created.
- With only `KV_REST_API_URL` and `KV_REST_API_TOKEN` set (pointing at the proxy): 33 passed, 58 skipped. The Redis rows stay skipped.
- CI: not run by me (no push). The workflow now starts both service containers and sets the two test names. The merge criterion still needs the CI log showing the Redis suite with zero skipped.

Invariants the tests encode:
- The keys of every method carry the literal `{roomId}` tag and a decimal round index.
- Each method makes one client call.
- `swapRoom` with a bad `next.version` throws a plain Error and makes no call.
- Failures become `store_unavailable`: logged once with the cause, no retry, an inner GameError passed through unlogged, and the timeout is exactly `STORE_TIMEOUT_MS`.
- An unexpected script result becomes `store_unavailable`.
- `listPlayers` is ordered by joinedAt, then playerId, whatever order the hash returns.
- Stored JSON is read in either client form.
- Both modules start with `import "server-only"`.
- Against Redis:
  - the full contract suite passes;
  - `createRoom` over a string key returns `id_taken` and leaves its type and value unchanged;
  - all 7 keys of a room have `PEXPIRETIME == expiresAt`;
  - a swap keeps the room key's `PEXPIRETIME`;
  - answer text that is valid JSON round-trips exactly.
- `getRoomStore`:
  - the env table (KV names, UPSTASH fallback, half-configured pairs);
  - the client is built once with `{url, token, retry: false}`, and the store is backed by it;
  - production without env throws `store_unavailable` on 3 of 3 calls with `console.error` once;
  - the dev memory store round-trips, warns once, and is the same object after a module reset;
  - importing the module constructs and logs nothing.

No acceptance spec was added or edited (`acceptanceHarness` is empty).

## Pre-existing tests edited

None.

## Doc claims

- README:
  - "The app reads the REST URL and token from `KV_REST_API_URL` and `KV_REST_API_TOKEN` (the names the Vercel Marketplace integration sets), or else from `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`." Source: `index.ts:storeEnv`. The integration names are confirmed by `vercel env ls --project schools`, which lists `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
  - "Without a URL and token, local dev and tests keep rooms in memory, lost when the process stops." Source: `index.ts:getRoomStore` (memory branch, `createMemoryRoomStore`).
  - "In a production deployment without them, every room store call fails with `store_unavailable` (HTTP 503) until the Upstash integration is installed." Source: `index.ts:getRoomStore` (production branch) and `errors.ts:ERROR_STATUS.store_unavailable = 503`.
  - "The Redis store tests run only when `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are set; they never read the store variables above." Source: `redis.test.ts` (`describe.skipIf(!testUrl || !testToken)`; no other env read) and the KV-only run above.
  - The commands block uses `package.json` scripts and the values in `compose.redis-test.yaml`.
- `redis.ts`:
  - "Sets the expiry only on a key that has none, so a key that already exists keeps the room's." Source: `EXPIRE_NEW` (`PTTL == -1` check).
  - "By default the client JSON-parses the strings it returns (an answer "123" comes back as a number), so free text is read with a leading mark that makes it invalid JSON." Source: `@upstash/redis` 1.41.1 `parseResponse`/`parseRecursive`, and the R14a break below, which returns `{ '42': 123 }`.
  - "Stored JSON comes back parsed or as a string, depending on the client's deserialization." Source: `parseStored`, and the `automaticDeserialization` switch in `Command`.
  - "A `RoomStore` on Upstash Redis. Each method is one Lua script, so each is atomic." Source: every method calls `run` (`redis.eval`) exactly once; the key-table test asserts one call.
- `index.ts`:
  - The globalThis comment: `shared.schoolsMemoryRoomStore` / `schoolsReportedMissingStoreEnv`.
  - "Retries off: a retried script whose first attempt landed reports a misleading result." Source: design rationale; `retry: false` maps to `attempts: 0` in `HttpClient`.
  - The `getRoomStore` doc matches its branches.
- `ci.yml` comment: "Same images as compose.redis-test.yaml; the job waits for both health checks before its steps." The image tags are identical, and GitHub Actions waits for service health checks.
- `compose.redis-test.yaml` header: start and stop commands and the env values, matching `package.json`.

## Pinned outputs

None.

## Mutation checks

All checks ran in the `mutate-SCH-009` scratch, created with `checkout.sh scratch ... mutate-SCH-009 sch-009-upstash-redis-store sch-009-upstash-redis-store`.
- Provisioning: `npm ci` (with a temp npm cache, because `~/.npm/_cacache` is read-only in the sandbox). There is no codegen and no acceptance setup.
- The Redis breaks ran against the local compose Redis through SRH.
- Each break was applied with `perl`, the test file was run with `-t <filter>`, and the file was reset with `git checkout -- <file>` followed by `git diff --exit-code`. All 72 breaks were reset ("reset ok"), and none stacked.

Tree record:
- First pass: I edited tests in the task checkout during it and synced each edit into the scratch with a commit. That pass is superseded.
- Final record: committed, then took `tree-record.sh` → empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- Removed the old scratch, created a fresh scratch at b0740f7, ran `npm ci`, ran all 72 breaks, and removed the scratch.
- `tree-record.sh` after → empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. **Identical.**
- After the record I made one comment-only edit to `redis.ts` (the "By default the client JSON-parses…" line) and amended the commit (tip 3f7785a). No code or test changed.

Each entry gives the break, the test and row it failed, and the assertion that failed.

Stub tests (`redis.test.ts`, "with a stub client"):
- S1 `roomKey` without the tag: all 12 "passes the room's tagged keys" rows failed on `expected ['room:k3m7pq2xya',…] to deeply equal ['room:{k3m7pq2xya}',…]`.
- S1b round index zero-padded: the submitAnswer, listAnswers, and closeRound rows failed on the keys `toEqual` (`closed:00`, `answers:00`, `closed:07`).
- S1c round index in hex: the listAnsweredIds (`answers:c`), putReveal (`reveal:31`), and getReveal (`reveal:a`) rows failed on the keys `toEqual`.
- S2d `swapRoom` reads `v` in a separate call before the script: the swapRoom key row failed on `called 1 times, but got 2 times`.
- S2a version check removed (the script is sent on a bad `next.version`): both "swapRoom with next.version …" rows failed on `expected true to be an instance of Error`.
- S2b the call is sent before the plain Error is thrown: both rows failed on `expected "vi.fn()" to not be called at all`.
- S2c the bad version throws `GameError("internal")`: both rows failed on `to not be an instance of GameError`. This is the "mapped to a GameError" alternative.
- S3a rejection passed through unwrapped: all 12 "turns a client rejection into store_unavailable" rows failed on `Error: connection reset to be an instance of GameError`.
- S3b wrapped with code `internal`: 12 rows failed on `expected 'internal' to be 'store_unavailable'`.
- S3c `console.error` removed: 12 rows failed on `"error" to be called 1 times, but got 0`.
- S3d logged without the cause: 12 rows failed on `expected ['Room store … failed:'] to include Error: connection reset`.
- S3e one retry on failure: 12 rows failed on `called 1 times, but got 2 times`.
- S4a pass-through removed, so every error is rewrapped as `store_unavailable`: "passes a GameError from inside…" failed on `expected GameError: The room store is unavailable… to be GameError: inner failure`.
- S4b log moved before the pass-through: the same test failed on `"error" to not be called at all, but … 1 times`.
- S5a no timeout in the race: "rejects with store_unavailable once STORE_TIMEOUT_MS…" failed on `expected 'pending' to be an instance of GameError`.
- S5b timeout at `STORE_TIMEOUT_MS + 1`: same test, same assertion.
- S5c timeout at `STORE_TIMEOUT_MS - 1`: same test, failed on `expected GameError… to be 'pending'` (the "not before" check).
- S7 `oneOf` does not check the result: "turns an unexpected script result…" failed on `expected undefined to be 'store_unavailable'`.
- S8a stored string not parsed: the "JSON string" row failed on `expected '{"roomId":…' to deeply equal {…}`.
- S8b always `JSON.parse` (the alternative of assuming deserialization is off): the "already parsed object" row failed on `expected GameError… to deeply equal {…}`.
- R13 no sort: the stub "lists players by joinedAt, then playerId, whatever order…" test failed on `['aaa','ccc','bbb'] to deeply equal ['bbb','ccc','aaa']`.
- R13b sort by joinedAt only: the same stub test failed on `['ccc','bbb','aaa']`.
- R13c sort by playerId only: the same stub test failed on `['aaa','bbb','ccc']`.
- SO1 `import "server-only"` removed from `redis.ts`, and SO2 moved below the next import: the `redis.ts starts with import "server-only"` row failed on `expected 'import type { Redis }…' to match /^import…server-only/`.
- SO3 removed from `index.ts`, and SO4 moved below the next import: the `index.ts` row failed the same way (`expected 'import { Redis }…'`).

`index.test.ts`:
- I1a production without env returns the memory store: the production test failed on `expected undefined to be an instance of GameError`.
- I1b production throws a plain Error: the production test failed on `expected Error… to be an instance of GameError`.
- I1c production throws `GameError("internal")`: the production test failed on `expected 'internal' to be 'store_unavailable'`.
- I2 `console.error` on every call: the production test failed on `"error" to be called 1 times, but got 3 times`.
- I3a memory singleton in module scope instead of `globalThis`: the dev test failed on the `toBe(store)` after the module reset.
- I3b a fresh memory store on each call: the dev test failed on `expected null to deeply equal {roomId…}` (the round trip).
- I3c `console.warn` on every call: the dev test failed on the first `"warn" to be called 1 times, but got 2`.
- I3d warn once per module load, not per process: the dev test failed on the second warn count after the reload (`got 2`).
- I4 client built without `retry: false` (the client default): both "builds one client…" rows failed on `toHaveBeenCalledWith({url, token, retry:false})`.
- I5 UPSTASH URL fallback ignored: the UPSTASH row failed on `Redis to be called 1 times, but got 0`.
- I6a a URL without a token counts as present: "treats a URL without a token…" failed on `expected function to throw`.
- I6b a token without a URL counts as present: "treats a token without a URL…" failed the same way.
- I7a store and client rebuilt on each call: both rows failed on `toBe(store)`.
- I7b client rebuilt on each call while the store is kept: both rows failed on `Redis called 1 times, but got 2`.
- I7c the store is a memory store, not backed by the client: both rows failed on `client.eval called 1 times, but got 0`.
- I8a a client is created at import: "does nothing on import" failed on `Redis to not be called`.
- I8b `getRoomStore()` is called at import: the same test failed on `"error" to not be called`.

Redis scripts, run against the local Redis behind SRH:
- R1 `addPlayer` checks name_taken before room_full: contract "returns room_full before name_taken".
- R2 checks id_taken before name_taken: contract "returns name_taken before id_taken".
- R3 writes the name before the id_taken check: contract "returns id_taken for a used playerId and leaves the new nameKey free".
- R4 `swapRoom` writes without the version compare (only checks existence): contract "returns false… behind" and "…ahead", plus "exactly one of two concurrent swaps".
- R5a swap DELs and recreates the hash: Redis-only "keeps the room key's expiry through a swap", `expected -1 to be <expiresAt>`.
- R5b swap PERSISTs the key: same test and assertion.
- R5c swap sets the expiry from `next.expiresAt`: the same test (`expected <+60s> to be <expiresAt>`) and contract "keeps the room's expiry when next.expiresAt differs".
- R6 `putReveal` uses SET without NX: contract "keeps the first reveal of a round" and "one stored reveal to two concurrent writers".
- R7 `submitAnswer` ignores the close marker: contract "refuses answers after closeRound".
- R8 HSET instead of HSETNX (overwrite): contract "keeps the first answer…" and "exactly one of two concurrent submits".
- R9 `createRoom` without the EXISTS check (overwrites a live room): contract "returns id_taken for a live id…", "exactly one of two concurrent creates", and the Redis-only other-type row.
- R10a checks only `TYPE == hash`: Redis-only "returns id_taken over a key of another type…", `expected GameError… to be 'id_taken'` (WRONGTYPE).
- R10b TYPE check plus DEL (overwrites the other type): the same row, `expected 'ok' to be 'id_taken'`.
- R10c DELs the other type and reports id_taken: the same row, `expected 'none' to be 'string'`.
- R10d rewrites the string value and reports id_taken: the same row, `expected 'replaced' to be 'legacy-value'`.
- R11a a past expiresAt does not remove the room key (PEXPIREAT only when in the future): contract "treats a room created with a past expiresAt as gone", `expected {…} to be null`.
- R11b the same guard in `expire_new`: contract "lets a past-expiry room id be created again with no old data", `expected [Array(1)] to deeply equal []`.
- Created keys left without an expiry, each failing Redis-only "gives every key of a room an expiry" on `[key, -1] toEqual [key, expiresAt]`:
  - R12a room key (contract expiry rows fail too)
  - R12b prompts
  - R12c players
  - R12d names
  - R12e answers
  - R12f closed
  - R12g reveal
- R13 `listPlayers` unsorted: also contract "lists players with an equal joinedAt by playerId". The stub row above is the deterministic check.
- R14a no mark, text read as the client returns it: Redis-only "returns the answer %s as the exact text stored". Rows 123, true, null, `["a"]`, `{"a":1}` failed on the `listAnswers` toEqual (`{ '42': 123 }` and so on). Row `s` failed on `listAnsweredIds` (`[42]`).
- R14b strips every leading `s`: row `s` failed on `{ '42': '' }`.
- R15 closeRound never creates the marker: Redis-only expiry row (6 keys vs 7) and contract "refuses answers after closeRound".
- R16 swap writes `v` but not `doc`: the Redis-only swap row (`getRoom toEqual next`) and contract swap rows.

Stated choices and the alternatives substituted:
- The `{roomId}` tag versus no tag: S1.
- Decimal round index versus another form: S1b, S1c.
- A plain Error versus a GameError on a bad version: S2c.
- Wrap versus pass through, and rewrap everything: S3a, S4a.
- The timeout bound: S5b, S5c.
- The globalThis singleton versus module scope: I3a.
- `retry: false` versus the client default: I4.
- Sort by joinedAt then playerId versus each key alone: R13b, R13c.

Notes on the trimmed and checked assertions:
- I deleted four redundant `expect(Redis).not.toHaveBeenCalled()` checks and one repeated `toBe(store)` from `index.test.ts`, because no break could fail them on their own.
- I moved the env-present rows to `NODE_ENV=development` so that a missed env fails an assertion instead of throwing.
- I removed a `DEL` of the prompts key from the `createRoom` script, because no test could fail without it.
- The remaining setup checks are preconditions that assert the data condition first: the `"ok"` results in the Redis-only rows and in the dev memory round-trip.

Finding from this work: under real Redis the players hash uses the `hashtable` encoding, because a `PlayerRecord` JSON is over 64 bytes, so HVALS order is arbitrary. In this run the contract row "lists players by joinedAt, not insertion order" passed with no sort at all. That is why the stub sort test was added.

## Codegen, build, lint

- codegen: not set.
- `npm run build` with no store env: passes. It needs `fonts.googleapis.com`, which I allowed for the run, for the existing `next/font/google` in `layout.tsx`.
- `npm run lint` and `npm run typecheck`: 0 issues.
- `npm ci` from the updated lockfile: succeeded (fresh scratch install).
- `git diff --exit-code origin/main...HEAD -- src/lib/store/types.ts src/lib/store/memory.ts`: clean.
- `git diff --stat origin/main` lists only the 9 files above, with no tool noise.

## Env names (`vercel env ls`)

I ran it from the task checkout as `vercel env ls --project schools`; the checkout itself is not linked. The integration is installed and lists `KV_URL`, `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, and `REDIS_URL`. The REST pair the store needs is already the primary lookup, so there is no lookup change. `KV_URL` and `REDIS_URL` are TCP URLs, and the read-only token cannot run write scripts.

## Invariant check

- **Room password gates the room:** upheld. The store writes `passwordHash`, `hostTokenHash`, and `tokenHash` inside documents under server-only keys and decides no access.
- **Prompts stay hidden until played:** upheld. The prompts hash is read only through `getPrompt(roomId, index)` (one HGET).
- **One server-side matching function:** upheld. The store stores and returns answer text verbatim (no normalization or comparison), and the marked-read rows prove the text is exact.
- **No answer shown before the reveal:** not touched (no UI).

## Unverified assumptions added to the ticket

`listAnswers` and `listAnsweredIds` rely on `@upstash/redis` 1.41.1 `parseResponse` leaving strings that are not valid JSON unchanged.
- Fake: the stub tests return hand-made values.
- Real check: the Redis rows use the real client against SRH.

The note also records why the timeout is a `Promise.race`: in 1.41.1 an aborted signal resolves with null. So the ticket's `signal` assumption is not relied on.

## Out-of-scope findings

- The contract suite's "lists players by joinedAt, not insertion order" cannot fail an unsorted Redis store reliably, because hash order there is arbitrary (see above). A suite row with an equal-`joinedAt` pair in reverse playerId order, which already exists, is what catches it. This is a possible strengthening for the contract suite (SCH-006 territory, not edited).
- `npm run build` fetches Google Fonts at build time (`src/app/layout.tsx`, `next/font/google`), so offline or sandboxed builds fail. This is pre-existing.

## Processes

The compose containers were stopped with `npm run redis-test:down`; `docker ps` shows none running. No dev server was started.
