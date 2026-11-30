# SCH-067: Keep the phone screen awake while a round is being answered

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: standard
- **Invariants**: Room password gates the room; No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (all `src/**`; the change touches client state hooks only, reads no answer or prompt data, and adds no payload)
- **Unverified assumptions**: `navigator.wakeLock.request("screen")` resolves to a sentinel that is released by the browser when the tab is hidden and rejects (for example `NotAllowedError`) when the platform refuses; iOS Safari supports it from 18.4 and home-screen web app support is unconfirmed; a released sentinel cannot be reused, so a new request is needed after each hide
- **LOC estimate**: ~45 (`src/lib/client/use-wake-lock.ts` ~40, a one-line call in `use-room-state.ts`; tests not counted)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item, owner decision Q58 (2026-11-30); `discovery/milestone-2026-11-28-1.md` item 3

## Context

A phone that auto-locks during a timed round (30 to 120 s, `TIMER_OPTIONS`) misses the countdown and the player has to wait for polling catch-up on reopening. The cause: nothing in `src/` requests a screen wake lock (no `wakeLock` anywhere), and `startPoller` in `src/lib/client/use-room-state.ts` only reacts to `visibilitychange` by resuming polling, which cannot keep the screen on. Existing tests never caught it because no behavior asserts the screen stays awake. Owner decision Q58: hold the lock only while the room is in the `answering` phase, not in every phase, and degrade silently where unsupported. The change is client-only; the same pattern (`grep -rn "wakeLock" src/`) has no other site.

Docs: none, `Document that the phone screen stays awake while a round is being answered`

## Scope

1. New client module `src/lib/client/use-wake-lock.ts` exporting a hook `useWakeLock(active: boolean)` (no `"use client"` needed beyond the callers', match `use-mounted.ts`):
   - While `active` is true and `navigator.wakeLock` exists, request a `"screen"` lock and keep the sentinel.
   - A browser releases the lock when the tab is hidden: re-request on `visibilitychange` to visible while `active` and no lock is held (and no request is pending), the same event `startPoller` already listens to.
   - When `active` becomes false, or the component unmounts, release the held sentinel and stop re-requesting. A request still pending at that moment is released as soon as it resolves, never kept.
   - Unsupported browser (no `navigator.wakeLock`), a rejected request, or a rejected release: do nothing visible, never throw, never show an error or log to the user; a later `visibilitychange` may retry.
2. `src/lib/client/use-room-state.ts`, `useRoomState`: call `useWakeLock` with whether the current `view.phase` is `"answering"` (`false` while `view` is `null`). Placing it here keeps one owner of room-phase and visibility handling and avoids the screen components other open tickets edit. Players and the host both get the lock; the phase alone decides (the owner's rule names the answering phase, not a role). Lobby, `revealed`, and `ended` hold no lock.
3. Tests, new: `src/lib/client/use-wake-lock.test.tsx` (hook with a fake `navigator.wakeLock`; follow the `document.visibilityState` stubbing in `use-room-state.test.tsx`) and a case in `use-room-state.test.tsx` that the lock follows `phase`. Existing tests: none depends on this change (searched the unit tests and browser specs for `wakeLock` and `navigator`: the only hits stub the clipboard in `lobby-view.test.tsx`); `use-room-state.test.tsx` runs in jsdom where `navigator.wakeLock` is undefined, so it stays unchanged for the unsupported path.
4. Docs searched (the README, the docs directory, the milestone designs, comments in `use-room-state.ts`): no statement becomes untrue; no doc covers the feature (see `Docs:`).

**Out of scope:** holding the lock in the lobby, reveal, or ended phases; a user-facing setting or message; the wake lock on a non-room screen; any server change; a README section (proposed as a separate docs item).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] With `navigator.wakeLock` present, `useWakeLock(true)` requests a `"screen"` lock once; `useWakeLock(false)` requests none. A test fails if the hook requests while inactive.
- [ ] After the active hook's tab is hidden (the fake sentinel is released) and then becomes visible again, exactly one new request is made. A test fails if no re-request happens, or if a `visibilitychange` while a lock is still held or a request is pending makes a second request.
- [ ] Switching `active` from true to false, and unmounting, each release the held sentinel. When `active` turns false (or the hook unmounts) while the request is still pending, the sentinel it later resolves to is released, not kept. A test covers each of the three cases.
- [ ] Without `navigator.wakeLock`, the hook renders and unmounts without throwing; a request that rejects, and a `release()` that rejects, produce no unhandled rejection and no thrown error. A test covers each case.
- [ ] `useRoomState` holds the lock exactly while the current view's phase is `answering`: a test goes lobby, answering, revealed (or ended) and checks request then release, and that a `null` view holds none. The test fails at the base, where nothing requests a lock.
- [ ] `use-room-state.imports.test.ts` and the rest of `npm test` pass; `npm run lint`, `npm run typecheck`, and `npm run build` pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none
