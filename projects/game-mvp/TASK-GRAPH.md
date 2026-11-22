# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-001 | Add Vitest unit test runner | none | none | web-app | standard | | | sch-001-vitest-test-runner | 7e1a131b3027e69037b4206a2c0bd6b8d43d2319 | in_review | | 1 | tickets/SCH-001-add-vitest-unit-test-runner.md |
| SCH-002 | Add GitHub Actions CI | none | none | web-app | standard | | | sch-002-github-actions-ci | 7709d7cd296f49cb5435834b8489ab37ebb52215 | in_review | 1 | 2 | tickets/SCH-002-add-github-actions-ci.md |
| SCH-003 | Add typecheck script | none | none | web-app | low | SCH-001 | | | | spec_ready | | | tickets/SCH-003-add-typecheck-script.md |
