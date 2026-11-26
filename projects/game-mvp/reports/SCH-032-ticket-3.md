# SCH-032 re-spec 1 report

File: tickets/SCH-032-host-controls-ui-skip-end-remove.md (updated in place; Re-spec 1 section appended).

Folded in:
- Gap 1: `reveal-view.test.tsx` moved to the dependent tests (revealed-host row looks up the advance button by name); `player-list.test.tsx` row-text tests pin a player viewer or read the name element.
- Gap 2: `PlayerList` follows the `HostControls` late-result rule (failure dropped, ok calls `refresh()` after unmount); criterion extended (respec 1).
- Notes: independent pending state stated as intended; Escape handled per confirmation container; api mock factories add `skipPrompt`, `endGame`, `removePlayer`.

Diagrams: none (single component). Open questions: none. Overlap: SCH-028 edits the same reveal-view test row; this ticket makes the edit.
ticket-lint: see result in caller output (run after edit; no errors reported by me beyond what it printed).
