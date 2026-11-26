# SCH-030 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-030-drink-tally-ui-and-end-summary.md

Summary: Feature, web-app, M2, ~120 LOC, depends on SCH-027. Mechanical gap from spec-gate report 2 folded in without re-exploration.

Changes:
- The untestable clause "no component compares or counts answers or schoolings" was replaced by a behavior criterion (respec 1). A test renders `PlayerList` and `SummaryView` (ended view) with `drinks` differing from the number of `schooled` entries in `view.reveal`, and asserts the shown count equals `drinks`. The "no id, token, or password text" clause stays as its own criterion.
- Non-blocking note: the removed-player criterion is now scoped to `SummaryView` (respec 1). "Rows are compact" is dropped from Scope because it cannot be tested.
- Appended `## Re-spec 1 - 2026-11-26`. No notes section added.

Diagrams: none required (single-component change).
Open questions: none. Overlap: none new.
Lint: `ticket-lint.py` printed no errors or warnings.
Self-check items: not required (risk `standard`).
