# SCH-061 ticket report 3 (re-spec 1)

File: tickets/SCH-061-reveal-schools.md. Both [mechanical] gaps from reports/SCH-061-spec-gate-2.md folded in; Depends on kept as SCH-057, SCH-058, SCH-059.

- Scope 1: "Schooled!" now said to become visually hidden (visible `<strong>` at the base) in school, no-answer and rejected cards. No-answer fish is rotated 180 degrees (mockup `.floating`) through an implementer-chosen rotation marker; lone fish uses `flip`/`bob`.
- Criteria: no-answer criterion adds the unit-test marker assertion; lone-answer criterion adds the `flip` rendering assertion; new e2e criterion for the no-answer fish's computed 180-degree transform; the stamp e2e check reads computed `animationName` (no race). Changed criteria tagged (respec 1); Re-spec 1 section appended.
- Lint: no errors; only sibling-overlap warnings (SCH-062/063/064) on shared names and files (`e2e/helpers.ts`, `README.md`, `view.players`, `PlayerView.color`), as the gate judged: none edits `reveal-view.tsx`, they can run in parallel.
- Note for manager: TASK-GRAPH row lists dependencies as SCH-058,SCH-059; set it to include SCH-057.
- Diagrams: none. Open questions: 0.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-061-reveal-schools.md
risk: standard
questions: 0
