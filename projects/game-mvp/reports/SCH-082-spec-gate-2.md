# SCH-082 spec-gate report 2

ticket-lint at origin/main (a572870): no errors, no warnings.

Checked against the code at origin/main:
- Scope names exist: `RoomStore.addPlayer` in `src/lib/store/types.ts`, the memory `addPlayer` name loop, the Redis `ADD_PLAYER` script (`HEXISTS` on the names index) and its call, `joinRoom` in `src/lib/game/service.ts` (it already holds `doc`, and `removedIds(doc)` exists in `rules.ts`). The `// Removed players' records stay in the store` comment is present.
- Tests that call or wrap `addPlayer` all fall under the Scope rule. These are the contract `add` helper, `memory.test.ts`, `redis.test.ts` (including its stubbed-eval row table), and the `service.test.ts` wrappers at about lines 304, 366 and 383.
- The test that pins the old behavior ("keeps a removed player's name taken...", `service.test.ts` about line 2072) is named for replacement.
- `api.test.ts` and `e2e` `name_taken` cases do not involve removal, so they are unaffected. This matches the ticket's "none beyond it".
- Docs: no doc states the removed-name rule, and the removed-player notice stays true.
- Check order, takeover semantics (the memory scan and the Redis index agree), risk standard, and the invariants listed are consistent. The Unverified assumption about the Lua script is listed. Criteria are behavioral with observable outcomes. No open questions, no dependencies, and about 40 LOC.

Notes (non-blocking):
- Criterion 2's phrase "a test fails if the check skips every record or ignores the list" describes mutation-check coverage. The test it asks for, a non-removed holder alongside another removed id, is clear enough.

## Verdict
verdict: READY
