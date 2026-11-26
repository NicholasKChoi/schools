# SCH-031 spec gate (report 2)

**Verdict: READY**

ticket-lint (`--graph`, `--spec`, base `origin/main`): no errors, no warnings. Code read at `origin/main`. SCH-027 is not integrated and has no branch tip, so its end state is read from its ticket. No scratch checkout was made.

## Gaps

None.

## Checks

- **Grounded scope**: all of these exist at `origin/main`.
  - `roundRoom` with `extraNames`, `answer`, `advance`, `fromRevealed`, `view` and `storedDoc` in `service.test.ts`.
  - `setup()` exposes `inner`, `clock` and `deps`, so a fresh `GameDeps` over `inner` and the same clock is buildable.
  - `room-screen.test.tsx`, `use-room-state.test.tsx` and `session.test.ts`.
  - `fetchRoomState(roomId, session)` in `api.ts`.
  - The real `saveSession`/`loadSession` use `localStorage`.
  - `RoundView` shows "Your answer: {myAnswer}".
  - `RevealView` renders `HostControls` for the host.
- **Why a sibling file**: `room-screen.test.tsx` does mock `useRoomState` and the session module for the whole file. The reason given for a sibling file is correct.
- **Criteria**: each has an observable outcome, there are no pinned counts or lists, and no criterion searches code.
  - Criterion 3 asserts a non-zero, non-uniform tally before the comparison.
  - Each test can fail: the nothing-stored case is checked first, the lock-on-read mutation is the failure case, and a re-read that adds the last round again is covered.
- **Existing tests**: `makePlayers` and `makeRoomView` gain `drinks` in SCH-027, whose test rule covers them. This ticket's new files are unaffected.
- **Invariants, docs, On merge, Risk**: a tests-only ticket at `standard` is consistent. I found no docs about rejoin.
- **Rule exceptions and throwaway work**: none. SCH-030 does not touch `room-view-fixture.ts`.
- **Unverified assumptions**: Redis JSON round-trip of `RoomDoc.drinks` and jsdom `localStorage` are listed. The criterion that rests on the Redis round-trip is covered only by the memory store, and the ticket says so.

## Notes (non-blocking)

1. The Scope sentence "a 'closed tab' is an unmount followed by a fresh render with the storage left as it was" has no matching acceptance criterion. Consider saying in criterion 2 that each case renders, unmounts and renders again, so that the "closed tab" check is actually tested.
2. The new component file must mock `@/lib/client/api`, but the `RoomScreen` tree also imports `joinRoom`, `advanceRoom` and `submitAnswer` from it. A factory that gives only `fetchRoomState` leaves those exports undefined, which vitest reports as an error on access. The implementer should use `importOriginal` and replace only `fetchRoomState`. This is consistent with the ticket's "fake only fetchRoomState".
3. The `makePlayers(names)` signature after SCH-027 is not stated. The new tests need non-zero, differing `drinks` in the views, so they will override `drinks` on the players they build. If SCH-027 only defaults `drinks` to 0, the implementer overrides it in the test.
4. The component tests do not assert on the tally. This is deliberate and stated, and the service tests carry the tally proof.
