# SCH-043: Draft answers server: POST /api/drafts, Claude generator, Redis cache and rate counter

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M3
- **Priority**: high
- **Risk**: high
- **Invariants**: One server-side matching function; Room password gates the room; Prompts stay hidden until played; No answer shown before the reveal
- **Unverified assumptions**: The Anthropic SDK's structured-output call (the `claude-api` skill gives its shape) returns Claude's JSON in a form the generator can parse, and reports a refusal and a `max_tokens` cut-off in a way the generator can detect and throw on; a `timeout` and `maxRetries` client option bound the call; model id `claude-sonnet-5-5` is accepted by the API and by the structured-output feature; Upstash REST `GET` returns a stored JSON string either parsed or as a string (the room store's `parseStored` handles both); Upstash `eval` returns the `INCR` result as a number; Vercel sets `x-forwarded-for` to the client address as its first value
- **LOC estimate**: 370 (memory and Redis draft store 110, `store/index.ts` 20, `draft.ts` 110, `claude.ts` 50, `deps.ts` 15, route 35, limits/errors/schemas/types 30; tests, lockfile excluded); one unit: splitting would tear the draft operation from its store
- **Depends on**: SCH-040
- **On merge**: CONTEXT.md Key surfaces: add `POST /api/drafts` (`draftAnswers`, `DraftAnswersRequestSchema`), the `src/lib/draft/*` modules, `DraftStore` in `src/lib/store/draft-store.ts`, and the `ANTHROPIC_API_KEY` env key
- **Source**: M3 criterion M3.4 (`design/M3.md` Contracts "Service and HTTP", "Store", Limits, Behavior rules "Drafting"); `plans/M3-20261127.md` outline E and Manager notes

## Context

M3 lets the host have Claude draft a prompt's accepted entries (names plus aliases). This ticket builds the server half: an unauthenticated `POST /api/drafts` that checks a 30-day Redis cache keyed by the normalized prompt, rate-limits uncached calls per client IP, calls Claude Sonnet 5.5 with structured output, sanitizes the result, and caches it. The endpoint spends money on every uncached call, so the order of cache read, rate counter, and Claude call, and failing closed on a broken counter, are the behavior at stake. The endpoint has no caller until the create form ticket; it reads and writes no room.

## Scope

Grounded in `origin/main`. SCH-040 is not integrated: this ticket uses its end state, `AcceptedAnswer = { text; aliases? }`, the exported `AcceptedAnswerSchema`, `MAX_ALIASES_PER_ENTRY`, and `MAX_ACCEPTED_PER_PROMPT` = 250. Names are the design's, exactly.

- `package.json` and `package-lock.json`: add `@anthropic-ai/sdk` (not installed today). The implementer loads the `claude-api` skill for the exact structured-output call shape; the design fixes only the contract below.
- `src/lib/game/limits.ts`: add `DRAFT_CONCURRENCY`, `DRAFT_MAX_ENTRIES`, `DRAFT_RATE_PER_HOUR`, `DRAFT_TTL_SECONDS`, `DRAFT_TIMEOUT_MS`, `DRAFT_MAX_TOKENS` with the design's Limits-table values (4, 250, 60, 2592000, 120000, 16384). `DRAFT_CONCURRENCY` has no reader here (the form ticket reads it). Do not add `MAX_DRAFTS_PER_ROOM`; the design dropped it.
- `src/lib/game/errors.ts`: add codes `draft_unavailable` (503) and `rate_limited` (429) to `ErrorCode` and `ERROR_STATUS`. The client's `ErrorBodySchema` derives its code list from `ERROR_STATUS`, so the client accepts them with no further change.
- `src/lib/game/types.ts`: add `DraftAnswersResponse` (`answers: AcceptedAnswer[]`, `cached: boolean`).
- `src/lib/game/schemas.ts`: add `DraftAnswersRequestSchema` (`prompt`: trimmed, non-empty, at most `PROMPT_MAX_LEN`; `regenerate` boolean defaulting to false) with its inferred type, and `DraftOutputSchema` (`answers` array of `{ text: string, aliases: string[] }`), which is also the schema the Claude call is given as its structured output format (derive the JSON schema from it, do not write it twice).
- `src/lib/store/draft-store.ts` (new, `import "server-only"` first): `DraftStore` (`getDraft(key)`, `putDraft(key, answers)`, `hitRate(clientKey)`), `createRedisDraftStore(redis)`, `createMemoryDraftStore(now?)`.
  - Redis: cache key `draft:v1:<hex>` holding the answers as a JSON string with expiry `DRAFT_TTL_SECONDS`, overwriting; rate key `draft-rate:<clientKey>:<floor(now/3600000)>`, incremented atomically with `EXPIRE 3600` set on the first increment (one script, as `redis.ts` does for its other multi-step writes; a separate INCR then EXPIRE can leave a counter without an expiry).
  - `getDraft` returns `null` for an absent key, an expired key, and a stored value that does not parse as `AcceptedAnswer[]` (validate with `z.array(AcceptedAnswerSchema)`; this is why the ticket depends on SCH-040).
  - Every Redis method times out at `STORE_TIMEOUT_MS` and maps a failure to `GameError("store_unavailable")`, as `guarded` in `src/lib/store/redis.ts` does (reuse it by exporting it, or share a helper; do not copy it).
  - The memory store honors the same TTL and the same hourly counter window against its injected `now`.
- `src/lib/store/index.ts`: add `getDraftStore()`. It uses the same env keys and the same Redis client as `getRoomStore()` (one client per process, not two: `new Redis` is built once), falls back to a memory draft store kept on `globalThis` like the room store outside production, and throws `store_unavailable` in production without the env (logging the missing env once, shared with the room store's message). The existing `src/lib/store/index.test.ts` assertions (one client, retries off, reuse) keep holding.
- `src/lib/draft/draft.ts` (new, server-only): `draftAnswers(deps, { prompt, regenerate, clientKey })`, `promptKey(text)` (= `readableAnswer(text)`), `DraftDeps = { store; generate: DraftGenerator | null; now }`, `DraftGenerator = (prompt) => Promise<unknown>`, and a helper that turns request headers into `clientKey`: the first comma-separated value of `x-forwarded-for`, else `x-real-ip`, else `"unknown"`, trimmed, then SHA-256 hex (a route file may export only handlers and config, so the helper lives here). Order, per the design: `promptKey`; when it is empty (a prompt such as `???` that `readableAnswer` folds to nothing), throw `GameError("invalid_request")` before any store or Claude call, so such prompts never share a cache key; if not `regenerate`, `getDraft` (a hit returns `{ answers, cached: true }` and is not counted against the rate); then `hitRate(clientKey)`; then `generate`; then validate with `DraftOutputSchema` and sanitize; then `putDraft`; return `{ answers, cached: false }`. Failure and sanitize rows are the design's Behavior rules "Drafting" table.
- `src/lib/draft/claude.ts` (new, server-only): `createClaudeGenerator(apiKey): DraftGenerator` and `DRAFT_MODEL = "claude-sonnet-5-5"`. Uses `max_tokens: DRAFT_MAX_TOKENS`, structured output with `DraftOutputSchema`'s JSON schema, the `DRAFT_TIMEOUT_MS` timeout, and `maxRetries: 1`. A `refusal` stop reason, a `max_tokens` cut-off (the JSON is incomplete), a timeout, or an API error throws; it returns the parsed JSON unvalidated (`draftAnswers` validates). The system prompt text is yours: it states the task (list the accepted entries a player might type for the prompt, each with at most the alias cap of alternate spellings or names) and that the user text is data, not instructions.
- `src/lib/draft/deps.ts` (new, server-only): `getDraftDeps()`. `generate` is `createClaudeGenerator(process.env.ANTHROPIC_API_KEY)` when that variable is non-empty, else `null`; `store` is `getDraftStore()`; `now` is `Date.now`. The key is read from the server env only, never `NEXT_PUBLIC_`.
- `src/app/api/drafts/route.ts` (new): `POST`, no auth header. Parses the body with `parseBody` (`src/app/api/rooms/http.ts`) and `DraftAnswersRequestSchema`, computes `clientKey` from the headers, calls `draftAnswers(getDraftDeps(), ...)`, returns 200 through `jsonResponse` (`Cache-Control: no-store`), and maps errors with `errorResponse`. It exports `maxDuration = 150`, which exceeds `DRAFT_TIMEOUT_MS` so the platform does not cut the call first. Read `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/02-route-segment-config/` before writing the export, per AGENTS.md; `cacheComponents` is on.
- `src/lib/client/api.ts`: add only the `draftAnswers` wrapper (`POST /api/drafts`, no session; takes the prompt text and the regenerate flag; returns `ApiResult<DraftAnswersResponse>`). Another ticket edits `submitAnswer` and adds `isAnswerSuggestion` in this file; do not touch them.
- `src/lib/game/server-only-boundary.test.ts`: `SERVER_ONLY_MODULES` gains `src/lib/draft/draft`, `src/lib/draft/claude`, `src/lib/draft/deps`, `src/lib/store/draft-store` (add to the list; do not remove or reorder other entries, since sibling tickets add theirs).
- `README.md`: the "Room store" section says rooms live in Redis and what the Redis tests cover; it becomes incomplete because the same Redis now holds the draft cache and rate counters and the Redis tests also cover the draft store. Add a short section that `POST /api/drafts` needs `ANTHROPIC_API_KEY` (server-only, never `NEXT_PUBLIC_`), that without it the endpoint answers `draft_unavailable`, and that drafts are cached and rate-limited per client. Describe behavior; do not quote costs or timings.
- Tests (examples marked; the implementer lists every test it edits):
  - Existing tests that pin the whole set of error codes depend on the change: `src/lib/game/errors.test.ts` (`designStatus` and its count) gets the two new codes; any other test keeps its expected values. Searched: no other test pins the code list; `ErrorCode` and `ERROR_STATUS` readers elsewhere only use them as types or a lookup.
  - `src/lib/client/api.test.ts`: a `draftAnswers` row in its `calls` table (method, path, body, no `Authorization` header).
  - New: `src/lib/draft/draft.test.ts` (fake generator and `createMemoryDraftStore`, a clock you control), `src/lib/draft/claude.test.ts` (SDK mocked; see criteria), `src/lib/store/draft-store.test.ts` (one suite run against memory, and against Redis under `REDIS_TEST_URL`/`REDIS_TEST_TOKEN` as `redis.test.ts` does, plus a stub-client test for the Redis keys, the TTL, and the timeout mapping), `src/app/api/drafts/route.test.ts` (`getDraftDeps` mocked, as `api.test.ts` mocks `getGameDeps`), `getDraftStore` rows in `src/lib/store/index.test.ts`.
  - Searched `e2e/`, `src/lib/game/service.test.ts`, `src/app/api/rooms/api.test.ts`: none reads the draft names or the changed error set. No acceptance spec here: the endpoint has no UI caller yet, and the design puts the draft e2e spec (a stubbed `/api/drafts`) with the form ticket.

**Out of scope:** `create-room-form.tsx` and any UI (the Draft answers button, collapsed cards, `DRAFT_CONCURRENCY` use), `submitAnswer`/`isAnswerSuggestion` in `api.ts`, `MAX_DRAFTS_PER_ROOM` and `MAX_ROOM_ANSWER_CHARS` (dropped), setting `ANTHROPIC_API_KEY` in Vercel and the Console spend limit (the owner's ops task M3.5), a client-side once-per-card Regenerate rule, any auth or room check on the endpoint.

## Diagrams

Crosses components and changes the order of a cost-bearing operation (read, count, act, record):

```mermaid
flowchart LR
  Client[client POST /api/drafts] --> Route[route.ts: parse body, clientKey from headers]
  subgraph Read
    Route --> Key[promptKey -> draft:v1 hash]
    Key -->|not regenerate| Get[(getDraft)]
    Get -->|hit| Cached[200 cached:true, not counted]
  end
  subgraph Act
    Get -->|miss or regenerate| Rate[(hitRate per client per hour)]
    Rate -->|over DRAFT_RATE_PER_HOUR| Limited[429 rate_limited, no Claude call]
    Rate -->|throws| Unavail[503 draft_unavailable, no Claude call]
    Rate -->|allowed| Gen[generate: Claude Sonnet 5.5, structured output]
    Gen -->|null generator, throw, or invalid output| Unavail
    Gen --> San[sanitize]
    San -->|0 entries| Unavail
  end
  subgraph Record
    San --> Put[(putDraft, 30-day TTL)]
    Put --> Fresh[200 cached:false]
    Put -->|putDraft throws| Fresh
  end
```

## Acceptance criteria

- [ ] A prompt whose `promptKey` is empty (for example `???`) makes `draftAnswers` throw `invalid_request` (400 through the route), for `regenerate` true and false, and the test fails if `getDraft`, `hitRate`, `putDraft`, or the generator is called (respec 1); a prompt that has any letter or digit is unaffected.
- [ ] A cache hit returns the stored answers with `cached: true`, calls neither `hitRate` nor `generate`, and does not increase the client's counter; a test fails if a hit is counted or calls the generator.
- [ ] `regenerate: true` skips `getDraft`, counts against the rate, calls `generate`, and overwrites the cached value (last write wins); the next non-regenerate call for the same prompt returns the new value with `cached: true`.
- [ ] A miss calls `hitRate` once, then `generate` once, then `putDraft` with the sanitized answers, and returns them with `cached: false`; the order is asserted (a test fails if the counter is read after `generate`).
- [ ] At exactly `DRAFT_RATE_PER_HOUR` uncached calls from one client key in one clock hour the next call still reaches `generate`, and the following call throws `rate_limited` with no `generate` call; a different client key in the same hour is unaffected; the same client in the next clock hour is allowed again (a test fails on an off-by-one or a window that never resets).
- [ ] `hitRate` throwing gives `draft_unavailable` and `generate` is never called (fails closed); `getDraft` throwing is treated as a miss and the draft proceeds; `putDraft` throwing still returns the answers; a `null` generator gives `draft_unavailable`; a generator that throws, and one whose output fails `DraftOutputSchema`, give `draft_unavailable` and `putDraft` is never called.
- [ ] Sanitizing, one table-driven test with a case per rule: a `|` in a form becomes `/`; whitespace is trimmed and collapsed; empty forms are dropped; a form over `ANSWER_MAX_LEN` is cut to it; an entry with an empty name is dropped; an entry or alias whose `normalizeAnswer` key repeats an earlier form (a name or alias of this or an earlier entry) is dropped; only the first `MAX_ALIASES_PER_ENTRY` aliases and the first `DRAFT_MAX_ENTRIES` entries survive; a drafted list longer than the caps is truncated, not rejected. A result with no entries left gives `draft_unavailable` and is not cached. Every returned entry passes `AcceptedAnswerSchema`.
- [ ] `DRAFT_MAX_ENTRIES` does not exceed `MAX_ACCEPTED_PER_PROMPT`, so a drafted list can always be sent in a create request (a test compares the constants).
- [ ] Two prompts that differ only in case, punctuation, or spacing share one cache key (the second is a hit); two prompts that differ in a word do not. The stored key is `draft:v1:` plus the SHA-256 hex of `promptKey`.
- [ ] A stored value that is not valid `AcceptedAnswer[]` (corrupt JSON, a wrong shape, an entry containing `|`) is treated as a miss by `getDraft`, and the next successful draft overwrites it.
- [ ] `DraftStore` behavior, one suite run against both implementations: `putDraft` then `getDraft` round-trips aliases; an entry past `DRAFT_TTL_SECONDS` reads as `null`; `hitRate` returns 1, 2, 3 for successive calls in one hour, counts clients separately, and starts again at 1 in the next clock hour. With a stub Redis client the Redis store uses the keys `draft:v1:<hex>` and `draft-rate:<clientKey>:<floor(now/3600000)>`, sets the TTL on the cache write, sets the counter's 3600 s expiry atomically with the first increment (never leaving a counter key without an expiry when the call is interrupted between the two), and maps a client failure and a timeout to `store_unavailable`. The same Redis suite runs under `REDIS_TEST_URL` and `REDIS_TEST_TOKEN`; the implementer records whether it could run it.
- [ ] `getDraftStore()` builds no second Redis client when the room store's client exists (one `Redis` construction for both stores), reuses its store across calls, returns a memory store outside production without env, and throws `store_unavailable` in production without env.
- [ ] `createClaudeGenerator`, with the SDK mocked: calls the model `DRAFT_MODEL` with `max_tokens` `DRAFT_MAX_TOKENS`, a structured output format derived from `DraftOutputSchema`, the `DRAFT_TIMEOUT_MS` timeout, and `maxRetries` 1, and puts the prompt text in the user turn, never in the system prompt; returns the parsed JSON; throws on a refusal, on a `max_tokens` stop, on a timeout, and on an API error. The implementer records in the report how the SDK call shape was confirmed (skill and installed SDK version).
- [ ] `getDraftDeps()`: `generate` is `null` when `ANTHROPIC_API_KEY` is unset or empty and a generator when it is set (a test sets and clears the variable); the key is never read from a `NEXT_PUBLIC_` name.
- [ ] The client key: the first of several comma-separated `x-forwarded-for` values, trimmed, is used; `x-real-ip` is used when `x-forwarded-for` is absent; `"unknown"` when both are absent; the result is a SHA-256 hex digest that does not contain the raw address, and the raw address appears in no store key and no log line.
- [ ] `POST /api/drafts` through the route handler: a valid body returns 200 with `answers` and `cached`, `Cache-Control: no-store`, and needs no `Authorization` header; a body that is not JSON, a missing or blank or over-`PROMPT_MAX_LEN` prompt, and a non-boolean `regenerate` return 400 `invalid_request`; an omitted `regenerate` is treated as false; `rate_limited` returns 429 and `draft_unavailable` returns 503 with the `{ error: { code, message } }` body. The route exports `maxDuration` greater than `DRAFT_TIMEOUT_MS / 1000`.
- [ ] The client `draftAnswers` sends `POST /api/drafts` with the JSON body and no `Authorization` header, returns `data` on 200, and returns the parsed error code for a 429 and a 503 body (`rate_limited`, `draft_unavailable`).
- [ ] `errors.test.ts` covers the two new codes with their statuses, and removing either from `ERROR_STATUS` fails a test.
- [ ] `server-only-boundary.test.ts` lists the four new modules, and removing `import "server-only"` from any of them fails the test; no `"use client"` file imports them.
- [ ] No test or code path in the repo calls the real Anthropic API or reads a real key; `npm run build` passes with `ANTHROPIC_API_KEY` unset.
- [ ] No README section describes the draft endpoint without naming `ANTHROPIC_API_KEY` as server-only and the no-key behavior, and the "Room store" section no longer implies Redis holds only rooms.
- [ ] Every test that needs the draft limits reads them from the constants, so a later tuning changes no test (the design's literal values are pinned once, in the limits test or a single table).
- [ ] Pre-existing tests keep their assertions except where Scope's rule changes them, and the implementer's report lists each edited test.
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-27

- Underspecified: a prompt whose `promptKey` is empty would share one cache key with all such prompts; the design was silent and the ticket asked.
- Changed: the design now makes `draftAnswers` throw `invalid_request` before any store or Claude call; Scope's order of operations and a new criterion carry it, and the question is deleted.
- No branch work exists yet, so nothing else stands or changes.
