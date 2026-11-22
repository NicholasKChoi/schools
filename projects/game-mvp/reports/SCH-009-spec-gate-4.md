# SCH-009 spec-gate report (4)

Verdict: NEEDS_SPEC

ticket-lint (--graph --spec, origin/main): no errors; one warning (open-question, Open questions not none), judged under gap 1. Read at origin/main plus the SCH-004 and SCH-006 tickets and design/M1.md (neither dependency is integrated; origin/main holds the starter app, no `src/lib/store`, no `@upstash/redis`).

## Gaps

1. **Open questions / criteria 2 and 8 (items 3, 16) - `owner`** - Open question Q17 (how the Lua scripts get a real Redis run before merge) is unanswered. It decides the main path of the ticket's one untested hotspot: which env var enables the contract run (`KV_REST_API_URL` for hosted Upstash, or a local path with its own env and adapter), and, for a local path, which tool and which `Redis`-shaped adapter Scope must add (new code, new file, maybe a dev dependency). The ticket cannot say what the implementer builds or runs until it is answered. Why an implementer would guess: option A needs a reachable database in the implementer's environment, which `vercel env pull` provides only after Q12 (install integration) is done; option B adds Scope. Proposed fix: owner answers Q17 (and Q12 if A); the ticket agent then names the gating env var and, for B, the adapter file and tool in Scope, and removes the Open question. Do not run the implementer before that.

2. **Criterion 3 and Scope Redis-only rows (item 16, item 2) - `swapRoom` keeps its expiry is untested** - Scope states "the swap does not change the key's expiry", and design/M1.md says "the key keeps its expiry". This is a hotspot: a script that rewrites the room hash with DEL plus HSET, or HSET after a TTL reset, drops the room's TTL and leaves a key that never expires. The expiry row covers only `createRoom`, `addPlayer`, `submitAnswer`, `closeRound`, `putReveal`, and the mutation list has no "swap drops the expiry" case. No test fails when that logic breaks. Proposed fix: add `swapRoom` (a successful swap) to the expiry Redis-only row, requiring the room key's expiry to remain the one `createRoom` set, and add "`swapRoom` that recreates or persists the key (no expiry after the swap)" to the script mutation list.

3. **Criterion 4 (failure wrapping, item 16) - pass-through is untested** - Scope says a `GameError` already thrown inside passes through unchanged (not rewrapped, not double-logged), but no criterion tests it, so an implementer who wraps every catch in a `store_unavailable` has no failing test. Proposed fix: add to the failure-wrapping criterion a row where the inner work throws a `GameError` with another code and the method rejects with that same error and `console.error` is not called; add the rewrap-everything mutation to the list.

4. **Scope "Existing tests" (item 2)** - The bullet lists today's tests (`harness-fixture.test.tsx`, `memory.test.ts`, SCH-004's tests) as the evidence that none depends on the change, instead of stating a rule. The list goes stale as other tickets land. Proposed fix: replace with the rule: "this ticket adds new modules only; any existing test that fails because of the change is updated in this ticket, and none is expected to".

## Notes (non-blocking)

- Item 13: key layout, `RoomStore` method names and signatures, `swapRoom` rules, `listPlayers` order, `STORE_TIMEOUT_MS`, env lookup list, and once-per-process logging all match design/M1.md (Store seam, Redis key layout, Environment). Expiry semantics (PEXPIREAT, past value deletes) match. The `retry`/`signal` type claim for 1.41.0 is stated as an assumption and left to the installed version; I could not verify the package offline.
- Item 11: README Development section exists at base and is in Scope; no other doc names a store.
- Item 15: Unverified assumptions covers the happy path including the Lua `true` -> `1` conversion; adequate.
- Item 10: `high` is consistent (atomicity and shared-state writes); `criticalPaths` is empty.
- Items 5, 6, 7, 9, 12, 14, 17: no mismatch. Dependencies (SCH-006, and SCH-004 through it) stated; size 260 LOC; diagram present; `On merge: none` correct; env values are strings, so no validator threshold; SCH-015 consumes `getRoomStore` without overlap; no rule exception added.
- Item 8: Q17 is the only unresolved decision; it already appears in the ticket's Open questions.
- `server-only` is resolved in tests by SCH-004's Vitest alias; the ticket's test that reads the first statement of `redis.ts` and `index.ts` is therefore a real check (the alias makes the import itself unfailing). Fine.
- Criterion 3's Redis-only TTL row needs raw access to the client (for the expiry and a foreign-type key); the ticket's "client that executes the scripts" is enough for the implementer to expose it, but the ticket agent may say the test holds the `Redis` instance it passes to `createRedisRoomStore`.
