# SCH-043 implementer report

- Ticket: SCH-043 "Draft answers server: POST /api/drafts, Claude generator, Redis cache and rate counter"
- Branch: `sch-043-draft-answers-server` (base `origin/main` 1ad9933, which contains SCH-040)
- Tip: `861b3699a88d69d690a449b7303b81b532a56925` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-043-draft-answers-server`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call.
- Status: **needs_review**

## Files touched

- `package.json`, `package-lock.json`: add `@anthropic-ai/sdk` ^1.14.0. The lockfile root `name` stays `schools`.
- `src/lib/game/limits.ts`: the six `DRAFT_*` constants, with the design's values.
- `src/lib/game/errors.ts`: `draft_unavailable` (503) and `rate_limited` (429).
- `src/lib/game/types.ts`: `DraftAnswersResponse`.
- `src/lib/game/schemas.ts`: `DraftAnswersRequestSchema`, `DraftAnswersRequest`, `DraftOutputSchema`.
- `src/lib/store/redis.ts`: exports `guarded` and `parseStored` (only the `export` keyword is added).
- `src/lib/store/draft-store.ts` (new): `DraftStore`, `createRedisDraftStore`, `createMemoryDraftStore`.
- `src/lib/store/index.ts`: `getDraftStore()`. Both stores now share one Redis client (`sharedRedis`), and the production throw and its log-once flag are shared (`throwIfProduction`).
- `src/lib/draft/draft.ts` (new): `draftAnswers`, `promptKey`, `clientKeyFromHeaders`, `DraftDeps`, `DraftGenerator`, plus the sanitize step.
- `src/lib/draft/claude.ts` (new): `createClaudeGenerator`, `DRAFT_MODEL`.
- `src/lib/draft/deps.ts` (new): `getDraftDeps()`.
- `src/app/api/drafts/route.ts` (new): `POST` and `maxDuration = 150`.
- `src/lib/client/api.ts`: the `draftAnswers(req)` wrapper, appended at the end of the file. `submitAnswer` is untouched.
- `README.md`: the "Room store" section now names the draft cache and rate counters, and there is a new "Answer drafting" section.
- Tests, new: `src/lib/draft/draft.test.ts`, `src/lib/draft/claude.test.ts`, `src/lib/draft/deps.test.ts`, `src/lib/store/draft-store.test.ts`, `src/app/api/drafts/route.test.ts`.
- Tests, edited: `src/lib/game/errors.test.ts`, `src/lib/client/api.test.ts`, `src/lib/store/index.test.ts`, `src/lib/game/server-only-boundary.test.ts`.

## Tests run

Full suite `npm test`: 42 files, 1422 passed, 63 skipped (the skips are the Redis-only suites, which need `REDIS_TEST_*`).

Per file, for the touched tests:

| file | passed | skipped | what it pins |
|---|---|---|---|
| `src/lib/draft/draft.test.ts` | 59 | 0 | See the list below this table. |
| `src/lib/draft/claude.test.ts` | 8 | 0 | The call shape: model, `max_tokens`, a format derived from `DraftOutputSchema`, `maxRetries` 1, a live signal, and the prompt only in the user turn. Parsed JSON is returned unvalidated. It throws on a refusal and on a `max_tokens` stop (even when the text parses), on no text block, and on an API error. A fake-timer SDK model shows one deadline: the generator rejects at `DRAFT_TIMEOUT_MS`, and the same, aborted signal covers the retry. |
| `src/lib/draft/deps.test.ts` | 4 | 0 | The key is read from `ANTHROPIC_API_KEY` only. An unset or empty key gives `null`, and a `NEXT_PUBLIC_` key is ignored. The store is looked up per call. |
| `src/lib/store/draft-store.test.ts` | 25 | 5 (the Redis run) | The shared contract on memory: round-trip, overwrite, 1/2/3 per client. Memory TTL boundary, hour rollover and copy. Stub Redis: the key is used verbatim, `SET ... EX DRAFT_TTL_SECONDS`, one `eval` holding `INCR` and the first-hit `EXPIRE 3600` on `draft-rate:<ck>:<hour>`, the hour following `Date.now()`, JSON returned as a string or already parsed, six corrupt shapes read as a miss, a corrupt value overwritten by the next draft, and failure or timeout giving `store_unavailable`. |
| `src/app/api/drafts/route.test.ts` | 16 | 0 | 200 with `no-store` and no auth. Six 400 rows plus the exact-max boundary. An omitted `regenerate` is false. 429, 503 `draft_unavailable`, and 503 `store_unavailable` from `getDraftDeps`. `maxDuration` is greater than the deadline. The raw address reaches no store argument or console call on success, on a throwing generator, or when rate-limited. |
| `src/lib/store/index.test.ts` | 11 | 0 | Existing rows are unchanged. New `getDraftStore` rows: one Redis client for both stores in either order, the store reused, the draft store on that client, a memory store shared across module reloads, and the production throw logged once together with the room store. |
| `src/lib/client/api.test.ts` | 51 | 0 | A new `draftAnswers` row (POST `/api/drafts`, body, no Authorization header, 2xx data) and the 429/503 error codes. |
| `src/lib/game/errors.test.ts` | 26 | 0 | The two new codes and their statuses. |
| `src/lib/game/server-only-boundary.test.ts` | 20 | 0 | The four new modules start with `import "server-only"`. |

What `draft.test.ts` pins:
- The six design limit values, in one table.
- `DRAFT_MAX_ENTRIES` <= `MAX_ACCEPTED_PER_PROMPT`.
- An empty `promptKey` gives `invalid_request` before any store or generator call, for both `regenerate` values. A digit-only prompt still drafts.
- On a miss the order is `getDraft`, `hitRate`, `generate`, `putDraft`. `putDraft` gets the sanitized answers.
- A hit is not counted and does not call the generator.
- Regenerate skips the read and overwrites the cache.
- The cache key is `draft:v1:` plus the SHA-256 hex of `promptKey`. Prompts that differ only in case, punctuation or spacing share a key; prompts that differ in a word do not.
- The 60th uncached call reaches the generator and the 61st is `rate_limited`. Another client is unaffected, and the same client is allowed again in the next hour.
- Fail-closed rows: a throw, 0, -1, 1.5, NaN, `"1"` and `null` from `hitRate`.
- Failure rows: `getDraft` and `putDraft` throwing, a null generator, a throwing generator, and bad output.
- 17 sanitize rows, plus the case where no entry survives.
- Six client-key rows.

No acceptance spec was added or edited, since no criterion names one.

## Pre-existing tests edited

- `src/lib/game/errors.test.ts`: `designStatus` gains `draft_unavailable: 503` and `rate_limited: 429`, so the count in the test name becomes 20. Allowed by the Scope rule "`errors.test.ts` (`designStatus` and its count) gets the two new codes".
- `src/lib/client/api.test.ts`:
  - A `draftAnswers` row in `calls`. It runs in both "request shape" and "responses".
  - A new `describe("draftAnswers errors")` block.
  - A `draftReq` fixture and an import.
  - No existing row or assertion changed. Allowed by Scope ("a `draftAnswers` row in its `calls` table").
- `src/lib/store/index.test.ts`:
  - `SHARED_KEYS` gains `schoolsMemoryDraftStore`.
  - `load()` also returns `getDraftStore`.
  - A nested `describe("getDraftStore")` with three tests.
  - No existing assertion changed. Allowed by Scope (the new `globalThis` key joins the cleanup list, and "`getDraftStore` rows in `src/lib/store/index.test.ts`").
- `src/lib/game/server-only-boundary.test.ts`: `SERVER_ONLY_MODULES` gains the four modules. Nothing was removed or reordered. Allowed by Scope.

## Doc claims

- `README.md`: "Rooms, the answer-draft cache, and the draft rate counters live in Upstash Redis."
  - Source: `src/lib/store/index.ts:getDraftStore`, which returns `createRedisDraftStore(sharedRedis(env))` when the store env is set.
- `README.md`: "The Redis tests of the room store and the draft store run only when `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are set".
  - Source: `src/lib/store/draft-store.test.ts`, `describe.skipIf(!testUrl || !testToken)`; the room store's suite in `redis.test.ts` is unchanged.
- `README.md` "Answer drafting": "`POST /api/drafts` has Claude draft a prompt's accepted answers."
  - Source: `src/app/api/drafts/route.ts:POST` calls `draftAnswers`, which calls `deps.generate` (`claude.ts`).
- "It needs `ANTHROPIC_API_KEY`, a server-only variable: never give it a `NEXT_PUBLIC_` name, which would ship it to the browser."
  - Source: `src/lib/draft/deps.ts:getDraftDeps` reads only `process.env.ANTHROPIC_API_KEY`. The second half is Next.js's documented inlining of `NEXT_PUBLIC_` variables.
- "Without it, the endpoint answers `draft_unavailable` (HTTP 503)."
  - Source: `deps.ts` gives `generate: null`, and `draft.ts:generateAnswers` throws `draft_unavailable` (`if (!generate) throw unavailable()`). The status is `errors.ts:ERROR_STATUS`.
  - Note: a cache hit is still served without a key. The sentence describes uncached drafting.
- "Drafts are cached by the prompt's normalized text, so a prompt drafted before is served from the cache, while the entry lasts, without calling Claude; a regenerate request skips the cache and replaces the entry."
  - Source: `draft.ts:draftAnswers`, which builds the key from `promptKey` (that is, `readableAnswer`), reads only when `!input.regenerate`, and calls `putDraft` after generating. The entry lifetime is `DRAFT_TTL_SECONDS`.
- "Calls that miss the cache are rate-limited per client address per clock hour (`rate_limited`, HTTP 429); the address is stored only as a hash."
  - Source: `draft.ts:countCall` (run only after a miss or on regenerate) and `draft-store.ts:hitRate` (`draft-rate:<clientKey>:<hour>`). `clientKeyFromHeaders` returns a SHA-256 hex.
- Code comments:
  - `limits.ts`:
    - "Draft requests the create form keeps in flight at once." This is the design's meaning; there is no reader yet.
    - "Entries kept from one draft; at most MAX_ACCEPTED_PER_PROMPT so a draft always fits a create request." Source: `draft.ts:sanitize` cap, plus the constants test.
    - "Uncached draft calls per client key per clock hour; cache hits are not counted." Source: `draft.ts:draftAnswers` returns on a hit before `countCall`.
    - "One deadline over the whole Claude call, retries included." Source: `claude.ts`, one `setTimeout` per generator call.
  - `draft-store.ts`:
    - The `DraftStore` docs match its methods.
    - "A draft is never cached empty, so an empty list is not a draft." Source: `draft.ts:generateAnswers` throws on zero entries before `putDraft`.
    - "One script, so a counter key never exists without its expiry." Source: `HIT_RATE` does `INCR`, then `EXPIRE` when the count is 1, in one `eval`.
    - "the rate window follows `Date.now()`" (Redis) and "expiry and rate window follow `now`" (memory).
  - `draft.ts`:
    - The `DraftGenerator` and `generate` docs.
    - "A hash of the client address from the proxy headers, so no raw address is stored."
    - "Null when the form is empty or has no matching key, since no player could ever match it." Source: `match.ts:buildAnswerIndex` skips empty `normalizeAnswer` keys.
    - The `draftAnswers` doc ("A failed cache read or write never fails the call; a failed rate counter does"). Source: `readCache` and the `putDraft` catch versus `countCall`.
  - `claude.ts`: "One `DRAFT_TIMEOUT_MS` deadline, set when the call starts, covers the first attempt, the SDK's wait before its retry, and the retry, because the SDK checks the same signal at each step." Verified against `node_modules/@anthropic-ai/sdk/client.js` 1.14.0:
    - `makeRequest` throws `APIUserAbortError` when `options.signal?.aborted`, both before fetch and after a failed fetch.
    - `fetchWithTimeout` links `options.signal` to each attempt's controller.
    - `retryRequest` calls `sleep(timeoutMillis, options.signal)`, which resolves early on abort, then `makeRequest` with the same `options`.
    - The generator also races its own deadline.
  - `deps.ts`: "Reads the store and the server-only `ANTHROPIC_API_KEY` on every call; no key gives a null generator."
  - `route.ts`: "Seconds, and a literal because Next reads it statically; above DRAFT_TIMEOUT_MS so the platform does not cut the Claude call before its own deadline does." Source: `node_modules/next/dist/docs/.../route-segment-config/maxDuration.md`. 150 s is greater than 120 s.
  - `index.ts`: "The draft cache and rate counter, on the room store's Redis client and with its fallbacks."

## Pinned outputs

None. The ticket pins only the design's literal limits. They are pinned once, in `draft.test.ts` "draft limits"; every other test reads the constants.

## How the SDK call shape and signal handling were confirmed

- The `claude-api` skill was not available in this session: there is no Skill tool, and `find /` turned up no `claude-api` skill directory. The call shape comes from the installed SDK instead.
- Installed `@anthropic-ai/sdk` **1.14.0**. Structured-output shape:
  - `resources/messages/messages.d.ts` (`MessageCreateParams.output_config?: OutputConfig`, `OutputConfig.format?: JSONOutputFormat` = `{ type: 'json_schema', schema }`, `StopReason` includes `'refusal'` and `'max_tokens'`).
  - `helpers/zod.js:zodOutputFormat`, whose `.schema` is the transformed `z.toJSONSchema(DraftOutputSchema)`.
  - `create` is used rather than `parse`, so the output stays unvalidated.
- Retry and signal handling: read in `client.js` `makeRequest`, `fetchWithTimeout`, `retryRequest`, and `internal/utils/sleep.js`, as summarised under Doc claims. `maxRetries: 1` is passed as a request option.
- Non-streaming with `max_tokens` 16384 stays under the SDK's 10-minute non-streaming guard.
- No real API call was made.

## Mutation checks

All checks ran in the `mutate-SCH-043` scratch, never in the task checkout.

**Protocol.** The scratch was created four times, because three rounds of test fixes changed the branch. Each time I:
1. ran `tree-record.sh` on the task checkout;
2. ran `checkout.sh scratch "$PROJECT_DIR" mutate-SCH-043 sch-043-draft-answers-server sch-043-draft-answers-server`;
3. provisioned with `npm ci --cache $TMPDIR/npm-cache` (no codegen, no acceptance setup);
4. ran the breaks through `/tmp/claude-1000/mutdriver.py`, which applies an exact-text replacement, runs the named test file(s) with the vitest JSON reporter, lists every failing test with its first failure line, then runs `git checkout -- <file>` and `git diff --exit-code` (every break printed `reset ok`);
5. ran `checkout.sh remove`.

The task tree was clean at every record, and every record printed the same output: an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. That held before and after the final scratch (tip 861b369) and at every intermediate record, so the records match.

**Final run.** Every break below was run on the final tip 861b369, and every one failed its target. There were no survivors.

**Tests rewritten after earlier rounds:**
- A clientKey "trimmed" row survived a no-trim break, because `Headers` already strips outer whitespace. The row now uses `"1.2.3.4 ,5.6.7.8"`, and the real-ip trim row became "x-real-ip without x-forwarded-for", which D56 kills.
- `expect(errorSpy.mock.calls[0]).toContain(cause)` passed with no log, so it became `toHaveBeenCalledWith(expect.any(String), cause)`, which S32 kills.
- Assertions no break could fail on their own check were deleted:
  - claude: `create` called once;
  - hit test: the generate count and the `inner.hitRate` count, which the log already covers;
  - differ-in-a-word: the second key comparison;
  - rate test: the final generate count;
  - hitRate fail rows: `putDraft` not called.
- The sanitize schema check now comes before the equality, and the clientKey assertions are ordered `not.toContain`, `toMatch(hex)`, `toBe`, so each assertion has its own killing break.
- The refusal and `max_tokens` rows use parseable text.

**Breaks** (file:symbol broken → test, row or assertion that failed on its own check). "Alt" marks a rejected alternative written as a working implementation.

draft.ts (tests in draft.test.ts unless noted):
- D01 `draftAnswers` empty-key check made `if (false)` → the 3 invalid_request rows fail on `toBeInstanceOf(GameError)`.
- D02 `getDraft` before the empty-key check → the 3 rows fail on `log toEqual([])`.
- D03 Alt: letters-only check → "drafts a prompt whose only letter or digit is one digit".
- D04 generate before `hitRate` → miss-order log; rate test: generate count after the loop.
- D05 `hitRate("x")` → miss order `hitRate calledWith(CLIENT)`.
- D06 `putDraft(answers.slice(1))` → miss order `putDraft` args.
- D07 hit returns `cached:false` → hit test `toEqual`; regenerate final `cached:true`; the case/punctuation/spacing rows.
- D08 hit calls generate → hit test log. In route.test (D08R): "treats an omitted regenerate as false" `toHaveBeenCalledTimes(1)`.
- D09 hit counted → hit test log.
- D10 regenerate reads the cache → regenerate test `toEqual`.
- D11 regenerate skips `putDraft` → regenerate log.
- D12 key not hashed → key test `getDraft calledWith`.
- D13 Alt: key from the raw trimmed prompt → the case, punctuation and spacing rows.
- D14 constant key → "differ in a word" `cached toBe(false)`.
- D57 `putDraft` under another key → key test `putDraft` key `toBe`.
- D15 `>=` (off by one low) → rate test (60th call limited).
- D16 `> +1` (off by one high) → rate test (61st not limited).
- D17 memory window never resets (`draft-store.ts:hitRate`) → rate test next-hour call; memory rollover test.
- D18 one counter for all clients → rate test client-b; contract "counts clients separately".
- D58 Alt: rate checked after generating → rate test generate count after the limited call.
- D19 `hitRate` throw swallowed → the "throws" row.
- D20 `count < 0` → zero row.
- D21 `count === 0` → negative row.
- D22 no `isInteger` check → fraction and NaN rows.
- D23 Alt: count coerced with `Number()` → numeric string row.
- D24 Alt: only number values checked → null row (and the numeric string row).
- D25 `getDraft` throw propagates → "treats a throwing getDraft as a miss".
- D26 `putDraft` throw propagates → "returns the answers when putDraft throws".
- D59 `putDraft` removed → "putDraft throws" `toHaveBeenCalledTimes(1)`.
- D27 null generator returns an entry → null generator test.
- D28 generator error rethrown raw → generator throws test; route 503 test.
- D29 output not validated → the 4 bad-output rows.
- D60 cache an empty result on failure → `putDraft` not called: null generator, generator throws, 4 bad-output rows, no-entry test.
- D30 zero-entry check removed → "no entry survives".

Sanitize rows (draft.ts `cleanForm`, `sanitize`):
- D31 `|` not replaced → pipe row, schema assertion.
- D32 `|` replaced by `""` → pipe row, equality.
- D33 no collapse → whitespace row.
- D34 no trim before the cut → "trims before the cut".
- D35 empty forms kept → "drops empty forms" is covered there and in "drops an entry with an empty name" through D40. Failing rows: ?! alias, ?! name, no-entry.
- D36 Alt: only literal-empty forms dropped → ?! alias and ?! name rows.
- D37 aliases always present → "omits aliases when none survive".
- D38 cut at +1 → cut row (schema assertion).
- D39 no trim after the cut → "trims a cut that would end in a space".
- D40 entry kept when the name is unusable → empty-key name row (the empty-name row as well).
- D41 unusable alias kept → ?! alias row.
- D42 no repeat check → all repeat rows.
- D43 Alt: repeats checked per entry only → the cross-entry repeat rows.
- D44 aliases not deduped → alias repeats own name, alias repeats an earlier entry's form, alias cap row.
- D45 Alt: repeat key from the uncut form → "equal only after the cut".
- D46 alias cap +1 → alias cap row (schema).
- D47 Alt: cap applied to the raw alias list → alias cap row (equality).
- D48 entry cap +1 → entry cap row.

Note on D35: "drops empty forms" (`""`, `"   "`) and "drops an entry with an empty name" fail under D35 and D40 on their equality. The run output lists the ?!/no-entry rows under D35 and the empty-key-name row under D40. The empty-forms row is also killed by D41 (an `""` alias kept).

clientKey (draft.ts `firstValue`, `clientKeyFromHeaders`):
- D49 last value used → first-of-several row.
- D50 no trim → "a trimmed first x-forwarded-for value".
- D51 Alt: first non-empty value used → "x-real-ip when the first x-forwarded-for value is empty".
- D52 `"unknown"` becomes `""` → both unknown rows.
- D56 x-real-ip fallback removed → both x-real-ip rows.
- D53 raw address returned → every row, on `not.toContain`.
- D54 base64 digest → every row, on `toMatch(hex)`.
- D55 salted hash → every row, on `toBe`.

limits.ts, one break per row:
- L01 to L06 change each `DRAFT_*` value → its own row.
- L02 also fails the `<= MAX_ACCEPTED_PER_PROMPT` comparison.

claude.ts (claude.test.ts):
- The call-shape test, on `toMatchObject`:
  - C01 model;
  - C02 `max_tokens`;
  - C03 Alt: hand-written schema;
  - C05 prompt not in the user turn.
- C04 prompt appended to the system prompt → `system not.toContain(PROMPT)`.
- C06 `maxRetries` 2 → `toBe(1)`.
- C07 no signal → `toBeInstanceOf(AbortSignal)`.
- C08 aborted before the call → `aborted toBe(false)`.
- C09 no apiKey → `Anthropic calledWith`.
- C10 raw text returned → `toEqual(drafted)`; the unvalidated test.
- C11 `DRAFT_MODEL` value changed → its test.
- C12 output validated → the unvalidated test.
- C13 refusal check removed → refusal row.
- C14 `max_tokens` check removed → `max_tokens` row.
- C15 Alt: return null when there is no text block → no-text row.
- C16 API error swallowed → `rejects.toBe(apiError)`.
- Deadline test:
  - C17 deadline at half → `attemptSignals toHaveLength(2)`.
  - C18 deadline 1 ms late → `settled toBeInstanceOf(Error)` at `DRAFT_TIMEOUT_MS`.
  - C19 Alt, the "fresh deadline per attempt" choice: own retry loop, `maxRetries` 0, a new controller and a `DRAFT_TIMEOUT_MS` timer per attempt → still pending at `DRAFT_TIMEOUT_MS`.
  - C20 Alt: overall deadline but a fresh signal per attempt → `attemptSignals[1] toBe(attemptSignals[0])`.
  - C21 rejects without aborting → `signal.aborted toBe(true)`.
  - C22 Alt, the "only the SDK's `timeout` option" choice: `{ timeout: DRAFT_TIMEOUT_MS }` and no race → `attemptSignals` length (a single, unsignalled attempt still running at 101 s) and the shape test's signal check.

draft-store.ts and redis.ts (draft-store.test.ts):
- S01 aliases dropped on read → contract round-trip.
- S02 absent returns `[]` → round-trip null check.
- S03 put only if absent → contract overwrite.
- S04 count +2 → contract 1/2/3.
- S05 `>=` expiry → TTL equal-time check.
- S06 no expiry → TTL null check.
- S07 hour shifted 1 ms → rollover "not before".
- S08 read not copied → copy test.
- S09 / S10 `getDraft` / `putDraft` prefix the key → the two "uses exactly the key" rows.
- S11 `SET` without `EX` → script regex.
- S12 TTL arg 3600 → putDraft args.
- S13 two eval calls → hitRate `toHaveBeenCalledTimes(1)`.
- S14 `EXPIRE` dropped → script regex.
- S15 `INCRBY` → script `toContain INCR`.
- S16 hour off by 1 ms → hitRate key.
- S17 hour fixed at the first call → next-hour key.
- S18 window arg 60 → args `[3600]`.
- S19 count +1 → `toBe(1)`.
- S20 no JSON parse → JSON string row.
- S21 always `JSON.parse` → parsed value row.
- S22 corrupt JSON returns an entry → corrupt JSON row.
- S23 no validation → wrong shape, object, both pipe rows, empty list row.
- S24 Alt: schema without the `|` refine → both pipe rows.
- S25 `.min(1)` dropped → empty list row.
- S26 Alt: `SET ... NX` → "lets the next successful draft overwrite a corrupt stored value".
- S27 `guarded` stops mapping errors → rejection and timeout rows.
- S28 `guarded` has no timeout → the 3 timeout rows.
- S29, S30, S31 each method moved outside `guarded` → that method's rejection and timeout rows.
- S32 `guarded` stops logging → rejection rows `toHaveBeenCalledWith(String, cause)`.
- S33 timeout 1 ms early → timeout rows "pending" before `STORE_TIMEOUT_MS`.

index.ts (index.test.ts):
- I01 a new client per store → both order rows: `Redis` called once.
- I02 draft store not reused → `toBe(store)`.
- I03 retries left on → `calledWith retry:false`.
- I04 draft store on another client → `client.eval` called once.
- I05 memory store built per call → memory round-trip.
- I06 memory store held in module scope → reload `toBe(store)`.
- I07 no production throw → production test.
- I08 log flag never set → logs once.

route.ts, schemas.ts and draft.ts (route.test.ts):
- R01 201 → status 200.
- R02 `Response.json` without `no-store` → `cache-control`.
- R03 requires an auth header → 200 test status.
- R20 answers only → body `toEqual`.
- R04 Alt: `regenerate` defaults to true → omitted-regenerate test; the 200 test's second send.
- R05 non-JSON tolerated → not-JSON row.
- R06 prompt optional → missing-prompt row.
- R07 blank prompt allowed and the empty-key check dropped → blank row.
- R08 max +1 → over-max row.
- R09 max -1 → exact-max row.
- R10 `regenerate` accepts anything → non-boolean row.
- R11 empty-key check moved after generate → no-letter row `generate not called`.
- R12 no rate check → 429 test.
- R13 `getDraftDeps()` outside the `try` → `store_unavailable` test.
- R14 `maxDuration` 120 → maxDuration test.
- R15 raw address as the client key → raw-address tests, store args.
- R16 store bypassed → `storeArgs.length > 0` precondition.
- R17 address logged on failure → the generator-throws and rate-limited log checks.
- R18 address logged on success → the success log check.
- R19 generator failure not logged → the failure test's log precondition.
- R21 error response without `no-store` → `expectError` `cache-control` on every error row.

deps.ts (deps.test.ts):
- P01 wrong key → `calledWith("server-key")`.
- P02 another generator → `generate toBe`.
- P03 empty key accepted → empty row.
- P04 Alt, the "never `NEXT_PUBLIC_`" choice: `NEXT_PUBLIC_ANTHROPIC_API_KEY` fallback → the unset and empty rows.
- P05 generator built eagerly → both rows, `not.toHaveBeenCalled`.
- P06 store cached → store-per-call test.

api.ts (api.test.ts):
- A01 path → shape row, url.
- A02 sends a session → shape row, Authorization.
- A03 drops `regenerate` → shape row, body.
- A04 returns answers only → responses row.
- A05 / A06 a code removed from errors.ts → api 429 / 503 row, the errors.ts count, and that code's row.

errors.ts (errors.test.ts):
- E01 `rate_limited` 400 → its row.
- E02 `draft_unavailable` 500 → its row.

Boundary (server-only-boundary.test.ts):
- B01 to B04 remove `import "server-only"` from draft.ts, claude.ts, deps.ts and draft-store.ts → that module's row.

**Not mutation-checked:** the Redis-only rows in `draft-store.test.ts` (the contract on Redis, and the TTL checks after `putDraft` and after the first `hitRate`). They did not run; see below.

## Codegen, build, lint

- `codegen`: not set.
- `npm run build`, run with `ANTHROPIC_API_KEY` unset (`env -u`): passes. `/api/drafts` is listed as dynamic.
- `npm run lint`: 0 problems.
- `npm run typecheck`: passes.
- `npm test`: 1422 passed, 63 skipped.
- `git status` was clean after build. The lockfile kept `"name": "schools"`, and no untouched files were reformatted.
- **Redis run (`REDIS_TEST_URL`/`REDIS_TEST_TOKEN`): not run.**
  - `docker compose -f compose.redis-test.yaml up` failed with "permission denied while trying to connect to the Docker daemon socket ... operation not permitted".
  - The sandbox blocks the Docker socket, and I did not bypass it because that socket controls the machine.
  - So these rows have only run as skipped: the Redis shared-suite rows, the TTL after `putDraft` (positive and at most `DRAFT_TTL_SECONDS`), and the counter TTL after the first `hitRate` (positive and at most 3600).
  - To run them: `npm run redis-test:up && REDIS_TEST_URL=http://localhost:8079 REDIS_TEST_TOKEN=local-test-token npx vitest run src/lib/store/draft-store.test.ts && npm run redis-test:down`.
- No acceptance spec was added or edited.
- Prerequisites: node v24.22.2. The repo declares no `engines` or `.nvmrc`.
- `npm` needed `--cache $TMPDIR/npm-cache`, because `~/.npm/_cacache` is read-only in the sandbox.

## Invariant check

- **One server-side matching function:** upheld. Sanitize dedupes with `normalizeAnswer` (`normalize.ts`), the same key `buildAnswerIndex` uses, on the server only. No client code compares answers. The client wrapper only sends a request.
- **Room password gates the room:** upheld. `/api/drafts` reads and writes no room. The draft store's keys (`draft:v1:*`, `draft-rate:*`) are separate from `room:{...}`.
- **Prompts stay hidden until played:** upheld. The endpoint returns a draft only to the caller who sent that prompt text, and it touches no room's prompt list.
- **No answer shown before the reveal:** not affected. There is no UI change.

## Unverified assumptions added to the ticket

- With `@anthropic-ai/sdk` 1.14.0, `messages.create` takes structured output as `output_config: { format: { type: "json_schema", schema } }`, with the schema from `zodOutputFormat(DraftOutputSchema).schema`. The API returns the JSON as the first `text` content block.
- Fake: `claude.test.ts` mocks the SDK default export, and `create` resolves `{ stop_reason, content: [{ type: "text", text }] }`.

The ticket's other assumptions (refusal and `max_tokens` detection, the signal across retries, the model id, `maxDuration`, the Upstash `GET`/`eval` return types, `x-forwarded-for`) were already listed. The signal-across-retries one is now confirmed by reading the installed SDK source (see "How the SDK call shape and signal handling were confirmed").

## Out-of-scope findings

- `src/lib/store/redis.ts:guarded` logs "Room store <method> failed:", so draft-store failures are logged as "Room store getDraft failed:" and so on. Changing the message was outside scope; a later ticket could pass a store label.
- `~/.npm/_cacache` is read-only inside the agent sandbox, so `npm ci` needs `--cache $TMPDIR/...`. This is a factory tooling note, not a repo bug.

## Status for the manager

`needs_review`. The only open item is the Redis-only draft-store rows, which could not run here because the sandbox blocks the Docker socket. The command to run them is above.
