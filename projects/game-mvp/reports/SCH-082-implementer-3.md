# SCH-082 implementer report 3

- Ticket: SCH-082 Free a removed player's name for new joins
- Branch: sch-082-free-removed-player-name (base origin/main a572870)
- Tip: fffda7bbf7454d8f1fe55bdb7131491168f13607 (one commit)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-082-free-removed-player-name

## Files touched
- src/lib/store/types.ts: `addPlayer` takes a final `removedIds: readonly string[]`; doc states the rule.
- src/lib/store/memory.ts: name scan skips records whose id is in `removedIds`.
- src/lib/store/redis.ts: `ADD_PLAYER` reads the names-index holder (`HGET`); returns `name_taken` unless the holder is in the extra ARGV (6..n); otherwise `HSET` rewrites the index to the new player. `addPlayer` appends `...removedIds` to ARGV.
- src/lib/game/service.ts: `joinRoom` passes `removedIds(doc)`.
- src/lib/store/room-store.contract.ts: `add` helper takes removed ids; five new cases (take over a removed name; holder not in list while another id is -> name_taken; third add after takeover -> name_taken and `listPlayers` still has both; removed record counts toward `room_full`; removed holder's own id -> `id_taken`).
- src/lib/store/redis.test.ts: existing calls updated; new stub test pinning the ARGV layout with removed ids.
- src/lib/store/memory.test.ts: existing calls updated.
- src/lib/game/service.test.ts: store wrappers forward the new arg; the "keeps a removed player's name taken" test replaced by (a) an it.each (same name, cased/spaced variant) asserting success, old token `player_removed`, room view lists the new player and not the removed one, shown name; (b) a second join with that name gets `name_taken`; (c) the old "another name joins / next round" test kept under a new name.

## Tests
`npm test`: 66 files passed, 2116 tests passed, 68 skipped (Redis contract and Redis store tests need REDIS_TEST_URL/TOKEN, not set here; environmental).
Invariants encoded: removed holder frees its name; non-removed holder still blocks; the new holder owns the name; check order and `room_full` count unchanged.

## Pre-existing tests edited
- service.test.ts "keeps a removed player's name taken, and another name joins as a new player": replaced with the new expected behavior; the ticket Scope names this test.
- Call-site signature updates only (memory.test.ts lines 80/110/124, redis.test.ts rows and calls, service.test.ts wrappers and two `inner.addPlayer` calls, contract helper): no assertion changed.

## Doc claims
- types.ts: "A stored record whose id is in `removedIds` does not hold its `nameKey`, but still counts toward `maxPlayers`." True: memory.ts addPlayer (size check precedes, scan skips removed); redis.ts ADD_PLAYER (`HLEN` check precedes, holder check skips removed). Contract test "counts a removed record toward maxPlayers".

## Bug regression at base
Base a572870 in scratch regress-082, with the three changed test files copied in: 6 failed, 321 passed. Failing assertions that name the bug include `room-store.contract.ts:284` (take over a removed name returns `name_taken` instead of `ok`), `:301`, `:317`, and service.test.ts:2083 (the join of a removed player's name throws `name_taken`) and :2097. Scratch removed.

## Mutation checks
`at 52aca8b3ef132ce0b763d7687c400cded9633982 b86a4ca750f9d778` (table built here). After I deleted one assertion that no break could fail (`expect(joined.playerId).not.toBe(...)`), the final run reads `at fffda7bb... 57cf9dd208b74ed4`; the only changes are that removal and a one-line shift of later line numbers, text unchanged. `mutation-items.sh` does not list the contract file's tests; I mutated them anyway. Line numbers below are as of the earlier hash for service.test.ts (subtract 1 for lines after 2085).

Ran in scratch `mutate-082` (checkout.sh scratch of the branch; provisioned with `npm ci` via run.sh). `tree-record.sh` of the task checkout before and after: clean status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, match.

| item | break | failing line |
|---|---|---|
| contract "lets a new player take the nameKey of a removed player" | memory.ts name check drops `!removedIds.includes(...)` (base behavior) | room-store.contract.ts:284 |
| contract "gives the nameKey to the new player, and keeps the removed record listed" claim: new holder owns the name / record listed | same break; and break: memory deletes removed records on add | contract:301 (base-behavior break); contract:303 (delete-record break, `listPlayers`) |
| contract "returns name_taken when the holder is not in the removed list but another id is" | memory check `&& removedIds.length === 0` (skip all when any removed) | contract:291 |
| contract "counts a removed record toward maxPlayers" | memory `size - removedIds.length >= maxPlayers` | contract:309 |
| contract "returns id_taken for a removed holder's own id..." | memory id check ignores removed ids (`&& !removedIds.includes(p.playerId)`) | contract:317 |
| service.test.ts:2075 it.each, both rows | memory name check without removed condition | service.test.ts:2083 |
| service.test.ts:2087 players list (claim: removed player not listed) | rules.ts view drops the `!removed.has` filter | service.test.ts:2088 (earlier numbering) |
| service.test.ts:2089 shown name (cased row is the discriminator) | service.ts `name: named.nameKey` (alternative: store the normalized key) | service.test.ts:2089 |
| claim row, 2075: removed token stays removed | memory deletes removed records on add | service.test.ts:2086 |
| service.test.ts:2085 `not.toBe(bob id)` | no break can fail it | assertion deleted |
| service.test.ts:2093 "first new join only" | memory skip-all-when-removed break | service.test.ts:2099 (second join's `name_taken`) |
| service.test.ts:2102 "keeps removed out of next round and another name joins" claim 1: view lists | rules.ts view filter removed | service.test.ts:2110 |
| service.test.ts:2102 claim 2: next round excludes removed | service.ts `active = players` in advance | service.test.ts:2111 |
| redis.test.ts:128/131 ARGV layout | redis.ts drop `...removedIds` | redis.test.ts:131 |
| memory.test.ts:80/110/124, redis.test.ts:284 | signature-only arg additions; pre-existing assertions, no new claim | n/a (not a new check) |

Gap: the Lua `ADD_PLAYER` change cannot be executed here; the Redis contract run is skipped without REDIS_TEST_URL/TOKEN. The new contract cases will exercise it in CI.

## Build, lint, codegen
codegen: not set. build: exit 0. lint (`npm run lint`): 0. typecheck: 0. No acceptance spec added or edited.

## Invariant check
Room password gates the room: join still checks password before addPlayer; unchanged. Prompts hidden and matching function: untouched.

## Unverified assumptions
The ticket's field already lists the Lua variable-length ARGV behavior; no new one added. Fake: the stubbed `eval` in redis.test.ts pins only the ARGV layout.

## Defects fixed in code this ticket changes
None beyond the ticket.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: fffda7bbf7454d8f1fe55bdb7131491168f13607
