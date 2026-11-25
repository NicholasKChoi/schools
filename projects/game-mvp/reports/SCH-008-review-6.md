# SCH-008 review 6

Verdict: REQUEST CHANGES
Branch: sch-008-client-api-session-storage, tip 3fab6c460db142695b7b26e1bef51baf0c202a7a, base origin/main (93a2e02). Full review (first review of this ticket).

The production code (`src/lib/client/api.ts`, `src/lib/client/session.ts`) matches the contract and I found no correctness defects in it. Every blocking finding is a gap in the mutation record: the implementer's Mutation checks (reports/SCH-008-implementer-5.md) list no failing break for four assertions or claimed cases in the tests the diff adds. Under review.md each one is a blocking `test` finding. The tests themselves can fail. The fix is to run the named breaks and record them, or delete the assertion. No production change is needed.

## Blocking findings

1. `src/lib/client/api.test.ts:154` - test - `expect(fetchMock).toHaveBeenCalledTimes(1)` in the request-shape table has no failing break in the record. Every listed break keeps exactly one `fetch` call per wrapper. - An assertion with no recorded break is unproven. - Direction: in the mutate scratch, change `src/lib/client/api.ts:48` so `request` calls `fetch` twice (for example a naive retry: `await fetch(path, init)` before the real call). Precondition: the stub resolves `jsonResponse({})`. The call count moves from 1 to 2 on every row. Record that the rows fail at line 154, or delete the assertion.
2. `src/lib/client/api.test.ts:165` - test - `expect(init.body).toBeUndefined()` for the GET rows has no failing break in the record. "drop body" covers the POST rows only. "always POST" fails these rows on the method assertion first and still sends no body. Dropping the conditional spread for `body: JSON.stringify(body)` would not fail it either, because `JSON.stringify(undefined)` is `undefined`. - A body on a GET makes a real browser `fetch` reject, so this assertion guards a real defect, but its break is unproven. - Direction: change `src/lib/client/api.ts:52` to `body: JSON.stringify(body ?? null)`. On the two `fetchRoomState` rows and the reserved-character state row, `init.body` moves from `undefined` to `"null"`. Record the failure at line 165.
3. `src/lib/client/session.test.ts:261-264` - test - "returns null for a room never saved" has no failing break in the record. None of the listed session breaks (lowercasing, prefix, removal, clear no-op, extras, token/playerId checks, role default, null guard, parse guard, the three catches, save no-op) makes `loadSession("room2")` return a value after `saveSession("room1", host)`. - Direction: change `key()` at `src/lib/client/session.ts:4` to ignore the room id (`return "schools:session:"`). `loadSession("room2")` moves from `null` to the host session. Record the failure at line 263.
4. `src/lib/client/session.test.ts:273-281` - test - The test's two claimed cases have no failing break: "keeps separate entries per room" (lines 276-277) and "clears one only" (line 280). The recorded breaks that fail this test ("clearSession no-op", "key not lowercased") both fail it at line 279, which is the "clears" half. - Direction: (a) the room-id-ignoring `key()` break from finding 3. "two" overwrites "one", so `loadSession("one")` at line 276 moves from the host session to the player session. (b) Change `clearSession` at `src/lib/client/session.ts:51` to `localStorage.clear()`. `loadSession("two")` at line 280 moves from the player session to `null`. Record both failures.

## Spec gaps

None.

## Acceptance criteria

1. Exports and names, typecheck, lint, test - **pass**. Every named export exists with the design's name and signature. Success data is `CreateRoomResponse`, `JoinRoomResponse`, and `RoomView` x3. I ran `npm run lint` (clean), `npm run typecheck` (`next typegen && tsc --noEmit`, clean) and `npm test` (7 files, 156 tests pass) in the review scratch.
2. (respec 1) Request-shape table - **pass** on content. Its 10 rows cover method, path, JSON body with content type on POSTs (`toEqual`, so a session field in the create or join body fails), and Authorization: absent for create/join, `formatAuthHeader` for host and player on state, answer, and advance. Two rows use reserved characters (`a/b c` join, `a/b` state) and assert one encoded segment. The record has gaps for two of the table's assertions (findings 1 and 2).
3. 2xx data and ApiError mapping (409 `name_taken`, 503 `store_unavailable`) - **pass** (api.test.ts:176-203; breaks recorded).
4. (respec 1) network_error cases - **pass**. The cases are rejected fetch, 2xx non-JSON, non-2xx non-JSON, `{}`, a JSON string, `null`, an unknown code, `toString`, and a non-string message. Each asserts status 0, `network_error`, and a non-empty message, and each is awaited without `try`. The rejected alternatives `z.string()` and `in` are recorded.
5. State GET opts out of caching - **pass** (api.test.ts:169; `cache: "no-store"`; drop break recorded).
6. Session table - **pass**, with a note. The test covers round trip, never saved, lowercase key, separate rooms, clearing one, and the invalid rows. The ticket also names a `"42"` row, which the implementer deleted as dead. I confirmed it is dead: destructuring a number yields no `token`, so with or without the object guard the result is `null` and the entry is removed. The `"null"` row still covers the non-object guard. Two of this test's cases lack recorded breaks (findings 3 and 4).
7. Storage throws, and extras stripped - **pass** (session.test.ts:283-294, 319-347).
8. (respec 1) Imports - **pass**. `api.ts` imports `zod`, `@/lib/game/{auth-header,errors,schemas,types}` (types only from schemas and types). `session.ts` imports one type from `@/lib/game/types`. Neither imports `server-only`, a `node:` module, or `src/lib/store/`. `errors.ts` pulls in only `ZodError` from zod, which is client-safe.
9. No INVARIANTS.md regressions - **pass** (below).

## Invariants touched

- Room password gates the room (`src/lib/**`): **holds**. `fetchRoomState`, `submitAnswer`, and `advanceRoom` all pass a non-null session to `request`, which sets `Authorization: formatAuthHeader(session)` (api.ts:42). Create and join pass `null`. No read path skips the header.
- One server-side matching function (`src/**`): **holds**. Answer text passes through unchanged. Nothing normalizes or compares.
- Prompts stay hidden until played (`src/**`): **holds**. The new modules hold no prompt list. `createRoom` only forwards the host's own request.
- No answer shown before the reveal (`src/app/**`, `src/components/**`): not touched.

spec-checklist: Key-surface names match the design. Nothing out of scope was implemented: no retry, timeout, abort, or sequence numbers, and no `normalizeName` or schema calls in the wrappers. No invented constants. The room-password checklist item does not apply because there is no route handler. The client modules contain no sameness logic and no prompt payloads.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `src/lib/client/api.test.ts:20-24`: `createReq` is cast `as unknown as Parameters<typeof createRoom>[0]`. A typed fixture (`const createReq: CreateRoomRequest = { ... }`; `30` is a valid `TIMER_OPTIONS` literal in that context) would compile without the cast and would break the typecheck if the request shape drifts. The implementer flagged this too.
- `src/lib/client/session.ts:18`: the `typeof value !== "object"` half of the guard never changes the outcome for a primitive (numbers and strings destructure to no `token`). It is harmless, and it is why the `"42"` row could not fail.
- `session.ts` relies on a `localStorage` ReferenceError, caught by the `try`, outside the browser. That is correct on the repo's Node 24 (v24.22.2 here). Newer Node versions expose a global `localStorage` by default, so a server render there would touch a server-side store. Nothing to do now.
- `npm run build` needs network access to Google Fonts (pre-existing, `src/app/layout.tsx`); the implementer reported it. I did not run the build.

## Coverage

- Reviewed: `src/lib/client/api.ts`, `src/lib/client/api.test.ts`, `src/lib/client/session.ts`, `src/lib/client/session.test.ts`. Read against `src/lib/game/{errors,schemas,types,limits}.ts`, design/M1.md (Modules, Errors, HTTP API, Client contracts), and the sibling tests `src/lib/game/*.test.ts` for table style (`it.each` with typed tuples; the diff follows it).
- Conventions: imports use the `@/*` alias, and the error body is validated with zod as the ticket requires. No REVIEW.md, no exemplars, and LESSONS.md is empty.
- REPO.md checklist: Every diff: no Next.js API use, no request-data reads in components, no `"use client"` files added. Shared code (`src/lib/**`): `next.config.ts` is unchanged. App UI: not touched.
- UI inspection: not run, because the diff changes no UI.
- No LSP tool was available. The new exports have no callers yet.
- Commit message and code are free of ticket ids and factory pointers.
