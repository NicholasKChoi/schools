# SCH-016 spec gate (report 2)

**Verdict: NEEDS_SPEC**

`ticket-lint.py` ran clean: no errors, no warnings. Items 1, 3, 4, 6-9, 11, 12 and 14-17 hold. The Next docs the ticket names exist at the installed paths. Test tooling (vitest, jsdom, `@testing-library/react`) is on origin/main, and `next.config.ts` has `cacheComponents` on. Contract names (`RoomView`, `JoinRoomResponse` `{ playerId, token }`, `joinRoom(roomId, req)`, `useRoomState`, `RoomStateHook`) match design/M1.md and the SCH-008/012/014 tickets. UI strings ("Waiting for the host to start", "Game over", "you", "reconnecting", "Start game") come from the design and SCH-014.

## Gaps

1. **Contracts / Correct as written (dependency mismatch with SCH-012) - the ticket never says which form of `roomId` `RoomScreen` passes on, and the likely choice breaks `applyView`.**
   - **What the ticket does.** `RoomScreen` takes `roomId` "raw, as in the URL". An id that passes `ROOM_ID_PATTERN` only after lowercasing is explicitly valid (Scope step 1 and the bad-id criterion). The hook, `joinRoom`, the phase components and the room link are then all called with "the `roomId`". The test criteria say "the hook is called with the `roomId`".
   - **What the dependencies do.** The view the server returns carries the stored, lowercased `view.roomId`. SCH-012 (Ordering bullet) and design Polling > `applyView` make `applyView(v)` a no-op when `v.roomId` is not equal to the hook's current `roomId`.
   - **Failure.** For a URL such as `/r/ABCDEFGHIJ`, if the raw id goes to the hook, every `applyView` from Start game, Next prompt or Submit is silently dropped. The host and player see no change until the next 2 s poll. An implementer has to guess whether to lowercase once in `RoomScreen` or pass the raw id through, and the criteria are written to accept the raw id.
   - **Room link.** `${location.origin}/r/<roomId>` has the same ambiguity. The test says "plus the `roomId`", which could be the upper-case text.
   - **Proposed fix.** State that `RoomScreen` lowercases `roomId` once, after the pattern check, and uses that value for `loadSession`, `clearSession`, `saveSession` (via `JoinForm`), `joinRoom`, `useRoomState`, the phase components and the room link. Then add a criterion. With an upper-case id that passes the pattern, `loadSession`, the hook, `joinRoom` and the displayed link receive the lowercased id. A test then fails if the raw id reaches the hook. Alternatively, make `v.roomId` vs `roomId` case-insensitive in SCH-012 and say so here. Doing it in `RoomScreen` is cheaper, because SCH-012 is a dependency whose contract is already written.

## Notes (non-blocking)

- Scope step 2 says "A session that changes with the `roomId` prop is re-read", but no acceptance criterion exercises it. Add a one-line rerender case (a new `roomId` calls `loadSession` again and resets to loading), or drop the sentence.
- The terminal-error criterion says "the hook is no longer mounted". With a plain mocked `useRoomState` this is only observable as "not called in the next render". Say that, so the test is writable. The hook cannot be called conditionally, so the implementer will use a child component. The criterion could name that observable.
- The "imports no `server-only`/`normalize.ts`/`match.ts`/store" criterion is checked "by review against the diff". The tests mount these components for real, so a `server-only` import would fail them. Prefer stating the criterion as the tests and typecheck passing, which you partly do. `normalize.ts` and `match.ts` are not marked in a way a test would catch, so a lint rule or an import-graph assertion would be stronger if cheap.
- Risk `standard` is defensible. The join order (`saveSession`, then callback) and clear-once are tested by criteria, and the hook does not depend on the saved session. Re-check if the implementer ends up owning polling lifecycle logic beyond the screen.
- "Existing tests" bullet: true today (only the harness fixture test). It is stated as a search result rather than a rule. Acceptable; no test depends on the change.
