# SCH-008: Add client API wrappers and per-room session storage

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: standard
- **Invariants**: Room password gates the room (Scope paths match `src/lib/**`; the wrappers carry the session's bearer header on every state/answer/advance call and this ticket adds no read path that skips it); One server-side matching function and Prompts stay hidden until played (their `src/**` paths match; the client modules only pass answer text through and never compare or normalize it, and hold no prompt list)
- **Unverified assumptions**: a rejected `fetch` promise means a network failure and `Response.json()` rejects on a non-JSON body (the tests replace `fetch` with a fake); `localStorage.getItem` returns `null` for a missing key and any `localStorage` access may throw (storage disabled, private mode) (jsdom's storage never throws)
- **LOC estimate**: 160 (business logic only: `api.ts` ~110 with the shared request helper, the error-body schema, and five wrappers, `session.ts` ~50; tests excluded)
- **Depends on**: SCH-004
- **On merge**: none
- **Source**: design/M1.md Modules (`src/lib/client/{api,session}.ts`), Contracts > Client contracts (session key, `ApiResult<T>`), HTTP API, Errors (`ClientErrorCode`); plans/M1.md outline H; M1.1, M1.2

## Context

The create form, join form, polling hook, and round and host controls all talk to the room API and keep the host or player credential in `localStorage`; this ticket gives them one typed, never-throwing set of `fetch` wrappers and one per-room session store, so no component builds URLs, headers, or storage keys itself. It is client code tested against the wire contract with a mocked `fetch`, so it does not wait for the route handlers.

## Scope

Both new files are client-side modules: they import nothing marked `server-only` (so not `normalize.ts`, `match.ts`, `auth.ts`, `rules.ts`, `service.ts`, `deps.ts`, or the store) and import from `src/lib/game/` only the shared modules SCH-004 adds (`types.ts`, `limits.ts`, `schemas.ts`, `errors.ts`, `auth-header.ts`, all new from SCH-004 under `src/lib/game/`). Use design/M1.md names exactly. The repo imports from `src/` through the `@/*` alias.

- New `src/lib/client/api.ts`:
  - Exports `ClientErrorCode` (`ErrorCode` from `src/lib/game/errors.ts` (new in SCH-004) plus `"network_error"`) and `ApiResult<T>` (`{ ok: true; data: T } | { ok: false; status: number; error: { code: ClientErrorCode; message: string } }`) as the design's Client contracts give them.
  - Exports `createRoom(req: CreateRoomRequest)`, `joinRoom(roomId, req: JoinRoomRequest)`, `fetchRoomState(roomId, session: Session)`, `submitAnswer(roomId, session: Session, req: SubmitAnswerRequest)`, `advanceRoom(roomId, session: Session, req: AdvanceRequest)`. Each returns a `Promise<ApiResult<T>>` whose success data is the design's 2xx type for that endpoint (`CreateRoomResponse`, `JoinRoomResponse`, then `RoomView` for the last three). Method, path, and auth follow the design's HTTP API table: `POST /api/rooms`, `POST /api/rooms/<roomId>/join`, `GET /api/rooms/<roomId>/state`, `POST .../answer`, `POST .../advance`; create and join send no `Authorization` header; state, answer, and advance send `Authorization: formatAuthHeader(session)`; POST bodies are the request as JSON with a JSON content type. The `roomId` goes into the path as a URL path component (encoded), unchanged otherwise (the server lowercases).
  - Requests must not be served from an HTTP cache (state is polled; each call reads the server).
  - Never throws or rejects. A `fetch` that rejects, and any response whose body is not JSON, give `{ ok: false, status: 0, error: { code: "network_error", message } }`. A non-2xx response whose JSON body has the design's wire error shape (`ApiError`) gives `{ ok: false, status: <HTTP status>, error: <that code and message> }`. The error body is recognised with a small zod schema (zod is the repo's `schemaLibrary` once SCH-004 merges; the body is nested, so it is past the hand-written threshold) for `{ error: { code, message } }`: `code` must be one of the design's `ErrorCode` values, taken at runtime from the own keys of `ERROR_STATUS` in `src/lib/game/errors.ts` (new in SCH-004) (not a hand-copied list, and not an `in` check that accepts inherited names such as `"toString"`), and `message` must be a string. Unknown extra keys are ignored. A non-2xx response whose JSON body fails that schema (not an object, no `error`, an unknown code, a non-string message) also gives `network_error` with status 0, so callers never see a code outside `ClientErrorCode`. This extends the design's "fetch rejected or response not JSON" rule for `network_error` to a JSON body that is not the wire error shape. A 2xx response gives `{ ok: true, data: <parsed JSON> }`; success bodies are not re-validated (same-origin, trusted server).
  - No retry, timeout, or abort logic and no sequence numbers: callers own those (the polling hook adds ordering).
- New `src/lib/client/session.ts`: `loadSession(roomId: string): Session | null`, `saveSession(roomId: string, s: Session): void`, `clearSession(roomId: string): void`, all over `localStorage` under the key `schools:session:<roomId lowercased>` holding the `Session` as JSON (design Client contracts). Add the key prefix as a module constant only if it is used more than once. `loadSession` returns a `Session` only for the two valid shapes (`{ role: "host", token }` and `{ role: "player", playerId, token }`, tokens and ids non-empty strings); malformed JSON, a non-object, an unknown `role`, a missing or non-string field, or a legacy shape without `role` removes the stored entry and returns `null`; the returned object holds only the `Session` fields. Missing entry returns `null`. The checks are hand-written (flat, at most 3 fields, below the schema-library threshold). None of the three functions throws or touches `localStorage` outside the browser or when storage access throws: `loadSession` then returns `null`, `saveSession` and `clearSession` do nothing. Room ids that differ only in case share one entry.
- Colocated new tests `src/lib/client/{api,session}.test.ts` in the default jsdom environment (client code; the node-environment rule is for `src/lib/game/**` and `src/lib/store/**`). the api test replaces `fetch` with a stub (`vi.stubGlobal` or equivalent; no real network); the session test uses jsdom's `localStorage`, cleared between tests.
- Existing tests: the search found no test that depends on this change (the one existing test is the unrelated Vitest smoke test). No doc becomes untrue (`README.md` covers setup, `npm test`, and deploys only); the design is the contract reference.

**Out of scope:** `use-room-state.ts` (polling, sequence numbers, `refresh`, the deadline GET), any component or page, the create-form and join-form logic, calling `normalizeName` or the request schemas inside the wrappers (callers validate before sending), error-message copy shown to users, the route handlers, and anything under `src/lib/game/` or `src/lib/store/`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Every export design/M1.md lists for `src/lib/client/api.ts` and `src/lib/client/session.ts` exists under the design's name (`ApiResult`, `ClientErrorCode`, `createRoom`, `joinRoom`, `fetchRoomState`, `submitAnswer`, `advanceRoom`, `loadSession`, `saveSession`, `clearSession`), with success data typed as the endpoint's design response type; `npx next typegen && npx tsc --noEmit`, `npm run lint`, and `npm test` pass.
- [ ] (respec 1) A table test over the five wrappers asserts, per wrapper, the HTTP method, the URL path, the JSON body (POSTs; and that create and join send none of the session), and the `Authorization` header: absent for create and join, equal to `formatAuthHeader(session)` for a host session and for a player session on state, answer, and advance. It fails if a wrapper hits the wrong path or method, sends no body or no JSON content type on a POST, omits the header on an authenticated call, or sends the header on create or join. The table also calls at least one room-scoped wrapper with a room id holding a reserved path character (for example `a/b` or `a b`) and asserts the requested path carries it encoded as one path segment; it fails if the encoding is dropped.
- [ ] A 2xx response resolves `{ ok: true, data }` with the parsed body for each wrapper; a non-2xx response with an `ApiError` body resolves `ok: false` with the HTTP status and the body's code and message, for at least one 4xx and the 503 `store_unavailable` case. It fails if the HTTP status or the server's code is replaced by `network_error`, or if a non-2xx response with a parseable body resolves `ok: true`.
- [ ] (respec 1) A rejected `fetch`, a 2xx response with a non-JSON body, a non-2xx response with a non-JSON body, and a non-2xx response with JSON that is not the wire error shape each resolve `{ ok: false, status: 0, error: { code: "network_error", ... } }` with a non-empty message, and none rejects. The not-the-shape cases include `{}`, a JSON string, a body whose `code` is not an `ErrorCode` (for example `{ "error": { "code": "not_a_real_code", "message": "x" } }`), a body whose `code` is an inherited object property name (for example `"toString"`), and a body with a valid code and a non-string `message`; the test fails if any of them resolves with the body's code or with the HTTP status. The test awaits each call without a surrounding `try`, so a thrown or rejected wrapper fails it.
- [ ] A test asserts the `RequestInit` handed to `fetch` for a state GET opts out of HTTP caching (the cache mode or equivalent the implementer chose), so a polled response is never reused; it fails if the option is dropped.
- [ ] A session table test covers: `saveSession` then `loadSession` returns an equal session for a host and for a player; `loadSession` of a room never saved returns `null`; the stored key is `schools:session:<roomId lowercased>` and saving under `"ABC"` is read back by `"abc"` (case-insensitive id) while two different rooms keep separate entries; `clearSession` removes one room's entry and leaves another's; and each of these stored values makes `loadSession` return `null` and removes that key from storage: malformed JSON, a JSON non-object (`"null"`, `"42"`), an unknown `role`, a host entry without `token`, a player entry without `playerId`, a non-string `token`, and a legacy flat shape without `role` (for example `{ "playerId": "...", "token": "..." }`). It fails if a bad value is returned, if it is left in storage, or if the key is not lowercased.
- [ ] A test with `localStorage` access throwing (stubbed `getItem`, `setItem`, `removeItem`) shows `loadSession` returns `null` and `saveSession` and `clearSession` return without throwing. A valid stored session with extra unknown fields is returned with only the `Session` fields.
- [ ] (respec 1) Neither new module imports `server-only`, any module marked `server-only`, a `node:` module, or anything under `src/lib/store/` (checked by review against the diff).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-22

- Underspecified: how a non-2xx error body is recognised (zod or hand-written) and whether an unknown `code` counts as the wire shape; the room-id path encoding had no test; the server-only criterion claimed a check that SCH-004's Vitest alias makes impossible.
- Changed: Scope validates the error body with a zod schema whose `code` must be an own key of `ERROR_STATUS` and whose `message` must be a string, else `network_error` with status 0; criterion 4 adds unknown-code, inherited-name, and non-string-message rows; criterion 2 adds an encoded room-id row; criterion 8 keeps only the review-against-diff check.
- No branch exists yet; no prior work is affected.

## Rework 1 - 2026-11-24 (review)

Gate bounced: review (REQUEST CHANGES) at tip 3fab6c460db142695b7b26e1bef51baf0c202a7a. Report reports/SCH-008-review-6.md. Production code needs no change; the findings are gaps in the mutation record.

### Findings

- `src/lib/client/api.test.ts:154` `toHaveBeenCalledTimes(1)`: no recorded break.
- `src/lib/client/api.test.ts:165` GET rows' `init.body` toBeUndefined: no recorded break.
- `src/lib/client/session.test.ts:261-264` "returns null for a room never saved": no recorded break.
- `src/lib/client/session.test.ts:273-281` "keeps separate entries" (276-277) and "clears one only" (280): no recorded break.

### Required fixes

- [ ] Run and record: make `request` call `fetch` twice (fails `api.test.ts:154`).
- [ ] Run and record: `api.ts:52` use `body: JSON.stringify(body ?? null)` (fails `api.test.ts:165`).
- [ ] Run and record: make `key()` ignore the room id (fails `session.test.ts:261-264` and 276-277).
- [ ] Run and record: make `clearSession` call `localStorage.clear()` (fails `session.test.ts:280`).
- [ ] For any of these no break can fail, delete the assertion or case.

