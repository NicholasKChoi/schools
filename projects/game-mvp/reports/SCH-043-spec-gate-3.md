# SCH-043 spec-readiness gate (report 3)

Read at origin/main 8f6681c, plus SCH-040's ticket for its end state. ticket-lint exited 0 with no errors or warnings.
Both Next.js docs and the Anthropic SDK could not be checked in code: `@anthropic-ai/sdk` is not installed, and the `maxDuration` doc shows the option is allowed in a route segment.

## Verdict: NEEDS_SPEC

## Gaps

1. **Correct as written (item 13), maxDuration vs retries (also item 15, item 16).**
   - What is wrong: Scope says `maxDuration = 150` "exceeds `DRAFT_TIMEOUT_MS` so the platform does not cut the call first", but the generator also sets `maxRetries: 1`. The SDK retries a timed-out request, and `timeout` bounds one attempt. A timeout followed by a retry can run about 240 s, which the platform cuts at 150 s, so the generator would not throw `draft_unavailable` and Anthropic would still bill the call. The route and criterion 94 only check `maxDuration > DRAFT_TIMEOUT_MS / 1000`, which passes while the real bound is broken.
   - Also unlisted: the project's Vercel plan honors `maxDuration` 150 (a Hobby-plan cap can be lower). This is an external-platform assumption missing from `Unverified assumptions`.
   - Proposed fix: bound the whole call, retries included, to `DRAFT_TIMEOUT_MS` (for example one abort signal passed to the SDK call, since a signal spans retries), and add a `claude.test.ts` criterion that a call whose first attempt times out and whose retry would run on still throws once `DRAFT_TIMEOUT_MS` has passed in total. Alternatively the owner picks `maxRetries: 0`, which changes the design. Add the plan limit to `Unverified assumptions`, or make it an ops note beside M3.5. Mark `owner` only if the design's `maxRetries: 1` must change.

2. **Testable criteria (item 2), the rate-limit boundary is self-contradictory (criterion 83).**
   - What is wrong: "At exactly `DRAFT_RATE_PER_HOUR` uncached calls ... the next call still reaches `generate`, and the following call throws". The design says `hitRate` returning more than 60 is `rate_limited`, so calls 1 to 60 reach `generate` and call 61 throws. Read literally, the criterion says the 61st call reaches `generate` and the 62nd throws. The criterion's stated purpose is to catch an off-by-one, and it asks for one.
   - Proposed fix (`mechanical`, wording): the `DRAFT_RATE_PER_HOUR`-th uncached call in one clock hour reaches `generate`, and the next call throws `rate_limited` with no `generate` call. The rest of the criterion stands.

3. **Testable criteria (item 2), a malformed counter must fail closed (item 16 hotspot with no test).**
   - What is wrong: the rate check is `count > DRAFT_RATE_PER_HOUR`. If `hitRate` returns a non-number (Upstash `eval` handing back a string, `null`, or `NaN`), the comparison is false and every call is allowed. This is the money-spending path the ticket calls its main risk. Criterion 84 covers only `hitRate` throwing.
   - Proposed fix: a criterion that a `hitRate` value that is not a positive integer gives `draft_unavailable` with no `generate` call. Put the check where the Redis store returns the count (`oneOf`-style, as `redis.ts` does for script results), and add a `draft-store.test.ts` row for it.

4. **Contracts (item 5) and testable criteria, who hashes and prefixes the cache key.**
   - What is wrong: the design and the ticket give `draft:v1:<sha256 hex of promptKey>` and `getDraft(key)`/`putDraft(key, ...)`. They never say whether `draftAnswers` passes the raw `promptKey`, the hex digest, or the full `draft:v1:` string, so the Redis store either hashes, prefixes, or does both. Criterion 87 ("the stored key is `draft:v1:` plus the SHA-256 hex") and the stub-client test depend on the answer, and the memory store must agree with the Redis store.
   - Proposed fix: state which layer owns the digest and which the prefix, for example `draftAnswers` passes `promptKey(prompt)` and each store builds its own key, and state which test (stub Redis, a recording store) observes the stored key.

5. **Testable criteria (item 2), the shared store suite cannot run as written against Redis (criterion 89).**
   - What is wrong: "one suite run against both implementations: an entry past `DRAFT_TTL_SECONDS` reads as `null`; `hitRate` ... starts again at 1 in the next clock hour". `createRedisDraftStore(redis)` takes no clock, and a real Redis server's expiry is not moved by a test clock, so these two rows can only run on the memory store. A stub client cannot model expiry either. The implementer must guess how the Redis half proves them, and the two stores' clock source is unstated.
   - Proposed fix: state that the Redis store takes its hour from `Date.now()` (or an optional `now` parameter, if the design's signature may grow one). Run the TTL-expiry row on the memory store only. On Redis, assert that the cache key's remaining TTL is positive and at most `DRAFT_TTL_SECONDS`, and that the counter key has a positive TTL of at most 3600 s after the first `hitRate`. Run the hour-rollover row against Redis by moving the system clock. Redis tests should use a fresh `clientKey` per test, because counters persist for an hour.

6. **Testable criteria (items 2 and 16), atomic counter expiry and the raw-address search (criteria 89, 93).** `mechanical`, wording only.
   - Criterion 89, "never leaving a counter key without an expiry when the call is interrupted between the two": a stub test cannot interrupt a call. Rewrite it to observable behavior: the counter increment and the 3600 s expiry go out as one `eval` call (the stub records exactly one call for the first `hitRate`, and its script carries both commands). Add that the Redis suite reads a positive TTL on the counter key after `hitRate`.
   - Criterion 93, "the raw address appears in no store key and no log line": name how it is observed. A run of `draftAnswers`, covering a success and a failure path, over a recording store or stub Redis client plus `console` spies, with an address the test chose, finds that address in none of the keys or logged arguments.

## Notes (non-blocking)

- Sanitize table (criterion 85): a form that normalizes to empty (such as `?!`) is not covered. The design drops an entry whose name is empty and drops a form whose `normalizeAnswer` repeats an earlier one. Say whether such a form is kept once, dropped, or the entry dropped, because `suggestEntry` can never target it. The cut to `ANSWER_MAX_LEN` should come before the repeat check, as in the design order, and a cut that leaves a trailing space should be re-trimmed.
- `getDraftDeps()` calls `getDraftStore()`, which throws `store_unavailable` in production without Redis env. That is a 503 `store_unavailable`, not `draft_unavailable`. The route test and Scope should say that `getDraftDeps()` runs inside the route's try so the error maps. Today only a mocked `getDraftDeps` returning `draft_unavailable` is tested.
- `x-forwarded-for` whose first value is empty after trimming (`", 1.2.3.4"`): say whether it falls through to `x-real-ip` or hashes `""`. All header-less callers share the `"unknown"` bucket, per the design.
- The Lua counter script is verified only by the optional `REDIS_TEST_*` suite. `Unverified assumptions` already lists the `eval` result type. Consider adding that the script's increment and expiry behave on real Redis, tested only where the suite can run.
- Any anonymous caller can overwrite the shared 30-day cache entry with `regenerate: true` (last write wins, per the design). That is accepted by the design; no change asked.
- SCH-041 also edits `src/lib/client/api.ts`, `api.test.ts`, and `SERVER_ONLY_MODULES`. The ticket already scopes around this.

## Items that passed

- **Grounded scope (1):** `parseBody`, `jsonResponse`, `errorResponse`, `guarded` (not exported today, so the ticket's "export it" is right), `readableAnswer`, `normalizeAnswer`, `STORE_TIMEOUT_MS`, `getRoomStore`'s env keys and `globalThis` flags, the client `request` and `ErrorBodySchema`, the README "Room store" section, and `store/index.test.ts` all exist as described. Zod is 4.x, so `z.toJSONSchema` is available.
- **Existing tests (2):** `errors.test.ts` is the only test that pins the full code set (`designStatus` and its count). `ErrorCode` readers elsewhere (`api.ts`, `api.test.ts`, the component tests) use it as a type or a lookup, and no `Record<ErrorCode, ...>` exists outside `errors.ts` and `errors.test.ts`. `store/index.test.ts` cleans only `schoolsMemoryRoomStore` and `schoolsReportedMissingStoreEnv`; if the memory draft store's `globalThis` key is new, that test's `SHARED_KEYS` must include it (the ticket lists `getDraftStore` rows in that file, so this is covered by its edit rule).
- **Open questions (3), invariants (4), contracts (5), dependencies and size (6, 370 LOC), diagram (7), decisions (8), On merge (9), docs (11):** README is in Scope, and the CONTEXT.md update is under On merge. No stale doc was found beyond README.
- **Risk (10):** `high` is right: the order of operations, cost-bearing behavior and concurrency count, and `criticalPaths` is empty.
- **Input validation (12):** zod is used for the nested draft output and the stored value.
- **No throwaway work (14), rule exceptions (17):** no overlap and no exception clauses added.
