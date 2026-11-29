# SCH-052 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-052-confirm-action-question-and-focus.md

Summary: "Give ConfirmAction trigger content, a visible question, and focus return after Cancel". Feature, web-app, M4, risk standard, about 25 lines of business logic, Depends on none. Scope is `src/components/room/confirm-action.tsx`. It adds the optional `children` and `question` props, with the trigger's accessible name staying `label` plus `subject`. It returns focus to the trigger after Cancel or Escape for every caller. It does not return focus after Confirm or after an external close. Tests: a new `confirm-action.test.tsx`, plus focus-return rows in `host-controls.test.tsx` and `player-list.test.tsx`. Existing assertions stay. Seven behavior criteria cover children, question, Cancel and Escape focus, no focus after Confirm, no focus after an external close, and the caller test rows.

Diagrams: none (single-component change).
Open questions: none.
Overlap with other tickets: none. No README or docs section describes ConfirmAction behavior, so there are no doc edits.

Findings:
- Base `ConfirmAction` renders different elements for the closed and open states, so the trigger remounts and focus falls to `body` after Cancel or Escape.
- Existing `host-controls.test.tsx` and `player-list.test.tsx` already have Escape/Cancel `it.each` tables, so the new rows extend them.
- Callers: `host-controls.tsx` (End game) and `player-list.tsx` (Remove) only. The `host-controls.tsx` test that closes the confirmation on a round or phase change must not steal focus, so the ticket has a criterion for it.
- The Invariants field names the three entries whose `Paths:` match `src/components/**`. The ticket-lint run had one error: the Scope text named the design file as a path. I reworded it, and the lint now exits 0.

Self-check: not required (standard risk; spec-gate runs it).
