# SCH-009 spec-gate report (7)

Verdict: READY

ticket-lint (--graph --spec, origin/main): no errors, no warnings. Read at origin/main plus the SCH-004 and SCH-006 tickets and design/M1.md (Store seam, Redis key layout, Environment). Neither dependency is integrated; origin/main holds no `src/lib/store`. I did not build a scratch checkout; judgment is from file reads.

## Gaps

None.

Prior gate 4 gaps are closed:
- Q17 is answered (real Upstash database). Scope names the gating env vars `KV_REST_API_URL` and `KV_REST_API_TOKEN`, and the criteria require a non-skipped run before merge. The Open questions section is now `none`.
- `swapRoom` keeping its expiry now has a Redis-only row and a script mutation.
- The `GameError` pass-through now has a row, and a rewrap-everything mutation.
- Existing tests is now a rule, not a list.

## Notes (non-blocking)

- Item 2/16: the SCH-006 contract suite generates its own room ids, and the ticket says it cannot be edited. Scope asks the Redis test to remove the keys it created and to use ids no other run shares. The implementer can wrap the store passed to `runRoomStoreContract`, recording the room ids it sees, and delete their keys in `afterAll`. The contract suite's ids should be random per test (SCH-006 says "unique room ids per test"), so cross-run collision is unlikely. If the suite's ids turn out to be fixed, that is a finding for SCH-006, not an edit here.
- Item 16: the concurrency hotspot (one script per method, no read-then-write) is covered by the contract's concurrent rows plus the mutation list (`submitAnswer` overwriting, `addPlayer` ordering, `createRoom` overwriting). A split read-then-write may pass a REST race by luck, so the mutation run should include one non-atomic variant of `submitAnswer` or `createRoom`. Optional.
- Item 15: the happy path (Lua `true` -> `1`, automatic deserialization, past `PEXPIREAT` deleting, hash tags, `retry: false`, `signal`) is listed under Unverified assumptions, and the real-database run is the check for them.
- Environment readiness, outside spec: the merge criterion needs the Marketplace integration installed (Q12) and `vercel env pull` run, or the implementer returns `blocked`. Make sure that human action is done before launching the implementer.
- Items 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 17: no mismatch. Key layout, signatures, `swapRoom` and `addPlayer` rules, `listPlayers` order, env lookup and once-per-process logging all match design/M1.md and the SCH-006 ticket. README Development section exists at base and is in Scope. Risk `high` is consistent. `On merge: none` is correct. Env values are strings, so no validator threshold applies. No rule exception is added. SCH-015 consumes `getRoomStore` with no overlap.
