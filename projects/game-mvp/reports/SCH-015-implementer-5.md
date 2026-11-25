# SCH-015 implementer report (5)

- Ticket: SCH-015 (Add the HTTP API route handlers and getGameDeps), risk high
- Branch: `sch-015-http-api-route-handlers`, based on `origin/main` (999f472). SCH-013 and SCH-009 are both already merged there.
- Tip SHA: `ce584349b0a4c1c51da2a1ef8573765a5711db50` (one commit, local only, not pushed)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-015-http-api-route-handlers`
- Status: **needs_review**. See the note on criterion 1 below: the literal `npx tsc --noEmit` without `.next` fails because of a file that is already on main and that this ticket does not touch.

## Files touched

- `src/lib/game/deps.ts`: new. Starts with `import "server-only"`. `getGameDeps()` returns `{ store: getRoomStore(), now: Date.now }`, looks the store up on every call, and holds nothing at module scope.
- `src/app/api/rooms/http.ts`: new shared helper (`import "server-only"`). It has three parts:
  - `RoomRouteContext = { params: Promise<{ roomId: string }> }`, typed inline with no `RouteContext`.
  - `parseBody(request, schema)`: if `request.json()` rejects, it throws `GameError("invalid_request")`; otherwise it returns `schema.parse`.
  - `jsonResponse(body, status)`: `Response.json` with `Cache-Control: no-store`.
- `src/app/api/rooms/route.ts`: `POST` create, returns 201.
- `src/app/api/rooms/[roomId]/join/route.ts`: `POST` join, returns 201.
- `src/app/api/rooms/[roomId]/state/route.ts`: `GET` state, returns 200.
- `src/app/api/rooms/[roomId]/answer/route.ts`: `POST` answer, returns 200.
- `src/app/api/rooms/[roomId]/advance/route.ts`: `POST` advance, returns 200.
- `src/lib/game/deps.test.ts`: new, 3 tests.
- `src/app/api/rooms/api.test.ts`: new shared handler test, 70 tests. It mocks `@/lib/game/deps` with `vi.mock` so that it returns `createMemoryRoomStore(now)` and a fake `now`.

Each handler runs these steps in order inside one `try`, and the `catch` returns `errorResponse(err)`:
1. `await ctx.params`
2. POST only: `parseBody`
3. state, answer, and advance only: `parseAuthHeader(request.headers.get("authorization"))`
4. One service call, with `getGameDeps()` evaluated inside the `try` as its first argument
5. `jsonResponse` with the 2xx status

Each `route.ts` exports only its own method. No `runtime` or `dynamic` export was needed.

## Tests run

- Targeted: `npx vitest run src/app/api src/lib/game/deps.test.ts`: 73 passed, 0 failed.
- Full `npm test`: 27 files, 684 passed, 58 skipped (the Redis contract suite, which runs only with env), 0 failed.

Invariants and rules the tests encode:
- **deps**:
  - `getGameDeps` returns the exact object `getRoomStore()` returned.
  - It makes one lookup per call (two calls, two lookups, two different stores), and makes none at import.
  - `now()` follows fake timers.
  - The `store_unavailable` error `getRoomStore` throws comes out as the same instance.
- **Wire**:
  - create gives 201 with exactly `{roomId, hostToken}`, and that room is stored.
  - join gives 201 with exactly `{playerId, token}`, and that player is stored.
  - state gives 200: the host token gets `viewer {role:"host"}` and a player token gets a `player` viewer.
  - answer gives 200 with `myAnswer` set to the trimmed text with whitespace collapsed.
  - advance gives 200 with phase `answering` and round 0.
  - The `send` helper asserts `Cache-Control: no-store` on every response, success and error alike.
- **Body before auth and lookup**: 12 rows, one per POST route for each of: not JSON, empty body, schema failure. Each row is sent three ways: to an unknown room with valid credentials, to the existing room with valid credentials, and to the existing room with no header. Every one gives 400 `invalid_request`. A player sending advance with `from.phase:"answering"` also gets 400.
- **Create strips unknown keys**: a `hostName` in the body still gives 201, and the stored doc does not contain the name.
- **Password gate**: 18 rows, from state, answer, and advance × six bad credentials:
  - no header
  - `Bearer abc`
  - `bearer host.<valid host token>`
  - an unknown player id
  - a player id with a wrong token
  - the host id with a wrong token

  Each must give exactly `{error:{code:"unauthorized", message}}` with status 401. Because the whole body is compared, no RoomView field can appear in it.

  For join: a wrong password gives `wrong_password`. The right password with a blank name gives `invalid_request`. A wrong password with a blank name gives `wrong_password`.
- **Room id**:
  - The id in upper case reaches the room through state.
  - An id that fails the pattern, and a well-formed id with no room, both give 404 `room_not_found` for join, state, answer, and advance. The credentials used are valid ones for another room.
- **Service errors**: `not_host`, `name_taken`, `already_answered`, `round_closed`, `stale_state`, and `not_enough_players`. Each must return its `ERROR_STATUS[code]` and the wire shape.
- **Failure paths**:
  - When `getGameDeps` throws `store_unavailable`, all five routes return 503 with a body exactly `{error:{code,message}}` and no stack.
  - With an invalid body and the same failing deps, each POST route returns 400.
  - When the store rejects with a plain `Error`, all five routes return 500 `internal`, the body does not contain the error's message, and `console.error` is called.
- **Whole game**:
  - The flow runs: create (two prompts, both with accepted answers), join ×2, advance from the lobby, both players answer (the last answer returns `revealed` with a reveal for round 0 holding both texts), advance to round 1, the clock is set to deadline + `ROUND_GRACE_MS`, a state read closes the round with every answer null, advance to `ended`, then a join gives `game_ended`.
  - Every view is checked for:
    - its exact key set, and the round's key set
    - phase and round index
    - reveal is non-null exactly in `revealed` and `ended`
    - the raw text contains none of: `passwordHash`, `hostTokenHash`, `tokenHash`, the stored hash values, the host token, or any accepted-answer text
    - the raw text contains no prompt text other than the expected round's
  - While answering, neither Ben's state nor the host's state contains Ann's answer.

No acceptance spec was added (`acceptanceHarness` is empty and no criterion names one).

## Pre-existing tests edited

None.

## Doc claims

- `src/lib/game/deps.ts:getGameDeps` doc comment: "Looks the store up on every call, so a store that is unavailable fails each request." True because the body calls `getRoomStore()` on each call with no module-scope state. `src/lib/store/index.ts:getRoomStore` throws `store_unavailable` on every call in production without env.
- No README or other doc changed. Per the ticket, no doc names an endpoint.

## Pinned outputs

None.

## Mutation checks

All breaks ran in the scratch checkout `mutate-SCH-015` (created with `checkout.sh scratch ... mutate-SCH-015 sch-015-http-api-route-handlers sch-015-http-api-route-handlers`).
- Provisioning: `npm ci --cache /tmp/claude-1000/sch015/npm-cache --prefer-offline --no-audit --no-fund` through run.sh. A `--cache` flag is needed because `~/.npm/_cacache` is read-only in this sandbox. Codegen and acceptanceSetup are empty.
- Mechanics: a driver script (`/tmp/claude-1000/sch015/mutate.mjs` with `mutations.mjs`) applied each break as an exact-string replacement, checking that the match was unique. It then ran `vitest run <file> -t <pattern> --reporter=json` and, after each break, ran `git checkout -- <files>` and `git diff --exit-code`. The final `git status --short` was empty ("reset clean: yes") on every run.
- Two scratch sessions:
  - The first ran at commit 80089fd.
  - Then the join-row tuple was reordered so the test name prints the expected code, and the scratch was recreated at ce58434. Only the J rows were rerun there. The rest of the test file and all production files are identical between the two commits, and the line numbers did not change.

Tree record of the task checkout: `tree-record.sh` printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing. It was taken before each scratch was created and again after each was removed, and all four outputs are identical. The tree is clean and all work is committed.

In the table below, "Rows / assertion failed" names the test rows and the assertion line that failed under that break.

| Break | Production change (file) | Rows / assertion failed |
|---|---|---|
| D1-cache | `deps.ts`: store cached at module level | "looks the store up": `toHaveBeenCalledTimes(2)` got 1 (deps.test.ts:25) |
| D1-import | `deps.ts`: `getRoomStore()` called at import | same test: `not.toHaveBeenCalled` (deps.test.ts:20) |
| D2-frozen | `deps.ts`: `now` returns time captured at call | "follows the clock": second `now()` (deps.test.ts:39) |
| D3-rewrap | `deps.ts`: catch and throw a new `store_unavailable` | "throws the store_unavailable error": `toBe` instance (deps.test.ts:55) |
| W1-status | `route.ts`: 200 instead of 201 | create: status (api.test.ts:122) |
| W1-keys | `route.ts`: extra `createdAt` | create: key set (123) |
| W1-stored | `route.ts`: upper-cased roomId returned | create: stored roomId (125) |
| W2-status / W2-keys / W2-stored | `join/route.ts`: 200; extra `name`; wrong playerId | join: status (131); keys (132); listPlayers (134) |
| CC1 | `http.ts`: drop `Cache-Control` | all 5 wire tests at the `send` header check (73) |
| CC2 | `errors.ts`: drop `Cache-Control` on errors | all 13 body-validation tests at the header check (73) |
| W3-host-viewer / W3-player-viewer | `rules.ts`: viewer forced to player / host | state: host viewer (144); player viewer (145) |
| W3-state-status | `state/route.ts`: 201 | state test and flow: `view()` status (86) |
| W4-untrimmed | `service.ts`: displayText unnormalized | answer: myAnswer (155) |
| W5-advance-reads-view | `advance/route.ts`: calls `getRoomView` instead of `advanceRoom` | advance: phase (168); flow: phase in `check` (420) |
| W5-round-index | `rules.ts`: `index: round.index + 1` | advance: round index (169); flow: round index in `check` (421) |
| B1-json-unwrapped | `http.ts`: `request.json()` not wrapped (500) | the 8 not-JSON/empty rows (expectError, 79); the 5 schema/player rows pass |
| B2-no-schema | `http.ts`: return the body unparsed | the 4 schema rows and the player-advance row (79); the 8 JSON rows pass |
| B3-join-lookup-first (rejected alternative: room lookup before body) | `join/route.ts` | 3 join rows: 404 on the unknown-room target (79) |
| B4-advance-auth-first (rejected alternative: auth before body) | `advance/route.ts`: 401 on null auth before parsing | 3 advance rows: 401 on the no-header target (79) |
| B5-answer-service-auth-first (rejected alternative: service auth and lookup before body) | `answer/route.ts` | 3 answer rows: 404 (79) |
| B6-role-before-body (rejected alternative: role check before body) | `advance/route.ts` | player advancing from answering: 403 `not_host` (79) |
| C1-strict (rejected alternative: reject unknown keys) | `schemas.ts`: `z.strictObject` | strip test: newRoom 201 (94) |
| C2-loose-and-spread | `schemas.ts` `z.looseObject` and `service.ts` `...req` in doc | strip test: doc contains "Zebulon" (219) |
| C3-wrong-id-returned | `route.ts`: upper-cased roomId | strip test: `doc` not null (218) |
| P1-null-auth-as-host | `service.ts`: null auth treated as an unverified host | 6 rows (no header, `Bearer abc` × 3 routes) (79) |
| P2-case-insensitive-scheme (rejected alternative) | `auth-header.ts` | 3 lowercase-`bearer` rows: 200 or 409 (79) |
| P3-unknown-player-as-host | `service.ts` | 3 unknown-player rows (79) |
| P4-no-player-token-check | `service.ts` | 3 wrong-player-token rows (79) |
| P5-no-host-token-check | `service.ts` | 3 wrong-host-token rows (79) |
| J1-password-ignored | `service.ts` | join wrong password: 201 (79) |
| J2-name-before-password (rejected alternative: name check before password) | `service.ts` | wrong password with blank name: 400 (79) |
| J3-raw-name-fallback | `service.ts` | right password with blank name: 201 (79) |
| R1-case-sensitive-handler-check (rejected alternative: handler checks the raw id) | `state/route.ts` | upper-case id: 404 (86) |
| R2-handlers-400-bad-id (rejected alternative: handler validates the id itself) | all 4 `[roomId]` routes | 4 bad-pattern rows: 400 (79) |
| R3-missing-room-401 | `service.ts` `loadRoom` | 4 no-room rows: 401 (79) |
| S1 to S6 | `service.ts`: drop the `not_host`, `name_taken`, `already_answered` (returns view), `roundIndex` compare, `matchesFrom`, and `MIN_PLAYERS` checks | each service-error row on its own `expectError` (79): 200/503/200/200/500/200 |
| F1-deps-outside-try (rejected alternative) | all 5 routes: `getGameDeps()` above the `try` | 5 store-unavailable rows: the handler throws the `GameError` instead of returning a response |
| F2-stack-in-body | `errors.ts`: message includes the stack | 5 rows: body `toEqual` (357) |
| F3-deps-before-body (rejected alternative: store before body) | 4 POST routes: `getGameDeps()` first in the `try` | 4 rows: 503 instead of 400 (79) |
| F4-internal-message-leak | `errors.ts`: internal message is `err.message` | 5 rows: `not.toContain("secret-host")` (385) |
| F5-unknown-as-503 | `errors.ts` | 5 rows: expectError internal (79) |
| F6-no-console-error | `errors.ts` | 5 rows: errorSpy (386) |
| G-view-keys / G-round-keys | `rules.ts`: extra field | flow: view keys (419); round keys (422) |
| G-reveal-null | `rules.ts`: `reveal: null` | flow: reveal iff (423) |
| G-doc-leak (handler forwards the store doc) | `state/route.ts` | flow: secrets loop, "passwordHash" (424) |
| G-accepted-leak | `state/route.ts`: adds the prompt's answers | flow: secrets loop, "New York" (424) |
| G-next-prompt-leak (handler adds a field) | `state/route.ts`: adds next prompt text | flow: other-prompt loop (426) |
| G-prompt-wrong / G-second-prompt-wrong | `rules.ts`: prompt upper-cased (all / index > 0) | flow: round 0 prompt (437); round 1 prompt (461) |
| G-myAnswer-null | `service.ts` | flow: Ann's myAnswer (444) |
| G-myAnswer-other | `service.ts`: myAnswer = the first stored answer | flow: Ben's state contains Ann's text (447) |
| G-host-sees-answers | `state/route.ts`: host view carries answers | flow: host state contains Ann's text (448) |
| G-no-finalize-on-answer | `service.ts` | flow: phase `revealed` after the last answer (420) |
| G-reveal-round-index | `answer/route.ts` | flow: `reveal.roundIndex` (455) |
| G-reveal-no-answers | `service.ts`: reveal built from `{}` | flow: reveal answers (456) |
| G-no-deadline-close | `rules.ts`: `shouldCloseRound` ignores the deadline | flow: phase after the deadline read (420) |
| G-reveal-wrong-round-answers | `service.ts`: reveal reads round 0 answers | flow: closed round entries all null (465) |
| G-end-off-by-one | `service.ts` | flow: advance to ended is 500 (86) |
| G-join-after-end | `service.ts` | flow: join after end gives 201 (79) |

Two assertions that no break could fail on their own check were deleted before the report:
- A state-view `not.toContain("Zebulon")` in the strip test. The stored-doc check fails first under any break that would store the name.
- An `expect(id).not.toBe(roomId)` guard in the room-id rows.

## Codegen, build, lint

- codegen: not set.
- `npm run lint && npm run typecheck` (REPO `commands.lint`): passes with 0 issues.
- Criterion 1's literal `npm run lint && npx tsc --noEmit` with no `.next` directory: eslint passes, and tsc prints exactly one error: `src/app/layout.tsx(10,50): error TS2304: Cannot find name 'LayoutProps'`. That file is already on main (`git show origin/main:src/app/layout.tsx` uses `LayoutProps<"/">`), and this ticket does not touch it. None of the new files produces a tsc error: no handler depends on a generated type. The REPO.md lint command passes because it runs `next typegen` first. **Review should decide whether this counts as meeting criterion 1.** The ticket's description of `commands.lint` is out of date against REPO.md.
- `npm run build` with no store env set (the vars were unset explicitly; none were set): passes. Route table line for state: `└ ƒ /api/rooms/[roomId]/state`. All five API routes are `ƒ` (Dynamic, server-rendered on demand).
- `npm test`: passes, as above.
- `git diff --stat origin/main...HEAD` lists only the 9 new files. The build, typegen, and test runs left no tool changes.

## Invariant check

- **Room password gate**: upheld. state, answer, and advance pass the parsed header, null included, straight to the service. No handler reads a room, and no route loads room state by room id alone.
- **No answer shown before the reveal**: upheld. Handlers return the service's `RoomView` unchanged. The flow test checks that other players' text is absent while answering.
- **Prompts stay hidden until played**: upheld. Handlers add no field and read no prompt.
- **One server-side matching function**: upheld. Handlers import neither `normalize.ts` nor `match.ts` and compare no answers.

## Unverified assumptions added

None. The two already in the ticket still stand:
- The `ƒ` classification: the build route table above now confirms it.
- `Cache-Control` surviving on Vercel: the unit tests read it off the returned `Response` only.

## Out-of-scope findings

- `src/app/layout.tsx:10` uses the generated global `LayoutProps<"/">`. A bare `tsc --noEmit` in a fresh checkout (no `.next`) therefore fails. This is harmless under REPO.md's `npm run typecheck`, which runs `next typegen` first. But any criterion or CI step that runs plain `npx tsc --noEmit` without typegen will fail on main.
- Sandbox note: `npm ci` needs `--cache` pointed at a writable directory (`~/.npm/_cacache` is read-only).
