# SCH-016 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-016-room-screen.md

## Summary

SCH-016, "Add the room screen: route page, join form, lobby, player list, ended screen" (web-app, M1, Risk standard, ~250 LOC, Depends on SCH-012 and SCH-014). This re-spec folds in spec-gate report 2.

- **Blocking gap fixed.** `RoomScreen` takes the raw `roomId` and lowercases it once. From then on it uses only the lowercased id: for the `ROOM_ID_PATTERN` check, `loadSession`, `clearSession`, `JoinForm` (and so `joinRoom` and `saveSession`), `useRoomState`, the phase components, and the room link. Scope gives the reason. The server's `view.roomId` is lowercased, and SCH-012's `applyView` ignores a view whose `roomId` differs from the hook's.
- **New criterion, lowercased id.** Given an upper-case valid id, the lowercased id, never the raw one, reaches the session functions, the hook, `joinRoom`, and the displayed link.
- **Changed criteria.** The bad-id and room-link criteria are tagged `(respec 1)`. The room-link test checks against the `roomId` that `LobbyView` was given.

## Non-blocking notes folded in (only where they change what the implementer does)

- **Room change.** Scope step 2 now says that when the `roomId` prop changes, the screen drops the session it holds, shows loading, and reads the session again. A new "Room change test" criterion covers this, and the diagram has the two transitions.
- **Hook unmount.** The terminal-error criterion now names what a test can see: the mocked hook's call count stops growing. Scope step 4 says the hook lives in a child component that is rendered only when a session exists.
- **Import criterion.** It is now checked by `npm run build` and by review. The note in the spec-gate report was partly wrong. SCH-004 adds a Vitest `server-only` alias that lets that import resolve without error, so the unit tests cannot catch a `server-only` import. `next build` does reject a `server-only` module that a client component of the route reaches.
- **Not changed.** I made no change for the notes on Risk and on the existing-tests bullet. Spec-gate judged both acceptable.

## Diagrams

The existing state diagram stays. It is updated so the not-found and loading checks use the lowercased id, and it adds the two room-change transitions.

## Lint

`ticket-lint.py --graph ... --spec ... origin/main` exited 0 with no errors and no warnings. This ticket is `standard` risk, so I did not run the spec-gate self-check; spec-gate runs on it.

## Open questions

none

## Overlap

None found. No branch work exists for SCH-016, so the re-spec discards nothing.
