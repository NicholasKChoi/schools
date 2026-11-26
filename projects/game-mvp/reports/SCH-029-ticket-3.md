# SCH-029 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-029-skip-prompt-and-end-game-early-server.md

Folded in the three mechanical gaps of spec-gate-2 and the last-index note:
- Gap 1 (docs): Scope now names `ViewInput.reveal` in rules.ts (discarded case) and the `RoomView` body comment in types.ts (skip and end also return it; SCH-027's edit kept).
- Gap 2: the end-from-revealed criterion states the rule: each `players[i].drinks` equals prior locked drinks plus per-player round drinks of the reviewed reveal, with a rejected entry and a merged cluster in the test inputs; the "pins what the code returns" sentence is removed.
- Gap 3: new criterion (respec 1): after the close and all swaps lost, `stale_state`, nothing of the operation written, round closed, and a retry against a swapping store succeeds.
- Note: Scope says the next prompt is read only when `round.index` is not the last; the last-prompt criterion adds a case with no prompt at the next index (no `internal`).
- Appended `## Re-spec 1 - 2026-11-26`. No notes section, no open questions.

ticket-lint (with --spec, origin/main): no errors or warnings.
Diagrams: unchanged (state machine and flowchart). Overlap: none new.
