# SCH-084 ticket report (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-084-reveal-late-joiner-note.md

Cause of the gap: I did not trace what "next round" means on the last round. `advancedDoc` in `service.ts` ends the game when advancing from the reveal of `promptCount - 1`, so the note is false there, in the reveal and in `RoundPanel`'s answering note.

Changes, per the manager's decision (no note on the last round, "Waiting for the host" stays):
- Context names the last-round flaw.
- Scope adds the `RevealView` last-round exclusion and a `RoundPanel` last-round exclusion in `round-view.tsx`.
- Scope names the `round-view.test.tsx` case.
- LOC is now 25.
- Two `(respec 1)` criteria: a reveal test with a last-round view, and an answering test with a last-round view. Each fails if the condition is dropped, and the answering one fails at the base.
- A `## Re-spec 1` section is appended. The existing branch work for non-last rounds stands.

Lint: ticket-lint with --graph and --spec exits 0. Open questions: none. I continued on this model without trouble.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-084-reveal-late-joiner-note.md
risk: standard
questions: 0
