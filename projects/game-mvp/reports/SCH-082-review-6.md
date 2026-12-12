# SCH-082 review 6

- Ticket: SCH-082 Free a removed player's name for new joins (Bug, risk standard, standalone)
- Branch: sch-082-free-removed-player-name, base origin/main, tip 308b847b81302370eca53acf459dc1c076ae8720 (two commits: fffda7b, 308b847)
- Mode: full review. Review 4 bounced fffda7bb, and the bouncing gate reruns in full. Rework 1 Required fixes confirmed below.
- Scratch: review-sch-082-free-removed-player-name (`npm ci` there; removed after this report)

## Rework 1 Required fixes

1. room-store.contract.ts:302, pass the removed holder's id on the third add: **landed**. Delta fffda7bb..308b847 changes only this line. It now reads `add(roomId, makePlayer("p3", { nameKey: "bob" }), 50, ["p1"])` and expects `name_taken`, wrapped by prettier across :302-304. I probed it in the scratch with memory.ts:108-112 replaced by a first-stored-holder check (`const holder = [...roomPlayers.values()].find((o) => o.nameKey === p.nameKey); if (holder && !removedIds.includes(holder.playerId)) return "name_taken";`). The memory contract run then fails with 1 failed / 60 passed, at `room-store.contract.ts:302:85`. That test is "gives the nameKey to the new player, and keeps the removed record listed". At the tip it passes. Probe reset; `git status` clean. The implementer's claim row (report 5) records the same break and failing line. The Redis HSETNX equivalent is reasoned (no Redis here), which matches the ticket's Unverified assumption.
2. Mutation rows for memory.test.ts:80, :110, :124 and redis.test.ts:284: **landed** (implementer report 5 table). I checked each against the test code:
   - :80 (live room, expects `ok`). Break: memory.ts:107 `>= 0` gives `room_full`, which fails :80.
   - :110 (rows "never created" and "expired", where the room is not live). Break: memory.ts:105 `!live` returns `room_full` instead of `ok`, which fails :110 in both rows.
   - :124 (live room, past expiresAt ignored). The `>= 0` break fails :124.
   - redis.test.ts:284. Break: ADD_PLAYER returns `name_taken` on an empty room, with a note that `describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)` skips the block here and CI runs it, as the fix asked.

## Blocking findings

None.

## Acceptance criteria

1. Removed holder frees the nameKey (contract): **pass**. Test at room-store.contract.ts:280-285. The base run fails on :284 (implementer-3 Bug record). Memory runs it here; Redis runs it in CI only.
2. Holder not in the list while another id is still gets `name_taken`: **pass**. Contract :287-294. The skip-all break fails :291 (implementer-3 record).
3. (rework 1) Third add after a takeover, with the removed holder's id passed, returns `name_taken`, and `listPlayers` keeps the removed record: **pass**. :302 now discriminates; my probe above fails it. `listPlayers` is checked at :305, where the delete-record break fails it (implementer-3).
4. Check order with removed ids passed, and `room_full` counts the removed record: **pass**. `room_full` at contract "counts a removed record toward maxPlayers". `id_taken` comes after the removed-name skip in "returns id_taken for a removed holder's own id". The code order is unchanged in memory.ts:105-113 and redis.ts ADD_PLAYER (HLEN, then the holder check, then HEXISTS on players).
5. Service test: a same-name join and a cased/spaced-variant join succeed as new players, the old token gets `player_removed`, the view lists the new player and not the removed one, and the test fails at the base: **pass**. service.test.ts:2075-2090, base failure recorded at :2083.
6. Two joins after a removal, the second gets `name_taken`: **pass**. service.test.ts:2092-2099.
7. Every test that calls or wraps `addPlayer` compiles and passes; typecheck passes: **pass**. `npm run lint` and `npm run typecheck` exit 0. `vitest run src/lib/store src/lib/game/service.test.ts`: 5 files, 398 passed, 68 skipped (Redis env, environmental per REPO.md Tooling gaps).
8. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- Room password gates the room (src/lib/**): holds. `joinRoom` verifies the password (service.ts:169) before `addPlayer` and only adds `removedIds(doc)` from the doc it already loaded (service.ts:194).
- Prompts stay hidden until played (src/**): holds. No payload changes.
- One server-side matching function (src/**): holds. No answer comparison is touched, and nameKey normalization (`normalizeName`) is unchanged.
- No answer shown before the reveal (src/app, src/components): not touched.

## Contract, scope, and test record

- spec-checklist: names match CONTEXT.md (`removedPlayerIds`, `removedIds`). Nothing out of scope is implemented: `room_full` still counts removed records, records are not deleted, and the notice is untouched. No invented constants. The Game rules items do not apply (no route, payload, or answer-compare change).
- Doc claim types.ts:35-36: "A stored record whose id is in `removedIds` does not hold its `nameKey`, but still counts toward `maxPlayers`." This is true in both stores. The service.ts:178 comment "Removed players' records stay in the store" is kept and still true.
- Pre-existing tests edited: the "keeps a removed player's name taken" test is replaced, which the ticket Scope rule allows. Every other pre-existing edit only adds the new `removedIds` argument.
- Bug record: the regression fails at the base on the assertions that name the bug (contract:284, service.test.ts:2083). The fix lands at the cause the ticket names (the store's name check, given removed ids by the service).
- Mutation record: `mutation-items.sh` over origin/main..tip gives `at 308b847b... 57cf9dd208b74ed4`. Its hash equals the one quoted in implementer report 5, because the only delta is in the contract file, which the script does not list. No acceptance-test report exists for this ticket. I checked every listed item against the rows of implementer-3 and implementer-5:
  - service.test.ts 2075 (with its claim rows), 2087, 2088, 2092, and 2101 (both claims)
  - redis.test.ts 128 and 131
  - memory.test.ts 80, 110, and 124
  - redis.test.ts 284

  Each row has a break and that item's own failing line. I checked the contract tests by hand: each has a row, and the :302 ownership claim now has one too.

## Linter

`npm run lint` (eslint) and `npm run typecheck` (`next typegen && tsc --noEmit`): both exit 0 with no issues.

## Review bot

REPO.md has no `reviewBot` block, so this section was skipped.

## Conventions

- The redis.ts ARGV extension follows the CREATE_ROOM variable-length ARGV loop (redis.ts:35-41).
- The memory.ts `_expiresAt` placeholder is needed because `removedIds` is positional.
- The service test it.each tuple table matches its neighbor (service.test.ts:2059).
- The contract cases use the suite's `createdRoom` and `add` helpers.

No departures from the exemplars (room-store.contract.ts and service.test.ts helpers are reused). LESSONS.md has no entries.

## UI inspection

Not run: the diff changes no UI (store, service, and tests only).

## Review checklist (REPO.md)

- Every diff: no Next.js API use changed, no `"use client"` file changed, and no request-data component touched.
- Shared code: no next.config.ts change.
- App UI: not touched.

## Non-blocking notes

- These carry over from review 4.
- The stores diverge on a removed list that drops an id it held before, which production cannot produce: `removedPlayerIds` only grows (rules.ts:161).
- No test checks room_full before name_taken with a non-empty removed list. The code order is plainly unchanged.
- The Lua holder loop does not break on a match; this is harmless.

## Coverage

I reviewed the full diff of src/lib/store/types.ts, memory.ts, redis.ts, room-store.contract.ts, memory.test.ts, redis.test.ts, src/lib/game/service.ts, and service.test.ts. I also reviewed the delta fffda7bb..308b847 (contract :302 only). Not reviewable here: running the Redis Lua (no REDIS_TEST_URL/TOKEN); I judged it by reading.

## Verdict
verdict: APPROVE
tip: 308b847b81302370eca53acf459dc1c076ae8720
