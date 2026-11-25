# Schools MVP: Task graph

Structured rows only. Narrative lives in the ticket file.

Statuses: `draft` → `spec_ready` → `ready` → `in_progress` → `needs_review` → `reviewed` → `tested`
→ `in_review` → `awaiting_merge` → `integrated`. Side states: `needs_spec`, `rework`, `bounced`,
`blocked`, `superseded`, `discarded`.

| id | title | milestone | criteria | component | risk | dependsOn | relatesTo | branch | branchTip | status | reworkCount | pr | ticket |
|----|-------|-----------|----------|-----------|------|-----------|-----------|--------|-----------|--------|-------------|----|--------|
| SCH-004 | Add game foundations: shared types, limits, request schemas, errors, auth header | M1 | M1.1,M1.2,M1.3,M1.4 | web-app | standard | SCH-001 | | sch-004-game-foundations | 6bca72cc59c446c6c70b4d2ba795a6f45575f000 | integrated | | 4 | tickets/SCH-004-add-game-foundations.md |
| SCH-005 | Add answer normalization and the one matching function | M1 | M1.5 | web-app | high | SCH-004 | | sch-005-answer-matching | cd422cdfaee342abebd1a0c053712ae361f0305b | integrated | | 6 | tickets/SCH-005-answer-normalization-and-matching.md |
| SCH-006 | Add the RoomStore seam, the memory store, and the store contract suite | M1 | M1.6 | web-app | high | SCH-004 | | sch-006-roomstore-memory-store | 3ca396329dc70f0a24711b35b3507be4ceac565e | integrated | 1 | 7 | tickets/SCH-006-roomstore-memory-store-contract.md |
| SCH-007 | Add pure room rules and server auth helpers | M1 | M1.3,M1.4,M1.6 | web-app | high | SCH-004 | | sch-007-room-rules-auth-helpers | 9aeabcc487c867332a1478050bb8c51782dbe633 | integrated | 1 | 8 | tickets/SCH-007-room-rules-and-auth-helpers.md |
| SCH-008 | Add client API wrappers and per-room session storage | M1 | M1.1,M1.2 | web-app | standard | SCH-004 | | sch-008-client-api-session-storage | 3fab6c460db142695b7b26e1bef51baf0c202a7a | integrated | 1 | 9 | tickets/SCH-008-client-api-and-session-storage.md |
| SCH-009 | Add Upstash Redis store and env-based store selection | M1 | M1.6 | | high | SCH-006 | | sch-009-upstash-redis-store | bee635738ff1264d10addbe81ae40f4573dde3be | integrated | 1 | 10 | tickets/SCH-009-upstash-redis-store-and-env-store-selection.md |
| SCH-010 | Add game service: create room, join, room view | M1 | M1.1,M1.2 | | high | SCH-004,SCH-006,SCH-007 | | sch-010-game-service-create-join | e8a8d002b669681ed29f616037fd68614a3f1ed9 | integrated | 1 | 11 | tickets/SCH-010-game-service-create-join-room-view.md |
| SCH-011 | Replace starter home page and metadata with the create-room form | M1 | M1.1 | web-app | high | SCH-004,SCH-008 | | sch-011-create-room-home-page | 912e94382d6c0bc203acad85d9c5c6380c6c05af | integrated | 1 | 12 | tickets/SCH-011-create-room-home-page.md |
| SCH-012 | Add room state polling hook | M1 | M1.2 | | high | SCH-008 | | sch-012-room-state-polling-hook | 34d29d5fdcb885bb825e347e7035e1bcf20edae1 | integrated | 1 | 13 | tickets/SCH-012-room-state-polling-hook.md |
| SCH-013 | Add game service rounds: finalize, submit answer, advance, end of game | M1 | M1.3,M1.4,M1.5,M1.6 | | high | SCH-010,SCH-005 | | sch-013-game-service-rounds | 0be897cdafa7e68c10661f628759ae34ca11cfc7 | integrated | 1 | 15 | tickets/SCH-013-game-service-rounds.md |
| SCH-014 | Add round, countdown, reveal views and host controls | M1 | M1.3,M1.4,M1.5 | | high | SCH-012,SCH-008 | | sch-014-round-countdown-reveal-views | e7bda7972f0de351001dfa25160ffcf88598acf9 | integrated | 1 | 16 | tickets/SCH-014-round-countdown-reveal-views.md |
| SCH-015 | Add HTTP API route handlers and runtime deps | M1 | M1.1,M1.2,M1.3,M1.4,M1.6 | | high | SCH-013,SCH-009 | | | | ready | | | tickets/SCH-015-http-api-route-handlers.md |
| SCH-016 | Add room screen: route page, join form, lobby, player list, ended screen | M1 | M1.1,M1.2,M1.6 | | standard | SCH-012,SCH-014 | | | | ready | | | tickets/SCH-016-room-screen.md |
| SCH-018 | Drop next/font/google so the build works offline | none | none | | low | SCH-011 | | sch-018-local-font-offline-build | fa41f17be7e923b6be23480f0827bfa80b3d789d | integrated | | 14 | tickets/SCH-018-local-font-for-offline-build.md |
