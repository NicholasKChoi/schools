# SCH-012 implementer report (9)

## Summary

- Ticket: SCH-012, add the room state polling hook (first pass, no Rework sections).
- Branch: `sch-012-room-state-polling-hook`, base `origin/main` (1d0cc14).
- Tip: `127ccd37310294275a12e17b9f34209d5d4b91eb` (one commit, not pushed).
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-012-room-state-polling-hook`.
- The checkout did not exist before `checkout.sh task`, so the own-commit check was skipped as its Skips rule allows.
- Status: **needs_review**.

## Files touched

- `src/lib/client/use-room-state.ts` (new, 195 lines). Contains `useRoomState` and `RoomStateHook`, plus a non-exported `startPoller` closure that holds the poll loop, sequence ordering, follow-up, deadline timer, visibility handling, stop and dispose. The hook keys its state on `[roomId, playerId, token]`. On a key change it returns the initial snapshot in the same render and starts a new poller.
- `src/lib/client/use-room-state.test.tsx` (new). Uses jsdom, `renderHook`, fake timers with `Date` faked, a mocked `@/lib/client/api` whose calls the test settles by hand, a mocked `@/lib/client/session`, and the `makeView` and `answeringView` builders.
- `src/lib/client/use-room-state.imports.test.ts` (new). Makes `server-only` throw via `vi.resetModules` and `vi.doMock`, then imports the hook dynamically with its real imports.

The hook imports only `react`, `@/lib/client/api` (`fetchRoomState`, `ApiResult`, `ClientErrorCode`), `@/lib/game/limits` (`POLL_INTERVAL_MS`, `ROUND_GRACE_MS`) and `@/lib/game/types` (`RoomView`, `Session`). It has no `"use client"` directive, the same as its siblings `api.ts` and `session.ts`.

## Tests

`npx vitest run src/lib/client/use-room-state`: 2 files, 43 tests, all passed. Full `npm test`: 15 files, 393 tests, all passed.

What the tests encode:
- **Identity:** `applyView` and `refresh` keep the same identity across re-renders.
- **Cadence:**
  - Host and player sessions (rows) each make one call at mount and one more at `POLL_INTERVAL_MS`, not before it.
  - A mount while hidden still makes the mount call, and no interval calls follow.
  - While hidden, no calls. On becoming visible, one immediate call, and the next tick comes `POLL_INTERVAL_MS` after it. This is checked against the rejected alternative of keeping the old schedule.
  - Becoming visible during a flight becomes one follow-up, never a concurrent call.
- **Overlap:** a pending call held across 3+ intervals keeps the call count at one.
- **refresh:**
  - While visible and idle, it calls at once and the interval keeps its schedule.
  - While hidden and idle, it calls at once.
  - During a flight it gives one follow-up after a success and after a failure (rows).
  - Three refreshes during one flight give one follow-up.
- **Ordering** (each case is: poll pending, then `applyView(v)`, then the poll settles):
  - A poll success is dropped: `view`, `clockOffsetMs` and the deadline call stay those of `v`. The poll's view has a different `serverNow` and an earlier deadline.
  - A `network_error` is dropped: `error` stays null and the cadence continues.
  - `unauthorized` and `room_not_found` (rows) are dropped: `error` stays null, the view is kept, the next tick calls, and `refresh` and a later `applyView` still work.
  - `applyView` clears a transient error.
  - `applyView` is a no-op after `room_not_found` and with a different `roomId` (rows).
- **applyView side effects:** with a flight pending and a follow-up marked, `applyView` starts no call. The follow-up still runs, and its later-numbered view replaces the applied one. The interval tick time does not move.
- **Deadline:**
  - Fires once at `deadline + ROUND_GRACE_MS + 250` converted with a 7000 ms offset (none at 1 ms before, one at it). Re-applying the same `(index, deadline)` after it fires gives no second call.
  - A view that leaves `answering` cancels it.
  - A later deadline in the same round, or the next round (rows), schedules again after a fire.
  - An overdue deadline fires at once.
  - A deadline due while hidden is dropped, and stays spent after becoming visible.
- **Failures:**
  - `unauthorized` and `room_not_found` (rows) set `error` and keep `view`. After that, no call comes from the deadline, ticks, `refresh`, or visibility, and `clearSession` is never called.
  - A follow-up marked during the terminal flight is discarded (rows).
  - `store_unavailable` 503, `internal` 500 and `network_error` 0 (rows) keep the view, set `error`, and keep the cadence. The next success clears `error` and sets the view.
- **Lifecycle:**
  - No timer fires after unmount, and a response that settles after unmount starts nothing.
  - An equal-valued new session object makes no extra call.
  - A `roomId`, token or role change (rows): resets `view`, `error` and `clockOffsetMs`; polls the new target at once with the new arguments; ignores the old call's late success; and shows the new target's response.
  - A credential change clears a stop: `error` goes to null, and `refresh` and ticks resume.
  - A `roomId` or credential change (rows) with the old call pending and a follow-up marked: the new call starts at once; the old settle starts nothing; a tick while the new call is pending is skipped; the old follow-up never runs; the next tick polls.
- **Import:** with `server-only` throwing, the hook module imports with its real imports.

No acceptance spec was added or edited (`acceptanceHarness` is empty, and no criterion names one).

## Pre-existing tests edited

None.

## Doc claims

- `use-room-state.ts` `DEADLINE_MARGIN_MS` comment: "Margin past the server's grace window, so the deadline poll arrives after the round can close."
  - True because `scheduleDeadline` sets the due time to `deadline + ROUND_GRACE_MS + DEADLINE_MARGIN_MS`, and the design's finalize trigger is `now >= deadline + ROUND_GRACE_MS`.
- `use-room-state.test.tsx` `answeringView` comment: "An `answering` view built now by a server `offsetMs` ahead, whose deadline call is due at client time `dueAt`."
  - True because the builder sets `serverNow = Date.now() + offsetMs` and `deadline = dueAt + offsetMs - (ROUND_GRACE_MS + 250)`.
- `use-room-state.imports.test.ts` comment: "Vitest aliases "server-only" to an empty stub, so without this throwing mock a server-only import passes silently."
  - True because `vitest.config.mts` sets `resolve.alias["server-only"]` to `src/test/server-only-stub.ts`.
- Commit message body: polls on an interval while visible, at most one request in flight, ordering by request sequence, one extra poll after a round's deadline, and a stop on `unauthorized` or `room_not_found`.
  - Each is true in `startPoller`, in `startInterval`, `request`, `settle`, `scheduleDeadline` and `stop` respectively.

## Pinned outputs

None. The ticket asks to pin no engine output.

## Mutation checks

**Setup**
- Ran in scratch checkout `mutate-SCH-012`, created by `checkout.sh scratch ... mutate-SCH-012 sch-012-room-state-polling-hook sch-012-room-state-polling-hook`.
- Provisioning: `npm ci` through `run.sh`. No codegen or acceptance setup is configured.
- The task tree was clean and committed at each recording, so nothing needed copying.

**Tree records**
- `tree-record.sh` before the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After `checkout.sh remove`: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.
- An earlier round ran on commit 548c902. It found two survivors and three assertions that no break failed. The fixes:
  - Removed the redundant `&& !stopped` in `settle`, since `stop()` clears the follow-up.
  - Removed a redundant `followUp = false` in `dispose`, since a disposed settle returns early.
  - Changed the "role" row to keep the token constant.
  - Added breaks M83 and M84.
- The scratch was then removed and recreated for the final round on 63896c5, with a fresh record taken before (same hash).

**Method**
- A runner script applied each break to `src/lib/client/use-room-state.ts` (one break at a time) and ran both test files with the JSON reporter.
- After each break it ran `git checkout -- <file>` and then `git diff --exit-code`, which passed every time ("CLEAN" was printed after the run).
- The final round ran all 84 breaks, and every break failed at least one test.
- Each test-file assertion line has at least one break that fails on that line itself. Line 79 is the `settle` helper's call-count guard; failures there are not counted as any item's own check.
- After the final round, the only change was the wording of the comment in the imports test (no code). Lint and that test passed after it.

**Breaks and the item each failed on its own line** (`use-room-state.test.tsx:<line>`; rows named where the item is a row)

| Break (production edit) | Item and failed check |
|---|---|
| M01 `applyView` without `useCallback` | identity :119 `applyView` toBe |
| M02 `refresh` without `useCallback` | identity :120 |
| M03 poller publishes nothing | identity :118 view changed (also many others) |
| M04 interval only for host | cadence player row :134 |
| M05 interval only for player | cadence host row :134 |
| M06 poll always sends a host credential | cadence player row :129 (args); role-change row :471 |
| M07 interval `POLL_INTERVAL_MS - 1` | cadence :132 (both rows); pause :157; refresh :187; applyView side-effect :313 |
| M08 no mount call while hidden | hidden-mount :140 |
| M09 interval started while hidden at mount | hidden-mount :143 |
| M10 interval not stopped on hide | pause :152 |
| M11 no immediate call on visible | pause :154; deadline-hidden :372 |
| M12 rejected alternative: interval keeps its old schedule, ticks filtered by visibility | pause :157 |
| M83 interval not restarted on visible | pause :159 |
| M13 visibility call runs concurrently | visible-in-flight :166 |
| M14 visibility call dropped during a flight | visible-in-flight :168 |
| M15 tick ignores the in-flight call | overlap :175; lifecycle abandon rows :507 |
| M16 rejected alternative: refresh restarts the interval | refresh :189 |
| M17 refresh never starts a call | refresh :184; hidden refresh :197; ordering terminal rows :269; stop-cleared :489 |
| M18 refresh ignored while hidden | hidden refresh :197 |
| M19 follow-up only after success | refresh failure row :208 |
| M20 follow-up only after failure | refresh success row :208; collapse :219; applyView side-effect :308 |
| M21 `request` always starts (no follow-up) | refresh rows :206; visible-in-flight :166; applyView side-effect :306; lifecycle abandon :503 |
| M22 rejected alternative: each refresh queues its own follow-up | collapse :221 |
| M23 rejected alternative: last response wins | ordering success :237; transient :248; terminal rows :261 |
| M24 offset recorded as 0 | ordering :238; deadline :323 |
| M42 offset sign flipped | ordering :238; deadline :323 |
| M25 dropped success still reschedules the deadline | ordering :240 |
| M26 `applyView` does not schedule the deadline | ordering :242 |
| M27 dropped failure stops the interval | ordering transient :252 |
| M28 rejected order: terminal stop before the sequence comparison | ordering terminal rows :261 |
| M29 dropped failure clears the view | ordering terminal rows :262 |
| M30 dropped terminal code silently stops the interval | ordering terminal rows :266 |
| M31 dropped terminal code sets stopped but keeps the interval | ordering terminal rows :269 |
| M32 dropped terminal code blocks later `applyView` | ordering terminal rows :272 |
| M33 `applyView` keeps the previous error | applyView clears error :282 |
| M34 `applyView` no-op | applyView clears error :281 |
| M35 transient failure does not set error | :278; failures transient rows :423 |
| M36 `applyView` works after a stop | after room_not_found row :297 |
| M37 `applyView` accepts another room's view | different roomId row :297 |
| M38 `applyView` starts a call | side-effect :306 |
| M39 `applyView` cancels the follow-up | side-effect :308 |
| M40 follow-up numbered when marked, not when started | side-effect :311 |
| M41 `applyView` restarts the interval | side-effect :315 |
| M43 deadline ignores the clock offset | deadline :327 (the call comes at the raw client time instead) |
| M44 deadline without the grace window | deadline :325; reschedule rows :351; hidden :370 |
| M45 spent-pair check removed | deadline :329; hidden :375 |
| M46 a view leaving `answering` keeps the pending deadline | cancel :338 |
| M47 deadline keyed on round index only | later-deadline row :353 |
| M48 one deadline call per hook ever | both reschedule rows :353 |
| M49 overdue deadline waits for a timer | overdue :360 |
| M50 deadline fires while hidden | hidden :370 |
| M51 hidden-dropped deadline not spent | hidden :375 |
| M52 stop does not set error | stop rows :389; stop-cleared :483 |
| M53 stop clears the view | stop rows :390 |
| M54 stop leaves the deadline | stop rows :392 |
| M55 stop leaves the interval | stop rows :394 |
| M56 `refresh` works after a stop | stop rows :396 |
| M57 visibility works after a stop | stop rows :399 |
| M58 hook calls `clearSession` on a terminal code | stop rows :400 |
| M59 `room_not_found` not terminal | room_not_found rows :392 and :410 |
| M60 `unauthorized` not terminal | unauthorized rows :392 and :410 |
| M61 stop keeps the marked follow-up | discard rows :410 |
| M62, M63, M64 `store_unavailable` / `internal` / `network_error` made terminal | the matching transient row :426 |
| M65 transient failure drops the view | transient rows :424; reset rows :468 |
| M66 success leaves error set | transient rows :429; applyView :282 |
| M67 success keeps the first view | transient rows :430 |
| M68 dispose leaves the interval | unmount timers :440 |
| M69 dispose leaves the deadline | unmount timers :440 |
| M70 settle after dispose not ignored | settle-after-unmount :447; abandon rows :505 |
| M71 effect re-runs on a new session object | equal-valued session :454 |
| M72 roomId change does not reset | roomId reset row :470; roomId abandon row :503 |
| M73 token change does not reset | token row :470 |
| M74 role/playerId change does not reset | role row :470 |
| M84 rejected alternative: only roomId resets | token and role rows :470; stop-cleared :485; credential abandon row :503 |
| M75 new poller uses the mount-time room and credential | reset rows :471 |
| M76 returned state not keyed to the current target | reset rows :472; stop-cleared :486 |
| M77 old responses not ignored, tagged with the current key | reset rows :474 |
| M78 snapshots tagged with the mount-time key | reset rows :477 |
| M79 `stopped` shared at module level | stop-cleared :489 |
| M80 no interval at all | stop-cleared :492; abandon rows :511 |
| M81 follow-up shared at hook level | abandon rows :509 |
| M82 `import "server-only"` added to the hook | imports test (`use-room-state.imports.test.ts`) fails at import |

**Stated choices and the alternatives substituted**
- Last-response-wins: M23.
- Terminal stop before the comparison: M28.
- Interval restarted on visible, against the old schedule: M12.
- Refresh leaves the schedule, against restarting it: M16.
- One follow-up, against a queue: M22.
- Deadline keyed by the `(index, deadline)` pair, against index only or once per hook: M47 and M48.
- Offset-converted time, against the raw client time: M43.
- Credential reset, against roomId-only reset: M84.

**Assertion removed:** `expect(polled.serverNow).not.toBe(applied.serverNow)`, a test-data guard. No production break can fail it; the offset assertion :238 covers the difference.

## Codegen, build, lint

- Codegen: not configured.
- `npm run build`: passed. It needs network access to `fonts.googleapis.com` and `fonts.gstatic.com` for `next/font` in `src/app/layout.tsx`. The sandbox blocked those hosts on the first try, and the run passed once they were allowed.
- `npm run lint && npm run typecheck`: 0 issues.
- `npm test`: 393 passed.
- `git diff --stat origin/main` shows only the 3 new files. Tool runs changed no other file.

## Invariants

- **Room password gates the room:** upheld. The hook reads state only through `fetchRoomState(roomId, session)` (bearer header via `formatAuthHeader` in `api.ts`) and has no other read path.
- **One server-side matching function:** upheld. The hook never compares or normalizes answers. It stores the server's `RoomView` object unchanged.
- **Prompts stay hidden until played:** upheld. The hook holds only the `RoomView` it receives, and no prompt list.
- **No answer shown before the reveal:** not applicable (no UI).

## Unverified assumptions added

None. The ticket's existing list covers the fakes the tests use: jsdom `visibilityState` and `visibilitychange`, React effect cleanup, and fake timers with `Date`. The `vi.doMock("server-only")` interception of the aliased module is test tooling, not production behavior, and M82 shows it works.

## Out-of-scope findings

- The hook assumes `fetchRoomState` never rejects, which is its documented contract (`api.ts` `request` catches fetch and JSON errors). If a future change let it reject, the in-flight flag would stay set and polling would stop silently.
- Under React StrictMode in development the effect mounts twice, so a dev session makes two mount calls. The first poller is disposed and its response ignored. This is expected and needs no action.
- `next build` needs network access to Google Fonts (`src/app/layout.tsx`, `next/font/google`). A sandboxed or offline build fails until those hosts are allowed. This is environmental, not a code bug.

## Status

needs_review
