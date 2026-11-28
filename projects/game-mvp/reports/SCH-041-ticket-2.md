# SCH-041 ticket report 2 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-041-submit-time-correction.md

Folded in the design answer: an entry whose `text` normalizes to empty is never a `suggestEntry` target; its aliases still group at the reveal via `buildAnswerIndex`.
- Scope: `suggest.ts` bullet states the rule.
- Criterion (tagged respec 1): an alias of such an entry, typed exactly or as a close typo, gives `null` (submitted as typed); another close entry still gets its suggestion; the test fails if the empty-named entry's name is returned.
- Open questions set to `none`; `## Re-spec 1 - 2026-11-27` appended with three bullets.
- `ticket-lint.py --graph --spec`: no errors or warnings.
