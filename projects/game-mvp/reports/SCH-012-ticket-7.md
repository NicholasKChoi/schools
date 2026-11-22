# SCH-012 ticket author, report 7 (re-spec 3)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-012-room-state-polling-hook.md

## Summary

SCH-012 "Add the room state polling hook" (web-app, M1, Risk high, about 180 business-logic lines, Depends on SCH-008; SCH-004 comes in through it). Re-spec 3 fixes the one blocking gap in spec-gate report 6. The Ordering criterion, now tagged `(respec 3)`, builds every case the same way: a poll is pending, `applyView(v)` is called, then the poll settles. It covers four settle cases:
- success: `view`, `clockOffsetMs` and the pending deadline call stay those of `v`.
- transient failure: `error` stays `null` and the cadence is unchanged.
- `unauthorized`, and separately `room_not_found`: `error` stays `null`, polling does not stop, the next tick still makes a call, and `refresh()` and `applyView` still work.

The criterion keeps the `applyView` cases for clearing `error` and for the roomId mismatch or stopped no-op. It now fails both under last-response-wins and under an implementation that stops polling before the sequence comparison. I removed the "two calls whose second response arrives first" wording, which could not be built.

Scope's Ordering paragraph now says:
- a dropped settle is dropped whatever it carries, and the sequence comparison comes before the stop rule in Failure handling;
- `applyView` is the only way a later number can overtake a pending call, because of the one-in-flight rule and the Lifecycle reset-ignore rule.

The state-diagram label for a dropped response says the same. I appended `## Re-spec 3 - 2026-11-22`. The other criteria are unchanged.

## Cause of the bounce

When I wrote the criterion I did not check it against the ticket's own rule that at most one call is in flight. It came from a generic sequence-number pattern, not from the paths this hook can actually take. No other criterion relied on two hook calls in flight at once; I checked Overlap, `refresh()`, `applyView` side-effect, Failure and Lifecycle.

## Design-table note (non-blocking)

This is not folded into the ticket. Rewording the design's Polling row for `unauthorized` ("stop polling; `clearSession`; show join form") to say the room screen clears the session, and adding the hook's extra rules to that table, means editing `design/M1.md`. That is the designer's file, not something this ticket's code changes. The ticket already says the hook does not call `clearSession` and names the caller table (SCH-016) as the owner. Open question for the `designer`: update the design/M1.md Polling table (the `unauthorized`/`room_not_found` row and the additions listed in spec-gate report 6 notes).

## Diagrams

The existing state diagram plus the read/act/record line. I changed only the dropped-response label.

## Open questions

The ticket has none. The design-table rewording above is for the `designer` and does not block this ticket.

## Overlap

None found. Spec-gate report 6 confirmed there is no throwaway overlap with SCH-014 or SCH-016.

## Lint

`ticket-lint.py --graph --spec ... origin/main` printed no errors or warnings (exit 0). The spec-gate self-check does not apply because the ticket is `high` risk, so spec-gate runs on it. The ticket adds no criterion that runs a search or command. The mutation criterion for the import test is unchanged and cannot be run until the hook exists.
