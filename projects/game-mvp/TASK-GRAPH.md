# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-001 | Add Vitest unit test runner | none | none | web-app | standard | | | sch-001-vitest-test-runner | 7e1a131b3027e69037b4206a2c0bd6b8d43d2319 | integrated | | 1 | tickets/SCH-001-add-vitest-unit-test-runner.md |
| SCH-002 | Add GitHub Actions CI | none | none | web-app | standard | | | sch-002-github-actions-ci | 7709d7cd296f49cb5435834b8489ab37ebb52215 | integrated | 1 | 2 | tickets/SCH-002-add-github-actions-ci.md |
| SCH-003 | Add typecheck script | none | none | web-app | low | SCH-001 | | | | ready | | | tickets/SCH-003-add-typecheck-script.md |
| SCH-004 | Add game foundations: shared types, limits, request schemas, errors, auth header | M1 | M1.1,M1.2,M1.3,M1.4 | web-app | standard | SCH-001 | | | | draft | | | tickets/SCH-004-add-game-foundations.md |
| SCH-005 | Add answer normalization and the one matching function | M1 | M1.5 | web-app | high | SCH-004 | | | | draft | | | tickets/SCH-005-answer-normalization-and-matching.md |
| SCH-006 | Add the RoomStore seam, the memory store, and the store contract suite | M1 | M1.6 | web-app | high | SCH-004 | | | | draft | | | tickets/SCH-006-roomstore-memory-store-contract.md |
| SCH-007 | Add pure room rules and server auth helpers | M1 | M1.3,M1.4,M1.6 | web-app | high | SCH-004 | | | | draft | | | tickets/SCH-007-room-rules-and-auth-helpers.md |
| SCH-008 | Add client API wrappers and per-room session storage | M1 | M1.1,M1.2 | web-app | standard | SCH-004 | | | | draft | | | tickets/SCH-008-client-api-and-session-storage.md |
