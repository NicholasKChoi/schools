# SCH-012: Add the room state polling hook

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M1
- **Priority**: high
- **Risk**: high
- **Invariants**: Room password gates the room (Scope path `src/lib/client/use-room-state.ts` matches `src/lib/**`; the hook reads state only through `fetchRoomState` with the session's bearer header and adds no read path that skips it); One server-side matching function and Prompts stay hidden until played (their `src/**` paths match; the hook stores and returns the server's `RoomView` unchanged, never compares or normalizes answers, and holds no prompt list)
- **Unverified assumptions**: `document.visibilityState` reflects tab visibility and `document` fires `visibilitychange` when it changes, and React runs an effect's cleanup on unmount and before a re-run with changed dependencies (the tests drive visibility by redefining the property and dispatching the event on jsdom, and fake the timers and `Date`)
- **LOC estimate**: 150 (business logic only: `use-room-state.ts` with the poll loop, sequence ordering, refresh follow-up, deadline timer, visibility handling, and stop rules; tests excluded)
- **Depends on**: SCH-008
- **On merge**: none
- **Source**: design/M1.md Modules (`src/lib/client/use-room-state.ts`), Contracts > Client contracts (`useRoomState`, `RoomStateHook`), Behavior rules > Polling; design question 8; plans/M1.md outline J; M1.2

## Context

Every phone, the host's included, learns the room's state only by polling `GET /api/rooms/<roomId>/state`; this ticket gives the room screen and the round and host controls one hook that runs that loop and decides which `RoomView` the screen shows. Which view wins depends on the order requests start and settle (an older response arriving late must not replace a newer view, and a `refresh()` after a `stale_state` advance must read state requested after the failure), so the ordering rules are the high-risk logic. It is client code tested with a mocked `fetchRoomState`, so it does not wait for the route handlers.

## Scope

New client-side module `src/lib/client/use-room-state.ts`. It imports nothing marked `server-only`. It imports `fetchRoomState`, `ApiResult`, and `ClientErrorCode` from `src/lib/client/api.ts` (new in SCH-008, `fetchRoomState(roomId, session)` returns `Promise<ApiResult<RoomView>>` and never rejects); the types `RoomView` and `Session` and the constants `POLL_INTERVAL_MS` and `ROUND_GRACE_MS` from the shared game modules under `src/lib/game/` (all new in SCH-004). Use design/M1.md names exactly; imports go through the `@/*` alias.

- Export `useRoomState(roomId: string, session: Session): RoomStateHook` and the type `RoomStateHook` = `{ view: RoomView | null; error: ClientErrorCode | null; clockOffsetMs: number; applyView(v: RoomView): void; refresh(): void }`. `RoomStateHook` is defined here, not among the shared game types (new in SCH-004 under `src/lib/game/`); the round and host components later type their props against it. `view` is `null` and `clockOffsetMs` is `0` until the first applied view. `applyView` and `refresh` keep the same identity across renders for a given hook instance, so consumers can list them as effect dependencies.
- Poll loop, as the design's Polling table states it, the same for a host session and a player session:
  - One `fetchRoomState` call right away on mount, then one every `POLL_INTERVAL_MS` while `document.visibilityState === "visible"`. No ticks while hidden. One immediate call when the page becomes visible again.
  - At most one `fetchRoomState` call in flight from the hook: a tick that arrives while one is in flight is skipped.
  - `refresh()` with nothing in flight starts a call at once, even while the page is hidden (a user action), and leaves the interval's schedule alone. `refresh()` with a call in flight marks one follow-up call that starts as soon as the in-flight call settles, whether it succeeded or failed, and never runs concurrently with it; further `refresh()` calls before that follow-up starts add nothing (design question 8, resolved in the design). `refresh()` after polling has stopped (below) or after unmount does nothing.
  - Round deadline: whenever the applied view has `phase` `"answering"` and a non-null `round`, schedule one extra call at `round.deadline + ROUND_GRACE_MS + 250` ms on the server clock, converted to the client clock with `clockOffsetMs`. A newly applied view replaces the schedule (a view that leaves `answering` cancels it), and a given round's deadline triggers at most one extra call. The extra call obeys the one-in-flight rule the way `refresh()` does, and does not run while the page is hidden (the immediate call on becoming visible covers it).
  - `clockOffsetMs` is `serverNow` of the latest applied view minus the client's `Date.now()` when that response was received.
- Ordering: every call the hook starts gets an increasing sequence number at its start; a response, success or failure, is applied only if its number is higher than the highest already applied; a lower one is dropped without touching `view`, `error`, or the polling state. `applyView(v)` (used for the `RoomView` a submit or advance returned) applies `v` immediately, numbered at the moment it is called, and the receive time for `clockOffsetMs` is that moment. So a poll that started before `applyView` and settles after it is dropped. A caller never sees an older view replace a newer one. `applyView` sets `error` to `null`, reschedules the deadline call, and does not touch the interval, the in-flight call, or a pending `refresh()` follow-up. `applyView` after polling has stopped, after unmount, or with `v.roomId` not equal to the current `roomId` is a no-op and takes no number.
- Failure handling: on `unauthorized` or `room_not_found`, set `error` to that code, stop polling for good (no interval ticks, no deadline call, no visibility call, `refresh()` is a no-op), and leave `view` as it was; the hook does not call `clearSession` (the room screen does, per the design's caller table). Any other failed result (`store_unavailable`, 500, `network_error`, and any other code) keeps the last `view`, sets `error` to its code, and keeps polling at the same cadence. The next applied success sets `error` to `null`.
- Lifecycle: on unmount, or when `roomId` changes, cancel every timer and listener and ignore every in-flight response from the old room; a changed `roomId` resets `view` to `null`, `error` to `null`, `clockOffsetMs` to `0`, and starts polling the new room at once. A changed credential (a different `role`, `token`, or `playerId`) restarts polling the same way; a re-render with a new session object holding the same values does not restart it or start an extra call.
- Colocated new test `src/lib/client/use-room-state.test.tsx` in the default jsdom environment, using `renderHook` from `@testing-library/react` (already a dev dependency from the Vitest ticket), fake timers (with `Date` faked), a replaced `fetchRoomState` (`vi.mock` of `@/lib/client/api` or equivalent; no real network) whose pending calls the test settles by hand, and a small `RoomView` builder helper in the test file. Visibility is driven by redefining `document.visibilityState` and dispatching `visibilitychange`.
- Existing tests: the search found none that depend on this change (the only existing test is the unrelated Vitest smoke test). No doc becomes untrue (`README.md` covers setup, `npm test`, and deploys only); the design is the contract reference.

**Out of scope:** the room screen, join form, lobby, round, countdown, reveal, and host-control components; the "reconnecting" banner and not-found or join-form rendering (the screen derives them from `error`); calling `clearSession` or `saveSession`; any change to `api.ts`, `session.ts`, anything under `src/lib/game/` or `src/lib/store/`; retry, backoff, timeouts or aborting a request (callers of `fetchRoomState` own none of these, and a failure is retried by the next poll); a push transport.

## Diagrams

The hook is a new client-side polling loop whose result depends on ordering. States of one hook instance:

```mermaid
stateDiagram-v2
  [*] --> Polling: mount (GET at once)
  Polling --> Polling: success applied (view set, error null, deadline call rescheduled)
  Polling --> Polling: other failure applied (view kept, error set)
  Polling --> Polling: response with a lower sequence number than the applied one (dropped)
  Polling --> Paused: page hidden (no ticks, no deadline call)
  Paused --> Polling: page visible (GET at once)
  Paused --> Paused: refresh() (one GET, schedule unchanged)
  Polling --> Stopped: unauthorized or room_not_found applied
  Polling --> Polling: roomId or credential changes (reset, GET at once)
  Polling --> [*]: unmount (timers cleared, in-flight ignored)
  Paused --> [*]: unmount
  Stopped --> [*]: unmount
```

Per call: read (take the next sequence number, start `fetchRoomState`; if one is in flight, mark one follow-up instead), act (on settle, compare the sequence number with the highest applied), record (apply the view or error, update `clockOffsetMs`, reschedule the deadline call, start the follow-up if marked).

## Acceptance criteria

- [ ] `useRoomState`, `RoomStateHook` (with the five members above), exist under the design's names in `src/lib/client/use-room-state.ts`; `npx next typegen && npx tsc --noEmit`, `npm run lint`, and `npm test` pass. A test asserts `applyView` and `refresh` keep their identity across re-renders.
- [ ] Cadence test: one call is made at mount; after `POLL_INTERVAL_MS` another; the host session and a player session both poll the same way. While `document.visibilityState` is `"hidden"` no call is made across several intervals; on becoming visible one call is made at once. It fails if polling continues while hidden, or if there is no immediate call on becoming visible.
- [ ] Overlap test: with a call left pending across more than one interval, no second call starts (the call count stays at one). It fails if a tick starts a concurrent call.
- [ ] `refresh()` test (design question 8): with nothing in flight it starts a call at once, also while hidden, and the next interval tick still comes at its original time; with a call in flight it starts no concurrent call, and exactly one follow-up call starts when the in-flight one settles, for both a success and a failure; three `refresh()` calls while one is in flight give one follow-up, not three. It fails if a refresh during a flight is dropped, runs concurrently, or queues more than one follow-up.
- [ ] Ordering test: with two calls whose second response arrives first, the later-started call's view is applied and the earlier-started call's response, arriving afterwards, does not replace it (`view` stays the newer one); a late failure from an older call than the applied one sets no `error` and does not stop polling; an `applyView` view is shown, and a call that started before `applyView` and settles after it does not replace it; `applyView` after `room_not_found` or with a different `roomId` leaves `view` unchanged. It fails under a last-response-wins implementation (the rejected alternative), and the test builds its views so the two orders differ.
- [ ] Deadline test: with a view in `answering` whose `round.deadline` and `serverNow` are set so the server and client clocks differ by a nonzero offset, `clockOffsetMs` equals `serverNow` minus the receive time, and one extra call is made at the deadline plus `ROUND_GRACE_MS` plus 250 ms converted with that offset: none before that time and one at it (not at the raw client-clock time of the deadline). A later applied view that leaves `answering` cancels a pending deadline call, and a view with a later deadline reschedules it. It fails if the offset is ignored, if the call fires early or twice for one deadline, or if the cancel is missing.
- [ ] Failure test: `unauthorized` and `room_not_found` each set `error` to the code, keep `view`, make no further call from ticks, from `refresh()`, from a visibility change, or from a pending deadline call, and never call `clearSession`; `store_unavailable`, a 500, and `network_error` each keep the last `view`, set `error`, and keep polling at the same cadence, and the next success sets `error` to `null` and updates `view`. It fails if a transient failure drops the view or stops polling, or if a terminal code keeps polling.
- [ ] Lifecycle test: after unmount no timer fires and a response that settles afterwards changes nothing and raises no warning; after a `roomId` change the old room's late response is ignored, `view` resets to `null`, and the new room is polled at once with the new `roomId`; a re-render with an equal-valued new session object makes no extra call, and a different token restarts polling. It fails if an old room's response replaces the new room's view.
- [ ] The module imports no `server-only` module, no `node:` module, and nothing under `src/lib/store/` (checked by review against the diff; the typecheck and tests pass without the `server-only` alias for this file's imports).
- [ ] No INVARIANTS.md regressions

## Open questions

none
