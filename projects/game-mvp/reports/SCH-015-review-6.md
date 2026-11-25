# SCH-015 review (6)

- Ticket: SCH-015, Feature, risk high. Full review (first review of this branch).
- Branch `sch-015-http-api-route-handlers`, tip `ce584349b0a4c1c51da2a1ef8573765a5711db50`. Base: `origin/main` at `999f472`, which is also the merge base.
- Scratch: `worktrees/review-sch-015-http-api-route-handlers`, with dependencies installed by `npm ci`.

**Verdict: REQUEST CHANGES**

The code matches the contract. Every invariant holds, the build route table lists all five routes as `ƒ`, and lint, typecheck, and the tests pass. Two test assertions have no recorded failing break, and four imports go against the REPO.md alias convention.

## Blocking findings

1. `src/lib/game/deps.test.ts:26-27` and `:35` - test - assertions with no failing break in the implementer's record.
   - What: Lines 26-27 (`a.store toBe first`, `b.store toBe second`) are the identity check. Both the test name ("returns the store getRoomStore gave") and criterion 3 ("checks identity") claim it.
     - D1-cache fails at :25, and D1-import fails at :20. No break in `SCH-015-implementer-5.md` fails :26 or :27.
     - Line 35 (`now()` equals the set system time) has no break either. D2-frozen passes :35 and fails only at :39.
   - Why it matters: An assertion whose failure was never seen counts as unproven (common.md, Tests). The identity claim is the criterion's own named check.
   - Direction: Run and record two breaks against the test as written. Change no assertion.
     - Break A, at `src/lib/game/deps.ts:7`: replace `store: getRoomStore()` with `store: { ...getRoomStore() }`.
       - Precondition: `getRoomStore` returns a distinct object (`first`).
       - Expected: `:25` still passes (two lookups). `:26` fails, because the value before the break is `first` and after it is a shallow copy that is `!== first`.
     - Break B, at `deps.ts:7`: replace `now: Date.now` with `now: () => Date.now() + 1`.
       - Expected: `:35` fails, because the value before the break is `1_800_000_000_000` and after it is `1_800_000_000_001`.

2. `src/app/api/rooms/api.test.ts:360` - test - the 503 status assertion has no failing break in the record.
   - What: The test is named "%s returns 503 when the store is unavailable". Its status claim lives only in `expect(res.status).toBe(ERROR_STATUS.store_unavailable)`, and no recorded break fails there:
     - F1 makes the handler throw, so the run fails inside `send` before any assertion.
     - F2 fails the body `toEqual` at :357.
     - F5 fails only the internal rows.
   - Why it matters: The 503 status is the claimed case of this row, and nothing shows the line can catch a wrong status.
   - Direction: Run and record this break. Keep the assertion unchanged.
     - Break: at `src/lib/game/errors.ts` `jsonError`, set `status: code === "store_unavailable" ? 500 : ERROR_STATUS[code]`.
     - Expected: the body at :357 is unchanged and still passes. The five rows fail at :360 (expected 503, received 500).

3. Four `[roomId]` handlers - convention - parent-relative import of the shared helper:
   - `src/app/api/rooms/[roomId]/advance/route.ts:6`
   - `src/app/api/rooms/[roomId]/answer/route.ts:6`
   - `src/app/api/rooms/[roomId]/join/route.ts:5`
   - `src/app/api/rooms/[roomId]/state/route.ts:5`

   - What: Each imports `from "../../http"`. REPO.md "Conventions not captured in styleSources" says: "Import from `src/` through the `@/*` alias".
     - No source file in `src/` uses a `../` import. The only match is a string fixture inside `server-only-boundary.test.ts:73`.
     - Cross-directory imports in siblings use the alias, for example `src/lib/store/index.ts:3` (`@/lib/game/errors`). The handlers themselves use it for every other import.
   - Why it matters: This breaks a stated repo rule, and a maintainer would notice the mix of styles in one import block.
   - Direction: In those four files, change the import to `from "@/app/api/rooms/http"`. `src/app/api/rooms/route.ts:5` (`./http`) imports from its own directory and may stay.

## Spec gaps

None blocking. On criterion 1: the ticket's Scope and criterion 1 quote `commands.lint` as `npm run lint && npx tsc --noEmit`. REPO.md now has `npm run lint && npm run typecheck`, and `typecheck` runs `next typegen && tsc --noEmit` (added in `6728b92`). The ticket text is stale. See the criterion 1 verdict below.

## Acceptance criteria

1. (respec 1) deps, exports, lint/tsc without `.next`, build without env, tests: **pass, judged on the criterion's stated purpose.**
   - `deps.ts:1` is `import "server-only"`. Each `route.ts` exports only its method (read in full).
   - In a fresh scratch with no `.next`, I ran the literal `npm run lint && npx tsc --noEmit`.
     - eslint is clean. tsc prints exactly one error: `src/app/layout.tsx(10,50): error TS2304: Cannot find name 'LayoutProps'`.
     - That file is unchanged from `origin/main` (999f472), which already uses `LayoutProps<"/">`, so the literal command fails on main too, whatever any branch does.
     - None of the 9 new files produces a tsc error. The handlers type the context inline (`http.ts:5`, `RoomRouteContext`) and use no `RouteContext`. That is exactly what the criterion says the command exists to catch ("fails if a handler depends on a generated type such as `RouteContext`").
   - The REPO.md `commands.lint` (`npm run lint && npm run typecheck`) passes with 0 issues.
   - `npm run build` with the four store env vars unset passes.
   - `npm test`: 27 files, 684 passed, 58 skipped, 0 failed.
   - I count the criterion as met. The manager should fix the ticket's stale `commands.lint` quote, and should either file the `layout.tsx` bare-tsc failure to BACKLOG or accept it, since REPO.md's command runs typegen.
2. (respec 1) Build route table marks state `ƒ`: **pass.** My own build printed `└ ƒ /api/rooms/[roomId]/state`, and all five API routes are `ƒ`. It matches the implementer's quoted line.
3. getGameDeps test: **fail (test).** Return identity (:26-27) and the first `now()` value (:35) have no recorded breaks (finding 1). The once-per-call, not-at-import, clock-advance, and same-error checks are recorded (D1-cache, D1-import, D2-frozen, D3-rewrap).
4. Wire statuses and bodies plus `Cache-Control`: **pass.**
   - The `send` helper at `api.test.ts:73` asserts `no-store` on every response.
   - CC1 (success path) and CC2 (error path) are recorded, and so are the W1 to W5 breaks.
5. Body validation precedes auth and lookup: **pass.**
   - 12 rows × 3 targets, plus the player advancing from `answering`.
   - Recorded breaks: B1 to B6, including rejected alternatives for lookup-first, auth-first, service-first, and role-first.
6. Create strips unknown keys: **pass.** C1 to C3 are recorded.
7. Password gate at HTTP: **pass.**
   - 18 rows, each compared by whole-body `toEqual`, so a body with a view field fails.
   - The join rows cover the password-before-name order.
   - P1 to P5 and J1 to J3 are recorded.
8. Room id handling in the service: **pass.** The upper-case id reaches the room. Bad-pattern and unknown ids give 404 on all four routes. R1 to R3 are recorded.
9. Service errors map through `ERROR_STATUS`: **pass.** S1 to S6 are recorded.
10. Failure paths: **fail (test).**
    - The 503 status assertion has no recorded break (finding 2).
    - These parts pass: 400-before-store, valid-body 503 body, 500 `internal` without the message, and `console.error` (F1 to F6).
    - The production code is correct: `getGameDeps()` is evaluated inside the `try` on every route.
11. Whole game through the handlers: **pass** (`api.test.ts:397-472`; the G-* breaks are recorded).
12. (respec 1) Secrecy at HTTP: **pass.**
    - `check` searches the raw text of every state, answer, and advance body for every hash name, every hash value, the host token, every accepted answer, and every non-current prompt.
    - Ann's answer is absent from Ben's and the host's state while the round is `answering`.
    - G-doc-leak, G-accepted-leak, G-next-prompt-leak, G-myAnswer-other, and G-host-sees-answers are recorded.
13. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- **Room password gate**: holds.
  - `state/route.ts:13`, `answer/route.ts:15`, and `advance/route.ts:15` pass `parseAuthHeader(...)`, null included, straight to the service.
  - No handler reads the store. `getGameDeps()` is only passed into the service call.
  - Join passes the body with the password to `joinRoom`.
- **No answer shown before the reveal**: holds. Handlers return the service result through `jsonResponse` unchanged (`http.ts:20-25`).
- **Prompts stay hidden until played**: holds. No handler adds a field or reads a prompt.
- **One server-side matching function**: holds. No handler imports `normalize.ts` or `match.ts` or compares answers.

spec-checklist: Key-surface names match the design. Nothing out of scope is implemented. No open question is answered with a constant. Every new route handler that reads a room goes through the service's credential check. No room-state payload is constructed in the handlers.

Contracts: handler order and steps match design Contracts > HTTP API exactly. `deps.ts` matches Environment (`{ store: getRoomStore(), now: Date.now }`, no module state). Handlers take no `runtime` or `dynamic` export.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `api.test.ts:190`: the body-validation rows run their three targets in order: unknown room, existing room, no header. Every realistic lookup-first break fails on the unknown-room target first, so no recorded break fails on the existing-room target alone. The test still catches those breaks. I am not blocking on it.
- `api.test.ts:242`: the "with no view" claim is carried by the whole-body `toEqual` at :79. The P* breaks fail that line on status, not on an extra field. Because the comparison is structural, it would also fail on an added view field.
- `api.test.ts:391`: `"players","promptCount"` is missing a space after the comma. It is a formatting nit, and lint passes.
- `src/app/api/rooms/http.ts` is a non-route file colocated under `app/`. Next's project-structure guide ("Colocation") says such files are not routable, and the build table shows no `/api/rooms/http` route.
- Docs: `deps.ts:5` says "Looks the store up on every call, so a store that is unavailable fails each request". It is true against `deps.ts:7` and `src/lib/store/index.ts:28-46`, where production without env throws on every call. No other doc changed.

## Out-of-scope findings

- `src/app/layout.tsx:10` (on main) uses the generated global `LayoutProps<"/">`, so a bare `npx tsc --noEmit` with no `.next` fails on main. REPO.md's `npm run typecheck` runs `next typegen` first and passes. A future criterion that quotes the bare command will hit this failure, so it is a BACKLOG candidate.

## Coverage

- Reviewed in full:
  - production files: `src/lib/game/deps.ts`, `src/app/api/rooms/{route.ts,http.ts}`, and `src/app/api/rooms/[roomId]/{join,state,answer,advance}/route.ts`
  - tests: `src/lib/game/deps.test.ts` and `src/app/api/rooms/api.test.ts`
- Read for context:
  - `src/lib/game/errors.ts` and `src/lib/store/index.ts`, plus the import conventions in `src/lib/store/index.test.ts` and `src/lib/game/service.test.ts`
  - `eslint.config.mjs`
  - design/M1.md sections Modules, Errors, HTTP API, Service, Environment, and Caller tables
  - Next docs `01-app/01-getting-started/15-route-handlers.md` (Cache Components, `params`, `RouteContext`) and `02-project-structure.md` (Colocation)
- Ran:
  - literal `npm run lint && npx tsc --noEmit` with no `.next` (fails only on `layout.tsx`, as above)
  - `npm run lint && npm run typecheck` (pass)
  - `npm test` (pass)
  - `npm run build` with the store env unset (pass; route table quoted above)
- Implementer mutation record: checked against each test item in `SCH-015-implementer-5.md`. Findings 1 and 2 are the gaps.
- REPO.md Review checklist:
  - Every diff: Next API use was checked against the docs. The `cacheComponents` Suspense step does not apply to route handlers, and the build confirms the GET route is dynamic. No `"use client"` file was added.
  - App UI: the diff adds no UI or answer comparison.
  - Shared code: `next.config.ts` is unchanged.
- Not run:
  - UI inspection: the diff has no browser UI.
  - LSP: the tool is not available.
- Not present: REVIEW.md, LESSONS.md entries, exemplars.
