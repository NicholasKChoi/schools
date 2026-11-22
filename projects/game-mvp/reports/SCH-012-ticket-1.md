# SCH-012 ticket report 1

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-012-room-state-polling-hook.md`

## Summary

"Add the room state polling hook": Feature, M1, web-app, risk high (ordering of operations decides which view shows), ~150 LOC, Depends on SCH-008 (SCH-004 contracts come through it). Adds `src/lib/client/use-room-state.ts` exporting `useRoomState(roomId, session)` and `RoomStateHook` (defined in the hook file; SCH-004 does not define it), plus the colocated `use-room-state.test.tsx` (`renderHook`, fake timers, mocked `fetchRoomState`). Covers M1.2. Criteria: cadence and visibility pause/resume, one-in-flight overlap, `refresh()` follow-up (design question 8, resolved), sequence-number ordering (rejected alternative: last-response-wins), deadline GET with `clockOffsetMs`, stop on `unauthorized`/`room_not_found`, keep view on transient failures, unmount/roomId/credential lifecycle, no server-only imports.

Diagram: a Mermaid state diagram of the hook (polling, paused, stopped) plus a read/act/record line.

Lint: `ticket-lint.py` ran with `--graph` and `--spec`; no errors. One warning stands (Open questions is not `none`); the question does not block, since Scope builds in the proposed behavior.

## Decisions made in the ticket (from the design's caller table and gaps)

- The hook does not call `clearSession`; the design's caller table gives that to `RoomScreen`. The hook sets `error`, stops polling, and keeps `view`.
- Ordering applies to failures as well as successes, so a late failure from an older call is dropped.
- The deadline GET does not fire while hidden (the immediate GET on becoming visible covers it), fires at most once per round deadline, and obeys one-in-flight like `refresh()`.
- Any error code other than `unauthorized`/`room_not_found` is transient.
- Equal-valued new session objects do not restart polling; `applyView` and `refresh` have stable identity.

## Open questions

- designer: the design numbers a mutation's response "at start", but `applyView(v)` has no start-time number and the hook never sees a mutation begin. The ticket builds in the proposal "number at the call of `applyView`" (a poll started earlier is dropped; a poll started in between and settling later is also dropped, and the next poll catches up). Confirm, or change the `applyView` signature, which outline L (round and host components) builds against.

## Overlap

No overlap with SCH-004..SCH-008, which write none of this file. Outline L and K consume `RoomStateHook` by shape only.

## Checkouts

No scratch checkout made; code read from `origin/main` (still the Create Next App scaffold plus Vitest). `@testing-library/react` is already a dev dependency, so no package change is needed.
