# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-001 | Add Vitest unit test runner | none | none | web-app | standard | | | sch-001-vitest-test-runner | 7e1a131b3027e69037b4206a2c0bd6b8d43d2319 | integrated | | 1 | tickets/SCH-001-add-vitest-unit-test-runner.md |
| SCH-002 | Add GitHub Actions CI | none | none | web-app | standard | | | sch-002-github-actions-ci | 7709d7cd296f49cb5435834b8489ab37ebb52215 | integrated | 1 | 2 | tickets/SCH-002-add-github-actions-ci.md |
| SCH-004 | Add game foundations: shared types, limits, request schemas, errors, auth header | M1 | M1.1,M1.2,M1.3,M1.4 | web-app | standard | SCH-001 | | sch-004-game-foundations | 6bca72cc59c446c6c70b4d2ba795a6f45575f000 | integrated | | 4 | tickets/SCH-004-add-game-foundations.md |
| SCH-005 | Add answer normalization and the one matching function | M1 | M1.5 | web-app | high | SCH-004 | | sch-005-answer-matching | cd422cdfaee342abebd1a0c053712ae361f0305b | tested | | | tickets/SCH-005-answer-normalization-and-matching.md |
| SCH-006 | Add the RoomStore seam, the memory store, and the store contract suite | M1 | M1.6 | web-app | high | SCH-004 | | sch-006-roomstore-memory-store | 44317efca95d9cb78a9ccfcf26ab96d85233f6d2 | tested | 1 | | tickets/SCH-006-roomstore-memory-store-contract.md |
| SCH-007 | Add pure room rules and server auth helpers | M1 | M1.3,M1.4,M1.6 | web-app | high | SCH-004 | | sch-007-room-rules-auth-helpers | 9aeabcc487c867332a1478050bb8c51782dbe633 | tested | 1 | | tickets/SCH-007-room-rules-and-auth-helpers.md |
| SCH-008 | Add client API wrappers and per-room session storage | M1 | M1.1,M1.2 | web-app | standard | SCH-004 | | sch-008-client-api-session-storage | 3fab6c460db142695b7b26e1bef51baf0c202a7a | tested | 1 | | tickets/SCH-008-client-api-and-session-storage.md |
| SCH-009 | Add Upstash Redis store and env-based store selection | M1 | M1.6 | | high | SCH-006 | | | | spec_ready | | | tickets/SCH-009-upstash-redis-store-and-env-store-selection.md |
| SCH-010 | Add game service: create room, join, room view | M1 | M1.1,M1.2 | | high | SCH-004,SCH-006,SCH-007 | | | | spec_ready | | | tickets/SCH-010-game-service-create-join-room-view.md |
| SCH-011 | Replace starter home page and metadata with the create-room form | M1 | M1.1 | web-app | high | SCH-004,SCH-008 | | | | spec_ready | | | tickets/SCH-011-create-room-home-page.md |
| SCH-012 | Add room state polling hook | M1 | M1.2 | | high | SCH-008 | | | | spec_ready | | | tickets/SCH-012-room-state-polling-hook.md |
| SCH-013 | Add game service rounds: finalize, submit answer, advance, end of game | M1 | M1.3,M1.4,M1.5,M1.6 | | high | SCH-010,SCH-005 | | | | spec_ready | | | tickets/SCH-013-game-service-rounds.md |
| SCH-014 | Add round, countdown, reveal views and host controls | M1 | M1.3,M1.4,M1.5 | | high | SCH-012,SCH-008 | | | | spec_ready | | | tickets/SCH-014-round-countdown-reveal-views.md |
| SCH-015 | Add HTTP API route handlers and runtime deps | M1 | M1.1,M1.2,M1.3,M1.4,M1.6 | | high | SCH-013,SCH-009 | | | | spec_ready | | | tickets/SCH-015-http-api-route-handlers.md |
| SCH-016 | Add room screen: route page, join form, lobby, player list, ended screen | M1 | M1.1,M1.2,M1.6 | | standard | SCH-012,SCH-014 | | | | spec_ready | | | tickets/SCH-016-room-screen.md |
| SCH-018 | Drop next/font/google so the build works offline | none | none | | low | SCH-011 | | | | spec_ready | | | tickets/SCH-018-local-font-for-offline-build.md |
| SCH-019 | Drop redundant vite-tsconfig-paths from Vitest config | none | none | | low | | | sch-019-vitest-drop-tsconfig-paths | 97f1a688e9a6290e6d7f312916292621c069321e | tested | | | tickets/SCH-019-vitest-drop-redundant-tsconfig-paths.md |
