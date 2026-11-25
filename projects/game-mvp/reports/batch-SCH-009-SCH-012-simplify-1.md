# Simplify pass: SCH-009..SCH-012

Each branch ran /simplify (4 reviewer agents: reuse, simplification, efficiency, altitude), then unit tests (npm test) passed. Nothing pushed.

simplify-proof: sch-009-upstash-redis-store commit bee635738ff1264d10addbe81ae40f4573dde3be
simplify-proof: sch-010-game-service-create-join commit e8a8d002b669681ed29f616037fd68614a3f1ed9
simplify-proof: sch-011-create-room-home-page no-change /simplify reviewed the diff and changed nothing.
simplify-proof: sch-012-room-state-polling-hook commit 34d29d5fdcb885bb825e347e7035e1bcf20edae1

## Final tips
- sch-009-upstash-redis-store: bee635738ff1264d10addbe81ae40f4573dde3be
- sch-010-game-service-create-join: e8a8d002b669681ed29f616037fd68614a3f1ed9
- sch-011-create-room-home-page: 912e94382d6c0bc203acad85d9c5c6380c6c05af
- sch-012-room-state-polling-hook: 34d29d5fdcb885bb825e347e7035e1bcf20edae1

## Applied
- 009: MARKED_HKEYS / MARKED_HGETALL built from one template.
- 010: join token hashed once before the retry loop.
- 012: terminal failure rows hoisted into one shared table in use-room-state.test.tsx.

## Skipped
- 009: native hget/get/hvals, createScript/EVALSHA, automaticDeserialization:false (behavior/design change); byJoinOrder triplicate (touches files outside diff); closeRound oneOf kept.
- 010: authenticate single fetch (would add a read before token check); verifyPassword-before-name ordering (changes error precedence).
- 011: shared collapseWhitespace helper, Field wrapper, schema-owned messages (outside diff or marginal).
- 012: clock-offset via serverNow, JSON key string, spentDeadlines refactor (behavior-adjacent, nit).
