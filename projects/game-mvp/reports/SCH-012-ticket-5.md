# SCH-012 ticket author, report 5 (Re-spec 2)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-012-room-state-polling-hook.md

## Summary

SCH-012 "Add the room state polling hook" (web-app, Feature, M1, Risk high, about 180 business-logic lines). It depends on SCH-008. This re-spec folds in everything from spec-gate report 4:

- **Gap 1 (untested reset-ordering hotspot):** Scope Lifecycle now says what happens when a call started before a `roomId` or credential change settles later. Whenever it settles, it does not clear the new call's in-flight state and starts no call. So a follow-up marked before the change never runs, and a tick while the new call is pending is still skipped. The per-call read/act/record line and the state-diagram labels match. The Lifecycle criterion (now `(respec 2)`) adds these cases: an old call still pending with a `refresh()` follow-up marked, then a `roomId` change and, as a separate case, a credential change. Each starts the new call at once. The old call's settle starts no call. A tick while the new call is pending starts no concurrent call. The old follow-up never runs. The test fails if the old settle clears the new in-flight state or starts a call.
- **Gap 2 (terminal code with a follow-up marked):** Scope Failure handling now says that when `unauthorized` or `room_not_found` is applied, any follow-up already marked (by `refresh()`, the visibility call, or the deadline call) is discarded. The design's "`refresh()` after polling stopped is a no-op" row supports this. The Failure criterion (now `(respec 2)`) adds two cases: a call in flight with a follow-up marked settles with `unauthorized`, and separately with `room_not_found`. In both, no further call starts.
- **Non-blocking note (`refresh()` while hidden):** the `refresh()` criterion (now `(respec 2)`) checks the interval schedule only in the visible case. The hidden case checks only "starts a call at once".

I did not take the optional `try/finally` note. `fetchRoomState` never rejects (SCH-008), and adding the rule would need its own test. The `REPO.md` CI note is a matter for the owner, not for this ticket.

I appended `## Re-spec 2 - 2026-11-22`. Branch work: none (the ticket has not been implemented).

## Diagrams

There is one state diagram (the hook's states: Polling, Paused, Stopped). I updated its labels for the discarded follow-up on stop and for old settles after a reset. The per-call read/act/record line is updated too.

## Lint

`ticket-lint.py --graph ... --spec ... origin/main` exits 0 with no errors or warnings. This is a high-risk ticket, so I skipped the spec-gate item self-check; spec-gate runs on it.

I did not run `git fetch` or read code at the base for this pass. The findings were about the ticket's own logic. I checked the Polling rules against `design/M1.md` only.

## Open questions

none

## Overlap

None new. SCH-014 and SCH-016 depend on this hook. Its contract (`useRoomState`, `RoomStateHook`) is unchanged.
