# SCH-015: Add the HTTP API route handlers and getGameDeps

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: high
- **Invariants**: Room password gates the room (Paths `src/app/**/route.ts`, `src/lib/**`: the state, answer, and advance handlers pass the parsed `Authorization` header to the service on every call and read no room state themselves; no route loads room state by room id alone); No answer shown before the reveal (Paths `src/app/**`: the handlers return the service's `RoomView` unchanged, so the `answering` body carries answered ids and the viewer's own text only); Prompts stay hidden until played (Paths `src/**`: the handlers add no field to a response and read no prompt); One server-side matching function (Paths `src/**`: the handlers compare no answers and import neither `normalize.ts` nor `match.ts`)
- **Unverified assumptions**: with `cacheComponents` on, `next build` treats a `GET` route handler that awaits `ctx.params` of a dynamic segment and reads `request.headers` as request-time and does not try to prerender `state/route.ts` (the docs say so; unit tests call the handlers directly, so only `npm run build` exercises it, and its route table shows the classification); a JSON response built with the status and a `Cache-Control` header set in its init produces a response whose `Cache-Control` header survives to the client on Vercel's Node runtime (the unit tests read the header off the returned `Response`)
- **LOC estimate**: 150 (business logic only: five `route.ts` files ~25 lines each, `deps.ts` ~10, any shared helper the handlers use ~15; tests excluded)
- **Depends on**: SCH-013, SCH-009
- **On merge**: none
- **Source**: design/M1.md Contracts > HTTP API (handler order, table), Errors, Environment (`getGameDeps()`), Caller tables, Criteria map M1.1 to M1.4, M1.6; plans/M1.md outline G and design question 3 (resolved in the design: the handler validates the body before auth); M1.1, M1.2, M1.3, M1.4, M1.6

## Context

The browser reaches the game only through five JSON endpoints, and every one must stay a thin shell over the game service: parse, authenticate by passing the `Authorization` header on, call one service function, map failures to the wire error format. The invariant at stake is that no route reads room state without the room's credentials; the ordering decision (a malformed body is a 400 before any room lookup or auth) is settled in the design, so it holds here without re-deciding.

## Scope

Use the design's names exactly. End states from tickets that are not integrated: SCH-013 and its predecessor SCH-010 give `src/lib/game/service.ts` with `GameDeps = { store: RoomStore; now: () => number }`, `AuthInput`, `createRoom`, `joinRoom`, `getRoomView`, `submitAnswer`, `advanceRoom` (signatures in design Contracts > Service; the service lowercases and pattern-checks the room id itself, so handlers pass the raw param); SCH-009 gives `getRoomStore(): RoomStore` in `src/lib/store/index.ts`; SCH-004 gives the four request schemas in `schemas.ts`, `GameError`, `errorResponse`, and `parseAuthHeader`. None of these exists at the base, which holds only the scaffold. Read `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` and the `route` file-convention reference before writing handlers (AGENTS.md); the guide's points that apply: `ctx.params` is a `Promise`; with `cacheComponents` a `GET` handler that reads request data runs at request time. Type the context of each `[roomId]` handler inline as `{ params: Promise<{ roomId: string }> }` (the form the `route` reference shows), not with the global `RouteContext<...>` helper: that helper exists only after `next typegen`, `next dev`, or `next build` writes the gitignored `.next/types`, and the factory's `REPO.md` `commands.lint` (`npm run lint && npm run typecheck`) should not depend on codegen, so a handler using it would fail with `Cannot find name 'RouteContext'`. If several handlers share the type, a local type alias next to them is fine.

- New `src/lib/game/deps.ts`: first statement `import "server-only"`. Exports `getGameDeps(): GameDeps` returning `{ store: getRoomStore(), now: Date.now }`. It calls `getRoomStore()` on every call and holds nothing at module top level (so `next build` and an import without env do nothing, and a `store_unavailable` that `getRoomStore()` throws in production reaches the caller on every request). It owns no retry or caching.
- New route handlers under `src/app/api/rooms/`, one `route.ts` per row of design Contracts > HTTP API; each exports only the method in its row and takes a standard `Request` (plus the route context where the path has `[roomId]`), so a test can call it with a plain `Request`:
  - `route.ts`: `POST` create -> 201 `CreateRoomResponse`; no auth.
  - `[roomId]/join/route.ts`: `POST` -> 201 `JoinRoomResponse`; no auth header (the password is in the body).
  - `[roomId]/state/route.ts`: `GET` -> 200 `RoomView`; Bearer, host or player.
  - `[roomId]/answer/route.ts`: `POST` -> 200 `RoomView`.
  - `[roomId]/advance/route.ts`: `POST` -> 200 `RoomView`.
- Every handler does only the design's steps, in this order, inside one `try` whose `catch` returns `errorResponse(err)`: `await ctx.params`; for a POST, `await request.json()` (a rejection becomes `GameError("invalid_request", ...)`) and then the route's schema `.parse` (a `ZodError` reaches `errorResponse`, which maps it to 400); for state, answer, and advance, `parseAuthHeader(request.headers.get("authorization"))` (null is passed on as is, and the service turns it into `unauthorized`); `getGameDeps()`; one service function call with the raw `roomId`, the parsed auth, and the parsed body; a JSON response with the route's 2xx status. `getGameDeps()` is inside the `try`. A handler never loads or inspects a room, never lowercases or pattern-checks the room id, and never compares credentials: those are the service's.
- `Cache-Control: no-store` on every response, success and error (`errorResponse` already sets it on errors; the success path must set it itself). Where the five handlers repeat the same success-response construction, a small shared helper next to them is allowed; the implementer decides, and it must not hold logic the design assigns to the service.
- Segment config: Node runtime is the default; add no `runtime` or `dynamic` export unless `npm run build` demands one (`dynamic` conflicts with `cacheComponents`; read the route segment config docs first).
- Colocated tests, each file starting with `// @vitest-environment node` (design Criteria map, Test tooling): `src/lib/game/deps.test.ts`, and one `route.test.ts` beside each handler or one shared `src/app/api/rooms/api.test.ts` (the implementer's layout). Handlers are called directly with a `Request` and a context built as `{ params: Promise.resolve({ roomId }) }`. Handler tests replace `@/lib/game/deps` (`vi.mock`) so `getGameDeps` returns `{ store: createMemoryRoomStore(now), now }` with a controllable fake `now`, which makes the service run for real over the memory store.
- Docs: `README.md` Development section describes setup, tests, and deploys only, and no doc names an endpoint, so no statement becomes untrue; the design is the contract reference. The store env documentation SCH-009 adds already covers the 503 without env.
- Existing tests: the search of `src/` at the base finds only `src/components/harness-fixture.test.tsx` (unrelated); no existing test depends on the change.

**Out of scope:** any change to `service.ts`, `rules.ts`, the store, `errors.ts`, `schemas.ts`, `auth-header.ts`, or the client files (a service or schema behavior that looks wrong is a finding for its own ticket, not an edit here); server-side retries; CORS, rate limiting, or request-size limits beyond the schemas' own bounds; a catch-all or health route; a `GET` on routes the design lists as `POST`; editing `REPO.md` or `BACKLOG.md`.

## Diagrams

Handler path for one request (the same shape for all five routes; read, act, record are the service's):

```mermaid
flowchart TD
  C[Browser fetch] -->|Request, Authorization header, JSON body| H[route handler]
  subgraph handler
    H --> P[await ctx.params]
    P --> B[request.json then Schema.parse, POST only]
    B --> A[parseAuthHeader, state/answer/advance]
    A --> D[getGameDeps]
  end
  D -->|deps, roomId, auth, parsed body| S[game service]
  S -->|CreateRoomResponse / JoinRoomResponse / RoomView| H
  S -->|GameError| E[errorResponse]
  B -->|ZodError or bad JSON| E
  D -->|store_unavailable| E
  H -->|2xx, Cache-Control no-store| C
  E -->|non-2xx wire error, Cache-Control no-store| C
```

## Acceptance criteria

- [ ] (respec 1) `deps.ts` exports `getGameDeps` and starts with `import "server-only"`; each of the five `route.ts` files exports only the HTTP method of its row; `npm run lint && npm run typecheck` passes in a checkout that has no `.next` directory (rework 1: the pre-existing `src/app/layout.tsx` `LayoutProps` needs the typecheck script's `next typegen`; no new file may use a generated type such as `RouteContext`); `npm run build` with no store env set passes (so no module touches the store at import time), and `npm test` passes.
- [ ] (respec 1) The `npm run build` route table marks `/api/rooms/[roomId]/state` as dynamic (`ƒ`, rendered on demand), not static or prerendered; the implementer quotes that route-table line in its report. A build that lists the state route as static fails this criterion.
- [ ] `getGameDeps` test: it returns the object `getRoomStore()` returned for `store` (the test replaces `getRoomStore` and checks identity), and calls `getRoomStore()` once per `getGameDeps()` call (two calls, two lookups); its `now()` follows the clock (advancing fake timers changes the value). When the replaced `getRoomStore` throws `GameError("store_unavailable", ...)`, `getGameDeps()` throws that same error. A test fails if the store is cached at module level or created at import.
- [ ] Wire statuses and bodies, one case per route, through the real service over the memory store: create returns 201 and a body with the `roomId` and `hostToken` of `CreateRoomResponse`; join returns 201 with a `playerId` and `token`; state with the host token and with a player token returns 200 and a `RoomView` whose `viewer.role` is `host` and `player` respectively; answer returns 200 with a view whose `myAnswer` is the submitted (trimmed) text; advance returns 200 with the next phase. Every one of those responses, and every error response in the criteria below, carries `Cache-Control: no-store`; a test fails if a success path omits it.
- [ ] Body validation precedes auth and room lookup, for each POST route: a body that is not JSON (and an empty body) returns 400 `invalid_request` in the wire error format; so does a JSON body that fails its schema (create with `prompts: []`, join with `name: 42`, answer with a non-integer `roundIndex`, advance with `from.phase: "answering"`). Each of these returns 400, not 401, 403, or 404, when sent to an unknown room, to a room that exists, and with no `Authorization` header; a test fails if a handler checks the header or looks up the room before parsing the body. A player session sending the advance with `from.phase: "answering"` gets 400, not `not_host`.
- [ ] Create strips unknown keys rather than rejecting them: a stale `hostName` in the create body still gives 201 and the room stores no host name (the later join and state views show no such name).
- [ ] The password gate holds at the HTTP level (invariant): for an existing room, state, answer, and advance each return 401 `unauthorized` with no `Authorization` header, with a malformed header (`Bearer abc`, a lowercase `bearer` scheme), with a player id that is not in the room, with a valid id and a wrong token, and with a host id and a wrong host token; and none of those response bodies contains any `RoomView` field (no `players`, `phase`, `round`, or `reveal`). Join with a wrong password returns 403 `wrong_password`, and a join with the right password and a name that `normalizeName` rejects returns 400 `invalid_request`, but only after the password check (a wrong password with a bad name gives `wrong_password`). A test fails if a handler passes a default session in place of a null parse result, or reads the room first and answers 404 for an unauthenticated request that the service would answer 401.
- [ ] Room id handling stays in the service: a request whose `[roomId]` is the created id in upper case reaches the same room (state returns 200); an id that fails the pattern, and a well-formed id with no room, return 404 `room_not_found` for join and for state/answer/advance with valid credentials for another room; a test fails if a handler validates the id differently from the service (the expected statuses come from the service's own rules).
- [ ] Service errors map to their statuses and the wire format through the handlers: at least `not_host` (a player advancing), `name_taken`, `already_answered`, `round_closed` (an answer sent for a round that is not current), `stale_state` (an advance from a `from` that does not match), and `not_enough_players` (advance from the lobby with one player) return their `ERROR_STATUS` status and `{ error: { code, message } }`. The test reads the expected status from `ERROR_STATUS`, not from a literal.
- [ ] Failure paths: when `getGameDeps` throws `GameError("store_unavailable", ...)`, each of the five routes returns 503 with `store_unavailable` and no stack trace or internal detail in the body; with an invalid body and the same failing `getGameDeps`, the route returns 400 (the body is validated before the store is touched), and with a valid body it returns 503, so `getGameDeps` being called inside the `try` is pinned. When the service throws an error that is not a `GameError` (a plain `Error` from a store stub), the route returns 500 `internal` and the body does not contain the original error message.
- [ ] The five routes drive a whole game through the handlers over one memory store and a fake `now`: create a room with two prompts (the first with accepted answers), join two players, advance as the host from the lobby, both players answer (the last answer returns a `revealed` view with a non-null `reveal`), advance to the second prompt, let the deadline plus `ROUND_GRACE_MS` pass, read state (which closes the round), advance from the last reveal to `ended`, and a join after the end returns 409 `game_ended`. In each step the response matches the wire shapes in the design.
- [ ] (respec 1) Secrecy at the HTTP level (invariants "No answer shown before the reveal" and "Prompts stay hidden until played"): in that same flow, the raw text of every state, answer, and advance response body for a player, and for the host, never contains the text of any prompt other than the current round's (in `ended`, the last round's, which the design keeps in the view), any accepted-answer text of a prompt that was never played, `passwordHash`, `hostTokenHash`, or a player's `tokenHash`; and while the round is `answering`, a player's state body never contains another player's submitted text (the test uses answers distinctive enough that a substring search would find them). A test fails if a handler forwards a store document or adds a field to a view.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-22

- Underspecified: the ticket had handlers use the generated `RouteContext` helper, which the factory's `commands.lint` (no codegen) cannot resolve in a fresh checkout, and its "the build proves `state/route.ts` is not prerendered" claim had no observable outcome.
- Changed: Scope types the route context inline as `{ params: Promise<{ roomId: string }> }`; the third Unverified assumption is gone; the first criterion runs `npm run lint && npx tsc --noEmit` without typegen; a new criterion requires the build route table to mark the state route `ƒ` (dynamic), quoted in the report; the secrecy criterion says "current round" means the last round in `ended`.
- Branch work: none exists yet (status `needs_spec`, no branch); REPO.md is unchanged and On merge stays `none`.

## Rework 1 - 2026-11-24 (review)

Gate: review (report reports/SCH-015-review-6.md) bounced tip ce584349b0a4c1c51da2a1ef8573765a5711db50. No earlier gate had passed it. Production code approved; findings are test breaks and an import style rule. Criterion 1 judged met (the only `tsc` error is pre-existing `src/app/layout.tsx:10`); its wording now names `npm run typecheck`.

### Findings
- src/lib/game/deps.test.ts:26-27 and :35: no recorded break fails the store identity check or the first `now()` value.
- src/app/api/rooms/api.test.ts:360: no recorded break fails the 503 status assertion.
- advance/answer/join/state `route.ts` (lines 6, 6, 5, 5) import `"../../http"` instead of the `@/*` alias.

### Required fixes
- [x] Run and record in the implementer report: at deps.ts:7 `store: { ...getRoomStore() }` must fail deps.test.ts:26; `now: () => Date.now() + 1` must fail :35. Fix the test if a break does not fail the named line.
- [x] Run and record: in errors.ts `jsonError`, `status: code === "store_unavailable" ? 500 : ERROR_STATUS[code]` must fail api.test.ts:360 while :357 still passes. Fix the test if not.
- [x] Change the four handler imports to `from "@/app/api/rooms/http"`.
- [x] Keep lint (`npm run lint && npm run typecheck`), build, and `npm test` green.
