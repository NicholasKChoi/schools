# SCH-032 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-032-host-controls-ui-skip-end-remove.md

Summary: "Add the host's Skip, End game and Remove controls and the removed-player notice". Feature, M2.4, web-app, risk standard, about 250 LOC of UI. Depends on SCH-026, SCH-029 and SCH-030. Risk is standard because none of the strongModelTriggers applies: UI only, no new contract, no state machine change, and the UI is excluded from the 250-line trigger. Criteria cover:
- Skip (no confirmation) and End game while answering.
- End-early beside Next on non-last reveals only (design question 4).
- An inline confirmation for End and for Remove: Confirm focused, Escape and Cancel send nothing.
- Shared pending-disable, `stale_state` refresh and late-result handling.
- Remove per row for the host outside `ended`.
- `player_removed` as a terminal code in `use-room-state.ts`, with `clearSession` and the removed notice above the join form.
- A submit failing with `player_removed` calls `refresh`.
- Existing tests to update, given as a rule with examples.

Choices made where the design left them open:
- Inline confirmation, not native `confirm()`.
- Remove also shows in the lobby, since the server allows it there.
- `PlayerList` gains request props, passed by `LobbyView` and `PhaseView`.

Diagrams: none (single-component UI, "no diagram required" sentence used).

Open questions: none.

Overlap: SCH-030 (`PlayerList` and `PhaseView`, hence the dependency); SCH-029 (client `skipPrompt` and `endGame`). SCH-028 edits `reveal-view.tsx`, but this ticket touches only `host-controls.tsx`, which `RevealView` already mounts. There is no file overlap and no dependency on SCH-028. Its tests only need the reveal-view "non-last reveal now also shows End-early" note.

Lint: `ticket-lint.py --graph --spec` printed no errors or warnings.

Note: `round-view.tsx` does not mount `HostControls` at `origin/main` (only lobby and reveal do); the ticket Scope adds the mount.

No scratch checkout was created. The ticket was written from reads at `origin/main`, with sibling end states taken from their ticket files.
