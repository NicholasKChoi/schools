# SCH-012 ticket re-spec (report 3)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-012-room-state-polling-hook.md

## Summary

SCH-012 "Add the room state polling hook" (web-app, Risk high, LOC estimate raised from 150 to 180, Depends on SCH-008) re-specced in place against spec-gate report 2. I folded in all four blocking gaps:

1. **Import rule.** I removed the review-by-reading criterion and its "passes without the alias" clause. Scope now lists the server-only modules by name. It adds a second test file that imports the hook with its real imports after a throwing `vi.doMock("server-only")`. This has to be a separate file because the main test `vi.mock`s `api.ts`. A new criterion requires a mutation check: adding `import "server-only"` to the hook must make that test fail.
2. **Untested hotspots.** I added an `applyView` side-effect criterion. With a call in flight and a follow-up marked, `applyView` must not cancel or duplicate either one or move the interval, and the later-numbered follow-up applies. In Scope, a dropped response now also leaves `clockOffsetMs` and the deadline schedule alone, matching the design ordering row. The ordering test covers that case and also checks that `applyView` clears `error`. The lifecycle test covers a late old-credential response after a token change and after a role change.
3. **Credential change.** A credential change now resets everything the same way a `roomId` change does:
   - timers, the follow-up and the deadline schedule are cancelled;
   - old responses are ignored, whatever their sequence number;
   - `view` and `error` go to `null` and `clockOffsetMs` to `0`;
   - the stopped state is cleared;
   - a call starts at once, without waiting for the old one.

   I updated the diagram to add `Stopped --> Polling` on that change.
4. **Deadline.** The "at most once" rule is keyed on `(round.index, round.deadline)`. An overdue deadline fires at once, still under the one-in-flight rule. A deadline that comes due while hidden is dropped and counts as spent. The deadline criterion covers all of these.

From the non-blocking notes, I folded in the ones that change what the implementer builds:
- The mount call runs even when the page is hidden.
- When the page becomes visible with a call already in flight, the hook marks the follow-up, as `refresh()` does, and the interval restarts from that moment.
- The test mocks `@/lib/client/session` so it can see whether `clearSession` is called.
- A one-line pointer explains why the hook does not call `clearSession` even though the design's Polling row lists it.

I did not add the optional `try/finally`, because `fetchRoomState` never rejects (SCH-008 contract).

The criteria with `(respec 1)` tags are cadence, ordering, the `applyView` side-effect test (new), deadline, failure, lifecycle and the import test (new). I appended `## Re-spec 1 - 2026-11-22`. There is no branch work yet: TASK-GRAPH has no branch for SCH-012.

## Diagrams

One state diagram (a core control loop). It now has mount-while-hidden, `Paused --> Stopped`, and reset transitions out of every state, including `Stopped`.

## Lint

`ticket-lint.py --graph --spec origin/main` printed no errors and no warnings.

## Open questions

none

## Overlap

None new. SCH-016 already mounts the hook only while a session exists, calls `clearSession` on the terminal codes, and remounts. That is consistent with the new reset and stop rules. SCH-014 consumes `RoomStateHook` unchanged.

## Unverified

The throwing `vi.doMock("server-only")` is assumed to override the `vitest.config.mts` alias to the stub. The required mutation check proves this when the implementer runs it.
