# SCH-067 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-067-keep-screen-awake-while-answering.md

Summary: Bug, web-app, standalone (Milestone none), Priority low, Risk standard, about 45 lines of business logic, Depends on none. A new hook `useWakeLock(active)` in `src/lib/client/use-wake-lock.ts` is called from `useRoomState` with `view.phase === "answering"`. Criteria cover the request and release paths and the unsupported/rejected paths, and one criterion pins that `useRoomState` holds the lock only in the answering phase (fails at the base).

Cause: no `wakeLock` anywhere in `src/`; `startPoller` in `use-room-state.ts` only resumes polling on `visibilitychange`.

Decisions to check:
- The owner's rule says "while the player is answering". I read it as room phase `answering` for both players and the host (the phase alone decides). Narrowing it to players only is a small change.
- The hook is called from `use-room-state.ts` rather than `room-screen.tsx` or `round-view.tsx`. SCH-060, SCH-062 and SCH-063 edit those, so this avoids any shared file. No sibling touches `use-room-state.ts` or the new files, so Depends on is none.
- The lint `sibling-overlap` warnings came from the words README, docs, and e2e in Scope. I reworded those, and lint now passes with no warnings.
- Lint also required listing "Room password gates the room" under Invariants (its `Paths:` match the new file).

Diagrams: none (single-component, outside the core loop).
Open questions: none.
Overlap with existing tickets: none.
Type: launch Type Bug, written Type Bug. The Chore recommendation in the backlog was not used, since the owner (Q58) and the launch call it a bug.

## Proposed docs item

Title: `Document that the phone screen stays awake while a round is being answered`
Code: `src/lib/client/use-wake-lock.ts:useWakeLock`, called from `src/lib/client/use-room-state.ts:useRoomState`.
Claim to add: during the answering phase the page asks the browser to keep the screen on, re-requests it when the tab becomes visible again, and does nothing on browsers without Screen Wake Lock. The README has no section for this today (`Docs: none`).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-067-keep-screen-awake-while-answering.md
risk: standard
questions: 0
