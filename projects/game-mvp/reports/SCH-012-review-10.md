# SCH-012 review (10)

- Branch: `sch-012-room-state-polling-hook`, tip `127ccd37310294275a12e17b9f34209d5d4b91eb`, base `origin/main` (1d0cc14). Full review.
- Scratch: `worktrees/review-sch-012-room-state-polling-hook` (removed after this report).
- Diff: 3 new files: `src/lib/client/use-room-state.ts` (195), `use-room-state.test.tsx` (513), `use-room-state.imports.test.ts` (11).

## Verdict: REQUEST CHANGES

## Blocking findings

1. `src/lib/client/use-room-state.ts:171-172,193` - contract - When the key goes back to an earlier value, the hook returns that key's old snapshot. It does not return the fresh-mount state. State is stored as `{ key, snapshot }`, and line 193 only hides a snapshot whose key differs from the current one. A change of `roomId` or credential never replaces the stored state; only the next poller publish does. Take room A, then room B, then room A again, with B's first call still pending. The stored state is still `{ key: A, snapshot: <A's last snapshot> }`, so the third render shows A's old `view`, `error` and `clockOffsetMs`. The ticket says it should show `null` / `null` / `0`. The old snapshot stays until the new A poller's first settle. I reproduced this with a throwaway probe test in the scratch, since deleted. After `settle(A view, serverNow + 5000)` and then `rerender(B)` and `rerender(A)`, `result.current.view` was the same object as A's old view and `clockOffsetMs` was 4993. The same thing happens for a credential that goes X to Y to X.
   - Why it matters: the Lifecycle rule says a change of `roomId` or credential "resets the hook exactly as a fresh mount does: ... `view` resets to `null`, `error` to `null`, `clockOffsetMs` to `0`". Here a disposed poller's state reaches the caller after a reset. Its `error` can be a code from the old poller, such as `network_error`, or `unauthorized` if it had stopped. The room screen acts on `error` (banner, `clearSession`).
   - Direction: replace the stored state at every key change; do not just mask it. For example, use React's adjust-state-on-prop-change pattern in render: `if (state.key !== key) setState({ key, snapshot: INITIAL })`. Another way is to tag each snapshot with a per-poller generation, not the key string.
   - Test to add: a row or test in the lifecycle block. Settle A's mount call with `answeringView(T0 + 60_000, 7000)`, then assert the precondition `view` non-null and `clockOffsetMs` 7000. Then `rerender` to `OTHER_ROOM` (B's call stays pending), then `rerender` back to `ROOM`. Assert `{ view: null, error: null, clockOffsetMs: 0 }`. Before the fix the values are A's view and 7000; after it they are `null` and `0`.
   - The production change it must fail on: put back the key-only masking at line 193 without the reset, which is today's code. Record that break in the mutation checks.

## Spec gaps

None.

## Acceptance criteria

| Criterion | Verdict | Evidence |
|---|---|---|
| Names, `RoomStateHook` members, typegen+tsc, lint, test; identity test | pass | Exports match design/M1.md:404. `npm run lint`, `npm run typecheck`, and `npm test` (15 files, 393 tests) all passed in the scratch. Identity test at test:113-121; :118 guards that a re-render happened. |
| (respec 1) Cadence | pass | test:124-169: host and player rows, hidden mount, pause then visible with the interval restarted (and the rejected alternative M12), visibility during a flight gives one follow-up. Code at :135-148. |
| Overlap | pass | test:172-176. The tick guard is at :118. |
| (respec 2) refresh | pass | test:179-222: schedule kept (M16), hidden, success and failure rows, three refreshes collapse to one (M22). |
| (respec 3) Ordering | pass | test:225-299. `applyView` takes `++lastSeq` (:153), and `settle` compares before the terminal check (:77-80). Covered by M23 (last response wins) and M28 (stop before compare). |
| (respec 1) applyView side effects | pass | test:301-316. |
| (respec 1) Deadline | pass | test:318-377. Due time is `deadline + ROUND_GRACE_MS + 250 - clockOffsetMs`, using the new view's offset because `update` runs first (:89-91, :109-110). Spent keys use `(index, deadline)` (:102). An overdue deadline fires synchronously (:112). A hidden deadline is dropped and marked spent (:104-108). |
| (respec 2) Failure | pass | test:379-432. `stop` clears the follow-up, interval and deadline (:127-133). `active()` gates visibility, refresh and applyView. |
| (respec 2) Lifecycle | pass on the listed cases; Scope's reset rule fails (blocking finding 1) | test:434-512 cover each listed case. A key that returns to an earlier value is not covered and fails. The "raises no warning" part has no assertion. React 19 does not warn on setState after unmount, so such an assertion could not fail anyway. The code never calls setState after dispose (:75, :152, timers cleared at :161-162). |
| (respec 1) Import test | pass | `use-room-state.imports.test.ts`. The implementer's record M82 shows it fails when `import "server-only"` is added. I checked the comment against `vitest.config.mts` (alias to `src/test/server-only-stub.ts`). |
| No INVARIANTS.md regressions | pass | See below. |

## Invariants

- Room password gates the room (`src/lib/**`): holds. The only read is `fetchRoomState(roomId, credential)` (:66), and the credential is rebuilt from the same `token`/`playerId`/role. No other read path.
- One server-side matching function (`src/**`): holds. Nothing compares or normalizes answers; the `RoomView` is stored unchanged.
- Prompts stay hidden until played (`src/**`): holds. The hook holds only the server's `RoomView`, with no prompt list.
- No answer shown before the reveal: not touched (no UI).

## Contract checks

- spec-checklist: names match CONTEXT/design. Nothing out of scope. No invented constants (`250` is the design's literal, named `DEADLINE_MARGIN_MS`, and its comment is true per design finalize trigger M1.md:519). No dead enum values. No matching or prompt-list items touched. No route or action added.
- Scope: no change to `api.ts`, `session.ts`, `vitest.config.mts`, `src/lib/game/**` or `src/lib/store/**`. `clearSession` is not called. No retry or backoff.
- Imports: `react`, `@/lib/client/api`, `@/lib/game/limits`, and `@/lib/game/types` only. No `server-only`, no `node:`, no store.
- Pre-existing tests edited: none.
- Mutation record (implementer-9): every assertion line in the added tests has a break in the table, with two exceptions. The data guards at test:467 and :468 are not listed for :467. Reading the code, M24 (offset 0) and M35 (error not set) both fail :467, and the report's Method states that every assertion line has a break failing on it, so I accept it. The `settle` helper guard at :79 is setup and not an item.
- Doc claims: all four checked against the code; true.

## Linter

`npm run lint && npm run typecheck`: 0 issues (eslint-config-next core-web-vitals and typescript, including the react-hooks rules).

## Review bot

None: `REPO.md` has no `reviewBot` block.

## Conventions

- Tests follow `api.test.ts`: module-level fixtures, `beforeEach`/`afterEach`, `it.each` rows. Repeated setup goes through the `setup`/`settle`/`advanceTo`/`setVisibility` helpers and the `makeView`/`answeringView` builders. I found no copied blocks that should be table rows.
- No `"use client"` directive, the same as its siblings `api.ts` and `session.ts`; the consuming components carry it. Imports use the `@/*` alias.
- No REVIEW.md. LESSONS.md has no entries.

## Correctness (other than finding 1)

- Ordering, one call in flight, follow-up after success or failure, terminal discard, and dispose all check out by tracing `start`/`request`/`settle`.
- An overdue deadline that fires inside `settle` while a follow-up is marked starts the deadline call first, then re-marks the follow-up to run after it. Calls stay sequential and never concurrent. One extra request, harmless.
- The effect deps `[key, roomId, playerId, token]` include `key`, which is derived from the others. That is redundant but harmless.

## REPO.md review checklist

- Every diff: no Next.js API used; no component reading request data; no `"use client"` file added.
- App UI: not touched.
- Shared code: `src/lib/**` touched, but `next.config.ts` is unchanged, so its single item does not apply.

## UI inspection

Not run: the diff has no UI.

## Non-blocking notes

- `applyView` compares `v.roomId !== roomId` exactly (:152), while server views carry the lowercased id. This is correct per the ticket and design M1.md:569. SCH-016 already requires `RoomScreen` to pass the lowercased id. No action here.
- The hook assumes `fetchRoomState` never rejects, which is `api.ts`'s contract. A rejection would leave `inFlight` set and stop polling silently. The implementer flagged this too.

## Coverage

- Reviewed in full: the three changed files.
- Read for context: `src/lib/client/api.ts`, `session.ts`, `api.test.ts`, `src/lib/game/limits.ts`, `types.ts`, `server-only-boundary.test.ts`, `vitest.config.mts`, `eslint.config.mjs`, the design/M1.md Polling and Contracts rows, and the SCH-016 ticket (roomId lowercasing).
- Ran in the scratch: `npm ci`, lint, typecheck, `npm test`, and one throwaway probe test for finding 1 (deleted; not committed).
- Not run, per instructions: mutations, acceptance, and browser tests.
