# SCH-014 ticket report (New)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-014-round-countdown-reveal-views.md

Title: Add the round, countdown, reveal views and host controls. Feature, web-app, M1, risk high, ~250 LOC, Depends on SCH-012,SCH-008, On merge none.

Summary: four client components under `src/components/room/` (`RoundView`, `Countdown`, `RevealView`, `HostControls`) that take the `RoomView` and the hook's `applyView`, `refresh`, `clockOffsetMs` as props, with a colocated test file each. Criteria cover: no answer input for a host viewer, progress by name and status without text, player submit (roundIndex from the rendered view, in-flight disable, `already_answered` as success plus `refresh`, `answer_empty` inline), focus on round change, mid-round joiner, Countdown (ceil, offset, never negative, unmount), RevealView (server order, group, schooled marker only on schooled entries, no client comparison, role split), HostControls (label table, `from` built from the rendered view, in-flight disable, `stale_state` -> `refresh`, `not_enough_players` message), and the import ban.

Diagrams: none (single-component, outside the core control loop).

Open questions: none.

Notes:
- Explored: design/M1.md, plans/M1.md row L, SCH-008 and SCH-012 ticket files (end-state names), origin/main (scaffold; no `src/lib`, no user-event dependency, so tests use `fireEvent`).
- Design choices made without an owner or designer answer, flagged for spec-gate: `round_closed` on submit calls `refresh()` and shows the error (design does not say); `RevealView` renders from `view.reveal` and not only phase `revealed`, so SCH-K's ended screen can reuse it; `HostControls` renders in `lobby` and `revealed` only, so K's `LobbyView` mounts it for "Start game". Prop shapes left to the implementer.
- Overlap: K (room screen) mounts these; no code here is thrown away. `HostControls` in lobby is consumed by K.
- Lint: `ticket-lint.py --graph --spec origin/main` exits 0 after naming "Room password gates the room" in Invariants (it matched Out-of-scope paths).
- Risk high is by the plan and the invariants guarded; the LOC alone would be standard.
- Scratch checkouts: none created.
