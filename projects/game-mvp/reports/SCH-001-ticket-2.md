# SCH-001 ticket report 2 (re-spec 1)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-001-add-vitest-unit-test-runner.md

Cause: the smoke test named no module to import via `@/`, so the alias mutation check had nothing real to fail on.

Changes:
- Scope: the smoke test now renders a new small fixture component under `src/` beside the test. The fixture defines its own text, is imported as `@/...`, is used by no app route, and the test imports nothing from `@/app/**`.
- Acceptance: the smoke-test criterion names the fixture and is tagged (respec 1).
- Invariants field: now names "One server-side matching function" and "Prompts stay hidden until played", because their `src/**` paths match the new files. The files touch no answer or prompt logic.
- `## Re-spec 1 - 2026-11-21` section appended.

ticket-lint printed no errors or warnings. No open questions.
