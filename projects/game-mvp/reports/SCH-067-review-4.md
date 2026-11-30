# SCH-067 review 4

- Branch `sch-067-keep-screen-awake`, tip `ec6e940bcc19e27b2262fa02d090cd6bea5c225a`, base `origin/main` (a331609). Full review, the first review of this id (earlier reports: ticket-1, spec-gate-2, implementer-3; no bounce).
- Scratch: `worktrees/review-sch-067-keep-screen-awake`, `npm ci` run there.

## Blocking findings

None.

## Acceptance criteria

1. pass: `use-wake-lock.test.tsx:70-80`. The inactive hook makes no request (T:74). The active one makes one `"screen"` request (T:78-79). The record shows breaks failing each of these lines.
2. pass: T:82-91 covers the re-request after a browser release followed by visible. T:88 checks that nothing is requested while hidden, and T:90 checks exactly one new request. T:93-99 (held) and T:101-106 (pending) check that no second request is made. The guards are `held !== null || pending` in `use-wake-lock.ts:20`.
3. pass: three cases are covered. Deactivate releases (T:119-131), unmount releases (T:133-143), and a sentinel that resolves after the stop is released (T:145-161, the `cancelled` branch in `use-wake-lock.ts:24-27`). The deactivate and unmount tests also check that no request follows the stop.
4. pass: the unsupported case is T:165-170, the rejected request T:172-178, and the rejected release T:180-189. The code paths are the `"wakeLock" in navigator` guard, the `catch` in `acquire`, and `releaseQuietly`.
5. pass: `use-room-state.test.tsx:548-564` steps through null view, lobby, answering, then revealed, and checks for no request, then a request, then a release. The ended phase is checked at RT:566-570. The Bug regression record shows a failure at the base on RT:557, the assertion that names the bug ("expected 1 times, got 0").
6. pass: I ran these in the scratch. `npm run lint` and `npm run typecheck` are clean. `npm test` passed 54 files, 1761 tests (63 skipped), and that includes `use-room-state.imports.test.ts`. The implementer's report records `npm run build` passing; I did not re-run it.
7. pass: see Invariants.

## Invariants touched

- Room password gates the room: holds. There is no new endpoint and no new state read; the hook reads only `view.phase`.
- No answer shown before the reveal: holds. Nothing new is rendered.
- One server-side matching function: holds. No answers are compared.
- Prompts stay hidden until played: holds. The payload is unchanged.

## Spec checklist

The Contracts, Scope, Naming, and Game rules items all hold. There is no new key surface. Nothing listed as Out of scope (CONTEXT.md, PROJECT.md, ticket) is implemented: the lock is held only in `answering`, with no setting and no message. The ticket has no open questions and the diff adds no invented constant. The name `useWakeLock(active)` states intent.

## Mutation record

- `mutation-items.sh` was run over `origin/main` at the task checkout. It printed `at ec6e940bcc19e27b2262fa02d090cd6bea5c225a c3d3daf3b9a0c3e2`, the same hash quoted in implementer-3's Mutation checks.
- There is no acceptance-test report for this id.
- Every assertion item the script printed has a row whose failing line is that item's own:
  - RT:550, 553, 557, 558, 559, 563, 569.
  - T:74, 78, 79, 88, 90, 98, 105, 112, 114, 125, 128, 130, 137, 140, 142, 152, 160, 177, 187, 188.
  - T:166 failed on T:169, the closing line of the same `expect(() => ...)` block.
- The record includes a rejected-alternative break: a request on any visibilitychange (T:88).
- The record includes a break that reproduces the base: active `false` (RT:557).
- No pre-existing test was edited. The rule for existing tests is "none".

## Bot reconciliation

REPO.md has no `reviewBot` block, so this was skipped.

## UI inspection

Not run. The diff changes no rendered UI: it adds a client hook and one call inside `useRoomState`.

## Correctness notes (checked, no defect)

- The hook order is stable. `useWakeLock` is called unconditionally, after the render-phase `setState` on a key change.
- On a terminal error, `RoomGate` swaps out `ActiveRoom` (`room-screen.tsx:59-61`), so the hook unmounts and releases the lock. A stale `answering` view after `stop()` does not keep the screen on.
- StrictMode double effects: the first effect's request resolves after its cleanup has set `cancelled`, so its sentinel is released. Nothing leaks.
- The only caller is `room-screen.tsx:102` (a `"use client"` file). Hosts and players get the same behavior.
- Every-diff checklist:
  - No Next.js API is used.
  - The diff adds no `"use client"` file. `use-wake-lock.ts` imports only `react`, matching `use-mounted.ts`.
  - The Suspense item does not apply.
- Doc claims: the JSDoc and the three comments in `use-wake-lock.ts` hold against the code. The `catch` blocks are at lines 6-8 and 33-35, and the release listener at lines 30-32.

## Non-blocking notes

- `use-room-state.ts:196`: the `state.key === key` conjunct is redundant. A `setState` during render makes React re-render before commit, so no effect commits with a stale key. It is harmless.
- `use-wake-lock.test.tsx:119-161`: the four release tests are two shapes (held, late-resolving) run under two stop triggers (deactivate, unmount). They could be one `it.each` over a `stop` row. No pattern repeats three or more times, so this is not blocking.
- `use-room-state.test.tsx:566-570`: the test does not assert that the ended view was applied (for example `result.current.view?.phase === "ended"`) before it asserts no request. The poller applies every ok result unconditionally (`use-room-state.ts:78`), so the test does exercise `ended` today.
- The import order in `use-room-state.ts:8` puts `@/lib/client/use-wake-lock` after `@/lib/game/limits`. This is cosmetic, and the linter does not enforce an order.

## Coverage

- Files reviewed:
  - `src/lib/client/use-wake-lock.ts`
  - `src/lib/client/use-wake-lock.test.tsx`
  - `src/lib/client/use-room-state.ts`
  - `src/lib/client/use-room-state.test.tsx`
- Siblings compared: `use-mounted.ts`, the existing helpers and visibility stubbing in `use-room-state.test.tsx`, and `room-screen.tsx` (the caller).
- REVIEW.md does not exist.
- LESSONS.md has no entries.
- REPO.md Review checklist: the "Every diff" section was applied. "App UI" does not apply because the diff touches no `src/app/**`. "Shared code" applies to `src/lib/**`, and its only item, about `next.config.ts`, is not touched.
- Not run: the acceptance and browser tests (not this role's job) and the `npm run build` re-run.

## Verdict
verdict: APPROVE
tip: ec6e940bcc19e27b2262fa02d090cd6bea5c225a
