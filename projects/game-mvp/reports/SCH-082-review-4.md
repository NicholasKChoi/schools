# SCH-082 review 4

- Ticket: SCH-082 Free a removed player's name for new joins (Bug, risk standard, standalone)
- Branch: sch-082-free-removed-player-name, base origin/main, tip fffda7bbf7454d8f1fe55bdb7131491168f13607 (one commit)
- Mode: full review (first review of this ticket)
- Scratch: review-sch-082-free-removed-player-name (npm ci there; removed after this report)

## Blocking findings

1. `src/lib/store/room-store.contract.ts:302` - test - The test is named "gives the nameKey to the new player, and keeps the removed record listed". Its only check of the "new player now holds the name" claim is the third add, `add(roomId, makePlayer("p3", { nameKey: "bob" }))`, which passes no removed ids. With no removed ids, the removed record p1 still blocks the name in the memory scan, and in Redis whichever holder the index names still blocks it. So this assertion returns `name_taken` whether or not the name moved to p2, and no realistic break can fail it. I probed it in the scratch: I swapped memory.ts:108-112 for a "first stored holder" check (`const holder = [...roomPlayers.values()].find((o) => o.nameKey === p.nameKey); if (holder && !removedIds.includes(holder.playerId)) return "name_taken";`), which has the same shape as Redis keeping p1 in the index. The whole memory contract suite still passed (61/61). Only the memory-only service test at service.test.ts:2098 caught it, and the Redis contract run in CI has no equivalent. In the Redis store, a break at redis.ts:65 (`HSET` on KEYS[2] changed to `HSETNX`, so the index stays on p1) would leave every contract case green. The implementer's claim row for this test cites contract:301 (the second add) and :303. No row covers the ownership claim at :302. - why it matters: criterion 3's parenthetical ("the new holder owns the name, in both the memory scan and the Redis index") is untested. That is the only place a broken Redis index rewrite could be caught. - direction: on the third add, pass the removed holder's id: `expect(await add(roomId, makePlayer("p3", { nameKey: "bob" }), 50, ["p1"])).toBe("name_taken");`. The production change it fails on: memory.ts:108-112 replaced by the first-holder check above, or redis.ts:65 `HSET` to `HSETNX` on KEYS[2]. Precondition: p1 (removed) and p2 (not removed) are both stored with nameKey "bob". Value before the break: `name_taken`; after: `ok`. I ran that assertion in the scratch: it passes at the tip (61/61) and fails at contract.ts:302 under the memory break. Add a claim row for it to the mutation record.
2. Implementer report 3, Mutation checks, last row - test - `mutation-items.sh` lists these changed assertions as items: `src/lib/store/memory.test.ts:80`, `:110`, `:124`, and `src/lib/store/redis.test.ts:284`. Their record row gives "n/a (not a new check)" and no failing `file:line`. - why it matters: each assertion the diff changes is in the checked unit, and a row with no failing line counts as an empty row. - direction: for each memory.test.ts item, record a break in memory.ts `addPlayer` that fails that assertion, with its own `file:line`. Example: an `addPlayer` that returns `"name_taken"` when `removedIds` is empty fails all three with `ok` expected. For redis.test.ts:284, record the break and the line it fails at. Also state that the `describe.skipIf` block does not run without REDIS_TEST_URL/TOKEN (REPO.md Tooling gaps), the same way the record already handles the Redis contract run.

## Acceptance criteria

1. Removed holder frees the nameKey (contract): **pass**. The test is room-store.contract.ts:280-285; at the base, :284 returns `name_taken` (implementer's base run, Bug regression section). Memory runs it here. Redis runs it only in CI.
2. Holder not in the list while another id is still gets `name_taken`: **pass**. Contract :287-294. The skip-all break fails :291 (record).
3. Third add after a takeover returns `name_taken`, new holder owns the name, `listPlayers` keeps the removed record: **fail**. `listPlayers` (:303) passes. The ownership claim is unverified: :302 passes no removed ids, so it cannot tell whether the name moved (blocking finding 1).
4. Check order with removed ids passed; `room_full` counts the removed record: **pass**. Contract :306-312 covers the `room_full` count. The order is unchanged in code: memory.ts:107-113 and redis.ts:54-63 both run room_full, then name, then id. The pre-existing order cases still pass. See the note below on order tests.
5. Service: a same-name join and a cased/spaced-variant join both succeed as new players, the old token gets `player_removed`, the view lists the new player and not the removed one, and the test fails at the base: **pass**. service.test.ts:2075-2090 is an it.each over both variants. Base failure is recorded at :2083. A new `playerId` is implied by :2086, since a reused bob id would be filtered from the view.
6. Two joins after a removal, the second gets `name_taken`: **pass**. service.test.ts:2092-2099; my probe break failed it too.
7. Every test that calls or wraps `addPlayer` compiles and passes; typecheck passes: **pass**. `npm run lint` and `npm run typecheck` exit 0. `vitest run src/lib/store src/lib/game/service.test.ts` gives 398 passed and 68 skipped (Redis env, environmental).
8. No INVARIANTS.md regressions: **pass** (see below).

## Invariants touched

- Room password gates the room (src/lib/**): holds. `joinRoom` still checks the password before `addPlayer`. The change only passes `removedIds(doc)` from the doc it already loaded (service.ts:194).
- Prompts stay hidden until played (src/**): holds. No payload changes.
- One server-side matching function (src/**): holds. No answer comparison is touched. nameKey normalization is unchanged.
- No answer shown before the reveal: does not apply (no src/app or src/components change).

## Contract and scope

- types.ts doc claim: "A stored record whose id is in `removedIds` does not hold its `nameKey`, but still counts toward `maxPlayers`." True for memory (the size check comes first and the scan skips removed ids) and for Redis (HLEN comes first; the HGET holder check skips a removed holder; HSET on ok moves the index).
- The service.ts:178 comment "Removed players' records stay in the store" is kept and still true.
- spec-checklist: names match CONTEXT.md (`removedPlayerIds`, `removedIds`). Nothing out of scope is implemented: `room_full` still counts removed records, records are not deleted, and the notice is untouched. No invented constants.
- Pre-existing tests edited: the "keeps a removed player's name taken" test is replaced, which the ticket Scope allows. The other edits only add the new argument at call sites and change no assertion.
- Bug record: the regression fails at the base on contract:284 and service.test.ts:2083, the assertions that name the bug. The fix lands at the cause the ticket names (the store's name check, with removed ids from the service).
- Mutation record: the `mutation-items.sh` hash at the tip is `fffda7bb... 57cf9dd208b74ed4`, equal to the implementer's final hash. Rows checked line by line: service.test.ts items 2075 (claims: take the name -> 2083, token stays removed -> 2085, cased row -> 2088), 2087, 2088, 2092 (-> 2098), and 2101 (both claims), plus redis.test.ts:128/131. All match apart from the findings above. The contract file's tests are not listed by the script, so I checked them by hand; finding 1 is the gap.

## Linter

`npm run lint` (eslint) and `npm run typecheck` (`next typegen && tsc --noEmit`) both exit 0. No issues.

## Review bot

REPO.md has no `reviewBot` block; skipped.

## Conventions

- The memory.ts `_expiresAt` placeholder is needed for the positional `removedIds`, and eslint passes. Sibling methods (memory.ts `submitAnswer`) leave out trailing unused params, which is not possible here.
- The redis.ts ARGV extension follows the CREATE_ROOM variable-length ARGV loop (redis.ts:35-41).
- The service test it.each with a tuple table matches its neighbor at service.test.ts:2059. The new contract cases follow the suite's `createdRoom` + `add` helper pattern.

## UI inspection

Not run: the diff changes no UI (store, service, and tests only).

## Review checklist (REPO.md)

- Every diff: no Next.js API use changed, no `"use client"` file changed, no request-data component touched.
- Shared code (src/lib/**): no next.config.ts change.
- App UI: not touched.

## Non-blocking notes

- The two stores diverge on an input production cannot produce: a removed list that drops an id it held before. Example: add p1 "bob", then p2 "bob" with ["p1"], then p3 "bob" with ["p2"]. Memory returns `name_taken` (p1 is not in the list); Redis returns `ok` (the index holder p2 is removed). `RoomDoc.removedPlayerIds` only grows (rules.ts:161), so `joinRoom` never sends such a list.
- No test checks the order name_taken-before-id_taken, or room_full-before-name_taken, with a non-empty removed list. The code order is plainly unchanged, so this is not blocking.
- The Lua holder loop does not break on a match. This is harmless (the list is short).

## Coverage

Reviewed the full diff of src/lib/store/types.ts, memory.ts, redis.ts, room-store.contract.ts, memory.test.ts, redis.test.ts, and src/lib/game/service.ts and service.test.ts. Also read rules.ts `removedIds` and the remove path. Not reviewable here: running the Redis Lua (no REDIS_TEST_URL/TOKEN). I judged it by reading: HGET returns false for a missing field, so `if holder` is correct, and ARGV 6..n are the removed ids as the stub test pins. Probe edits in the scratch were reset before removal.

## Required fixes

- [ ] src/lib/store/room-store.contract.ts:302 - pass the removed holder's id on the third add: `expect(await add(roomId, makePlayer("p3", { nameKey: "bob" }), 50, ["p1"])).toBe("name_taken");`. It fails when memory.ts:108-112 checks only the first stored holder of the nameKey, or when redis.ts:65 writes the names index with HSETNX (before the break: `name_taken`, after: `ok`). Record the claim row (the new holder owns the name) with this break and the failing line.
  criterion: 3: Store contract: after a removed holder's name is taken over by a new player, a third `addPlayer` with that `nameKey`, with the removed holder's id passed as removed, returns `name_taken` (the new holder owns the name, in both the memory scan and the Redis index), and `listPlayers` still returns the removed record.
- [ ] src/lib/store/memory.test.ts:80 - fill the mutation-record rows for memory.test.ts:80, :110, :124 and redis.test.ts:284 with a break and that assertion's own failing `file:line` (for redis.test.ts:284, the break plus a note that its block is skipped without REDIS_TEST_URL/TOKEN), replacing "n/a".

## Verdict
verdict: REQUEST_CHANGES
tip: fffda7bbf7454d8f1fe55bdb7131491168f13607
text-only: no
