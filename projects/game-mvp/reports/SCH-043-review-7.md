# SCH-043 review 7

- Branch: `sch-043-draft-answers-server`, tip `861b3699a88d69d690a449b7303b81b532a56925`, base `origin/main` (1ad9933, which contains SCH-040)
- Mode: full review, first review of this ticket. Implementer report: `SCH-043-implementer-6.md`.
- Scratch: `worktrees/review-sch-043-draft-answers-server` (provisioned with `npm ci`)

## Verdict: APPROVE

There are no blocking findings. The manager should act on one thing before merge: the Redis-only rows in
`src/lib/store/draft-store.test.ts` have never run (see Notes 1). CI's `ci` job runs them, because it
sets `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` against the redis and serverless-redis-http services, and
`autoMerge.requireChecks` is true. A green `ci` run is therefore the first real run of those rows.

## Blocking findings

None.

## Spec gaps

None.

## Commands run (in the scratch)

- `npm run lint`: 0 problems.
- `npm run typecheck`: passes.
- `npx vitest run`: 42 files, 1422 passed, 63 skipped. The skips are the Redis-only suites, because `REDIS_TEST_*` is unset here.
- `env -u ANTHROPIC_API_KEY npm run build`: passes, and `/api/drafts` is listed as dynamic (ƒ).
- No acceptance, browser, or e2e tests (none were in scope, and there is no UI in the diff).

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Empty `promptKey` gives `invalid_request` before any store or generator call, for both `regenerate` values; a prompt with a letter or digit is unaffected | pass | `draft.ts:146-149` throws before `readCache` and `countCall`. `draft.test.ts` "rejects %j ..." rows (`???` false and true, ` - ! `) check `log toEqual([])`, and the recording store logs every method and `generate`. The "?7?" row covers the digit-only prompt. Breaks D01-D03. |
| 2 | A cache hit returns `cached: true` without `hitRate` or `generate` | pass | `draft.ts:152-155`. The hit test asserts `log toEqual(["getDraft"])`. Breaks D07-D09. |
| 3 | `regenerate` skips `getDraft`, counts, generates, overwrites, and the next read is a hit with the new value | pass | Regenerate test: log `["hitRate","generate","putDraft"]`, then `cached: true` with `fresh`. Breaks D10, D11. |
| 4 | Miss order is `hitRate`, then `generate`, then `putDraft` with the sanitized answers | pass | Miss-order test (full log order; `putDraft` args). Breaks D04-D06. |
| 5 | The 60th call reaches `generate` and the 61st is `rate_limited`; other clients are unaffected; the next hour resets | pass | `countCall` uses `count > DRAFT_RATE_PER_HOUR` (`draft.ts:104`). The rate test sets the clock 60 s before an hour boundary, makes 60 calls, checks the 61st is limited, checks client-b, then moves the clock +60 s. Breaks D15 (`>=`) and D16 (`> +1`) cover both off-by-one directions; D17 covers a window that never resets. |
| 6 | A throw, 0, negative, fraction, NaN, numeric string, or null from `hitRate` gives `draft_unavailable` with no `generate` | pass | `draft.ts:94-103`: a `typeof` number check, then `Number.isInteger`, then `< 1`. There is one table row per case, killed by D19-D24. The rows have no `putDraft` assertion, which the implementer deleted because no break could fail it alone. `putDraft` is unreachable without `generate`, so the criterion still holds. |
| 7 | A throwing `getDraft` is a miss; a throwing `putDraft` still returns; a null generator, a throwing generator, or bad output gives `draft_unavailable` and nothing is cached | pass | `readCache`, the `putDraft` catch, and `generateAnswers`. Rows in "draftAnswers failures". Breaks D25-D29 and D60. |
| 8 | Sanitize: one table with a row per rule, the no-entry case, and every entry passing `AcceptedAnswerSchema` | pass | `cleanForm` and `sanitize` (`draft.ts:48-83`) follow the design's order. The cut is trimmed again, empty `normalizeAnswer` keys are dropped, and the repeat check runs on the cut forms. The 17-row table checks the schema for each returned entry. Breaks D31-D48 include the rejected alternatives: literal-empty only, per-entry repeats, uncut key, and cap on the raw alias list. |
| 9 | `DRAFT_MAX_ENTRIES` <= `MAX_ACCEPTED_PER_PROMPT` | pass | `draft.test.ts` "keeps a drafted list within what a create request accepts". |
| 10 | Key `draft:v1:<sha256(promptKey)>`; case, punctuation, and spacing share a key and a different word does not; the Redis store uses the key verbatim | pass | `draft.ts:150`. "draftAnswers cache key" tests. The stub test "%s uses exactly the key it is given" covers both Redis methods (S09, S10). |
| 11 | A corrupt stored value is a miss, and the next draft overwrites it | pass | `parseDraft` with `z.array(AcceptedAnswerSchema).min(1)`: six corrupt rows, plus the overwrite test. `.min(1)` is stricter than the ticket's `z.array(...)`. It stops a stored `[]` being served as a truthy hit, which is consistent with "never cached empty". |
| 12 | Shared `DraftStore` suite on both stores; memory-only TTL and rollover; Redis-only TTL checks; the Redis run is recorded | pass (recorded as not run) | `runDraftStoreContract` runs on memory and, under `describe.skipIf`, on Redis. The memory TTL boundary and rollover tests pass. The Redis TTL tests read correctly: `ttl > 0` fails on a `SET` without `EX` (TTL -1). The implementer records that the Redis run could not run (Docker socket blocked), as the criterion allows. See Notes 1. |
| 13 | Stub Redis: TTL on the write, one `eval` with `INCR` and first-hit `EXPIRE 3600` on `draft-rate:<ck>:<hour>`, hour follows `Date.now()`, failure and timeout give `store_unavailable` | pass | Stub tests. Breaks S11-S19 and S27-S33. |
| 14 | `getDraftStore()`: one `Redis` construction for both stores, reused, memory outside production, throws in production | pass | `index.ts` `sharedRedis` and `throwIfProduction`. The `getDraftStore` rows cover both call orders. Breaks I01-I08. |
| 15 | Claude call shape, prompt in the user turn only, returns the parsed JSON, throws on refusal, `max_tokens`, and an API error; the record of how the SDK shape was confirmed | pass | `claude.ts`. I checked the installed `@anthropic-ai/sdk` 1.14.0 myself: `MessageCreateParams.output_config?: OutputConfig` exists, `helpers/zod` exports `zodOutputFormat`, and `client.js:912` passes `options.signal` to the retry `sleep`. The skill was unavailable, and the report records the SDK-source route. |
| 16 | One deadline over the retries | pass | `claude.ts:36-66`: one controller and one timer per generator call, plus a race. The fake-timer test models a hanging attempt plus a retry. Rejected alternatives: C19 (fresh deadline per attempt), C20 (fresh signal), C22 (SDK `timeout` only). |
| 17 | `getDraftDeps()`: a null generator without the key, a generator with it, never `NEXT_PUBLIC_` | pass | `deps.ts`. `deps.test.ts` rows, including the P04 alternative. |
| 18 | Client key rules | pass | `firstValue` and `clientKeyFromHeaders`. Six rows. Breaks D49-D56, including D51 (first non-empty value). |
| 19 | The raw address never leaves the route | pass | `route.test.ts` "the raw client address": a recording store plus spies on five `console` methods, on success, a throwing generator, and rate limiting. A precondition asserts that the store saw arguments. |
| 20 | Route statuses, bodies, `no-store`, no auth, and `getDraftDeps` throwing inside the `try`; `maxDuration` > 120 | pass | `route.ts` calls `getDraftDeps()` inside the `try`. `route.test.ts` rows. R13 moves it outside the `try`. |
| 21 | Client `draftAnswers(req)` | pass | `api.ts:145-149` with a null session. There is a `calls` row plus 429/503 rows. |
| 22 | `errors.test.ts` covers the two codes | pass | `designStatus` rows. Breaks E01, E02, A05, A06. |
| 23 | Server-only boundary lists the four modules | pass | `SERVER_ONLY_MODULES` gains four entries, appended. Breaks B01-B04. |
| 24 | No real API call or key; build passes without the key | pass | The SDK is mocked in `claude.test.ts`, `deps` mocks `./claude`, and the route mocks `deps`. I ran the build with `ANTHROPIC_API_KEY` unset and it passed. |
| 25 | README names the server-only key and the no-key behavior; "Room store" no longer implies rooms only | pass | `README.md` "Room store" first sentence, and the new "Answer drafting" section. See Notes 2 and 3. |
| 26 | Draft limits read from the constants; literals pinned once | pass | Only the "draft limits" table in `draft.test.ts` holds the literals. The 3600 in draft-store tests is the design's fixed window, not a draft limit. |
| 27 | Pre-existing tests keep their assertions; each edit is listed | pass | `errors.test.ts`, `api.test.ts`, `index.test.ts`, and `server-only-boundary.test.ts` are all additions. Each is allowed by a Scope rule, as the implementer report lists. No existing assertion changed. |
| 28 | lint, typecheck, test, and build pass | pass | All four passed in the scratch. |
| 29 | No INVARIANTS.md regressions | pass | See below. |

## Invariants

- **No answer shown before the reveal**: holds. No UI change; the endpoint reads no room.
- **One server-side matching function**: holds. Sanitize dedupes with `normalizeAnswer`, the same key `buildAnswerIndex` uses, in server-only `draft.ts`. The client wrapper only forwards the request.
- **Room password gates the room**: holds. `/api/drafts` reads and writes no room key (`draft:v1:*` and `draft-rate:*` only), and `getDraftStore` adds no room read.
- **Prompts stay hidden until played**: holds. A draft goes only to the caller who sent that prompt text, and nothing reads a room's prompt list.

## spec-checklist

- Contracts: `draftAnswers`, `promptKey`, `DraftDeps`, `DraftGenerator`, `DraftStore`, `createRedisDraftStore`, `createMemoryDraftStore`, `getDraftStore`, `getDraftDeps`, `createClaudeGenerator`, `DRAFT_MODEL`, `DraftAnswersRequestSchema`, `DraftOutputSchema`, `DraftAnswersResponse`, `draft_unavailable`, `rate_limited`, and the `DRAFT_*` limits all match `design/M3.md` exactly. `MAX_DRAFTS_PER_ROOM` is absent. CONTEXT.md Key surfaces gains these under the ticket's On merge.
- Scope: no UI and no `create-room-form.tsx` change. `submitAnswer` is untouched. No AI matching (drafting is in scope per PROJECT.md Decisions 2026-11-26).
- Open questions: none answered with an invented constant. The 3600 s window is the design's.
- Naming: fine. `DRAFT_CONCURRENCY` has no reader, but the ticket asks for it (the form ticket reads it).
- Game rules: no component change. The new route needs no password, by design: it reads no room.

## Bot reconciliation

There is no `reviewBot` block in REPO.md, so this section is skipped.

## Conventions (siblings compared)

- `draft-store.ts` follows `src/lib/store/redis.ts:141-160`: a `run` eval wrapper, one Lua script per method (`GET` is identical to `redis.ts:88`), `guarded` reused, and `parseStored` reused.
- `index.ts` keeps the `globalThis` memory-store pattern (`index.ts:15-18`) and the retry-off comment, moved into `sharedRedis`.
- `route.ts` follows `src/app/api/rooms/route.ts`: deps are fetched inside the `try`, plus `parseBody`, `jsonResponse`, and `errorResponse`.
- `route.test.ts` defines its own `send` and `expectError`, as `src/app/api/rooms/api.test.ts:72,89` do (those are file-local, not shared).
- `api.test.ts` adds a row to the `calls` table, per the exemplar.
- `draft.test.ts` uses one `setup()` builder for shared setup and `it.each` tables, matching the `service.test.ts` exemplar style.

## Non-blocking notes

1. **Redis-only rows never ran.** The Redis contract run and the two TTL tests in `draft-store.test.ts:229-260` have no mutation entry, because Docker is blocked in the sandbox, and this review could not run them either. By reading, each can fail: a `SET` without `EX` or a script without `EXPIRE` gives TTL -1, which fails `toBeGreaterThan(0)`. The stub tests kill the same code breaks (S11, S14). Strictly, the mutation-record rule makes an item with no entry blocking. I did not file it that way, because no rework in this environment could produce the entry and the ticket's criterion 12 accepts a recorded "could not run". The manager should treat a green `ci` run (which sets `REDIS_TEST_*`) as the gate for these rows.
2. `README.md:61`, "Without it, the endpoint answers `draft_unavailable` (HTTP 503).", is the ticket's prescribed content and true for uncached drafting. A cached prompt is still served (200) without a key, and an uncached call past the hourly rate gets 429 before the null-generator check. The implementer noted the first case. This is not material for a setup note.
3. The `README.md` "Room store" paragraph still says "every room store call fails with `store_unavailable`" in production without env. Draft calls now fail the same way (`getDraftStore` throws, and the route maps it to 503). That is incomplete but not false.
4. `redis.ts:150` `guarded` logs `Room store <method> failed:`, so draft-store failures log as "Room store getDraft failed:". `index.ts` `throwIfProduction` returns "The room store is not configured." to `/api/drafts` callers. The implementer flagged this as out of scope; a store label parameter on `guarded` would fix it. Candidate for BACKLOG.
5. `draft.ts:53` `.slice(0, ANSWER_MAX_LEN)` cuts by UTF-16 code unit, so a form with an astral character (emoji) at position 80 can be left with a lone surrogate. This is unlikely for drafted entry names, and the zod `max` uses the same length unit, so validation passes.
6. `createClaudeGenerator` builds a new `Anthropic` client on every `getDraftDeps()` call (once per request). This is harmless, but it could be memoized per key if the form's `DRAFT_CONCURRENCY` fan-out makes it matter.
7. `index.test.ts` nests `describe("getDraftStore")` inside `describe("getRoomStore")`, presumably to share its `beforeEach` and `errorSpy`. It reads slightly oddly but is not wrong.
8. `draft.test.ts:270` is missing a space in `"cuts a form to ANSWER_MAX_LEN",[entry(`. The linter allows it.

## UI inspection

Not run: the diff changes no browser-rendered UI.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD`:
  - README.md, package.json (lockfile: dependency entries only);
  - src/app/api/drafts/route.ts and its test;
  - src/lib/client/api.ts and its test;
  - src/lib/draft/{draft,claude,deps}.ts and their tests;
  - src/lib/game/{errors,limits,schemas,types}.ts, errors.test.ts, and server-only-boundary.test.ts;
  - src/lib/store/{draft-store,index,redis}.ts, draft-store.test.ts, and index.test.ts.
- Read against: `design/M3.md` (Service and HTTP, Store, Limits, Drafting behavior table); the installed SDK 1.14.0 (`messages.d.ts`, `helpers/zod.d.ts`, `client.js` retry and signal); `node_modules/next/dist/docs/.../route-segment-config/maxDuration.md`; `normalize.ts`; `match.ts:buildAnswerIndex`; `schemas.ts:AcceptedAnswerSchema`; and `.github/workflows/ci.yml` (the Redis services).
- REPO.md Review checklist:
  - Every diff: Next.js docs checked for `maxDuration`. There is no component that reads request data, so no Suspense concern. No `"use client"` file changed.
  - App UI: N/A.
  - Shared code: `next.config.ts` is untouched.
- LESSONS.md has no entries. There is no REVIEW.md, and no LSP tool was available.
- Not reviewed by running: the Redis-only rows (Notes 1).
