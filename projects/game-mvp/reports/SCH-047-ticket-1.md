# SCH-047 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-047-shared-e2e-helpers.md

Summary: Chore, web-app, Milestone none, Risk low, about 50 lines. It adds `e2e/helpers.ts` with PASSWORD, VIEWPORT_WIDTH, a typed `createRoom` (CreateRoomRequest in, CreateRoomResponse out), `bearer`, a started-round builder, and `expectNoHorizontalOverflow`. Every e2e spec drops its local copy and imports them. Depends on SCH-045 and SCH-046. On merge adds the REPO.md exemplars entry. Criteria: no local copies (lint and typecheck), typed createRoom (typecheck), the overflow helper's mutation check, a full acceptance run with assertions unchanged, helpers.ts not collected as a test, and lint, typecheck and unit tests.

Choices to check:
- `bearer` is in scope beyond the backlog list. It is copied in four specs.
- The started-round builder is a common part of four specs' setups (answer-correction-api, merge-suggestions, answer-correction, answer-aliases). The implementer designs it, and a caller that does not fit may keep its setup local.
- The inline overflow check in answer-aliases lacks the clientWidth equality. Using the helper strengthens it. This is the only assertion change, and the ticket names it.
- Chore check: no visible behavior changes, so the Type stays Chore.

Diagrams: none (single-component, test code).
Open questions: none. Overlap: SCH-045 and SCH-046 touch the same specs, hence the dependencies.
Lint: ticket-lint with --spec exits 0. Low-risk self-check items 1-15 and 17 were not run item by item.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-047-shared-e2e-helpers.md
risk: low
questions: 0
