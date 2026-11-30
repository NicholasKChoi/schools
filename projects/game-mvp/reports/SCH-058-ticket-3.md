# SCH-058 ticket report (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-058-fish-color.md

Folded in the single [mechanical] gap. Scope's Existing tests rule now also covers every test that compares a stored `PlayerRecord` written by `joinRoom` with `toEqual`. The `service.test.ts` join test is named as an example and expects `color: 0` for the first player. The "joining in sequence" criterion is tagged `(respec 1)` and states the same. I appended `## Re-spec 1 - 2026-11-29`.

Pattern search: I grepped the tests for `tokenHash` and `listPlayers`. The only other stored-record read is `api.test.ts` (`listPlayers` mapped to `tokenHash` and `playerId`), which does not compare whole records. Store tests use their own fixture records. Nothing else depends on the change.

ticket-lint: no errors. One warning, sibling-overlap with SCH-057 on `README.md`. It stands: SCH-058 names `README.md` only in "No doc changes ... searched `README.md`" and edits no doc, so the two tickets can run in parallel.

No diagrams (single component). No open questions. Type, risk (standard) and Depends on (none) are unchanged.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-058-fish-color.md
risk: standard
questions: 0
