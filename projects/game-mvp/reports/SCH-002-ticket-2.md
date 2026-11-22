# SCH-002 re-spec report

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-002-add-github-actions-ci.md

Folded in:
1. Scope names workflow `ci` and job id/name `ci`; new criterion (respec 1).
2. `cancel-in-progress` is true only for `pull_request`; pushes to `main` never cancelled; criterion updated (respec 1).
3. Scope notes the test step runs once (not watch mode) so it cannot hang CI.
4. On merge now only the REPO.md `## CI behavior` note; `babysit: true` / `requireChecks: true` moved to Out of scope as owner decisions.

Added `## Re-spec 1 - 2026-11-21`. ticket-lint exit 0, no output. Open questions: none.
