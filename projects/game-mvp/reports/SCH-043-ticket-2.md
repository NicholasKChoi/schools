# SCH-043 re-spec report (ticket-2)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-043-draft-answers-server.md

- Folded in the design answer: `draftAnswers` throws `invalid_request` (400) when `promptKey(prompt)` is empty, before any `getDraft`, `hitRate`, `putDraft`, or generator call. It is in Scope's order of operations.
- New criterion (tagged respec 1): the test fails if any store method or the generator is called for such a prompt, for regenerate true and false; a prompt with a letter or digit is unaffected.
- Open questions is now `none`. `## Re-spec 1 - 2026-11-27` appended (3 bullets).
- `ticket-lint.py --graph --spec` printed nothing (no errors, no warnings).
- The ticket's LOC estimate and Depends on are unchanged.
