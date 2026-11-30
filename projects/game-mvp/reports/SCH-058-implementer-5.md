# SCH-058 implementer report 5

- Ticket: SCH-058. Branch: sch-058-fish-color. Tip: d9240d22a14b002491f42dff0ee1ee6496c7e663.
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-058-fish-color
- Resumed from the earlier run: commit 71180d7 held the full implementation. The interrupted run left two uncommitted test edits, each deleting a `not.toBe(fallbackFishColor(...))` precondition assertion. I kept them and committed them (0f442fb). `other` in `fish-color.test.ts` is built as fallback+1, and `stored` in `service.test.ts` is built the same way, so those assertions could not fail. (A `git checkout -- src` to discard them was denied by the permission layer, and I did not retry.)
- Reworked in this pass (d9240d2): in the `rules.test.ts` stored-color view test, the fallback id `pb` hashes to 0. A `?? 0` break in `rules.ts` passed that row. The test now uses `pc` (fallback 1) and asserts `fallbackFishColor("pc")` is not 0.

## Files touched (branch against origin/main)
- src/lib/game/fish-color.ts: new, client-safe color contract (FISH_COLORS, FishColor, nextFishColor, fallbackFishColor, fishColorVar, playerColor).
- src/lib/game/types.ts: `PlayerRecord.color?`, `PlayerView.color`.
- src/lib/game/service.ts: `joinRoom` reads `listPlayers` once and sets `record.color` to `nextFishColor(count)`; removed records are counted.
- src/lib/game/rules.ts: `buildRoomView` sets `color: p.color ?? fallbackFishColor(p.playerId)`.
- src/components/room/room-view-fixture.ts: `makePlayers` fills `color` as `i % FISH_COLORS`.
- Tests: fish-color.test.ts (new), room-view-fixture.test.ts (new case), api.test.ts (state route colors), rules.test.ts, service.test.ts, round-view.test.tsx, reveal-view.test.tsx.

## Tests
- Lint, typecheck: pass, zero issues. `npm run build`: pass (run before the test-only commits). `npm test` at the final tip: 51 files passed, 1723 passed, 63 skipped, 0 failed. No codegen is configured. No acceptance spec added or edited.
- Invariants encoded:
  - Modulus is `FISH_COLORS` (5).
  - The fallback is stable, in 0 to 4, and covers all five values.
  - `fishColorVar` maps 0 to 4 to `--f1` to `--f5`.
  - The entry's color wins over the fallback.
  - Colors are assigned in join order and wrap after five.
  - A removed player's slot is not reused.
  - Colors stay stable across views.
  - Stored records without a color get the fallback.
  - The state route returns colors in 0 to 4.
  - `makePlayers` follows `index % 5`.

## Pre-existing tests edited (ticket's Existing tests rule, incl. respec 1)
- rules.test.ts: `playersIn` rows of the view-secrets and lock-drinks tests, and the players `toEqual` rows, now expect `color`.
- service.test.ts: the lobby view `players` expectation, and the join test's stored-record `toEqual` (`color: 0` at line 260).
- round-view.test.tsx: the `players` array. reveal-view.test.tsx: `players` built from entries.

## Doc claims
- fish-color.ts, `nextFishColor`: "The color for a new player's record, given how many records the room already holds." It returns `count % FISH_COLORS`.
- fish-color.ts, `fallbackFishColor`: "A stable color from the player id, for records stored without one." It is a pure hash of the id.
- fish-color.ts, `playerColor`: "The color the room view gives the player, else the id's fallback (a reveal entry for a removed player)." It uses `find(...)?.color ?? fallbackFishColor`.
- types.ts, `PlayerRecord.color`: "Absent on records stored before colors were assigned." The field is optional.
- service.ts, `joinRoom`: "Removed players' records stay in the store, so their slots are never reused." It counts `listPlayers`, and `removePlayer` only records the id in `removedPlayerIds`.

## Mutation checks
`mutation-items.sh` first run: `at 0f442fb898647e6542a86f04ecd4334795b34172 b7574aa0cb7cb3e7`. Final tip: `at d9240d22a14b002491f42dff0ee1ee6496c7e663 3d0fd26426f5e498`. The hash differs because of the `rules.test.ts` edit (the 496 test and its new precondition assertion). Those items were re-run after the edit, and are marked "re-run" below. The checks ran in the `mutate-SCH-058` scratch, a leftover that already existed. I removed it, then created it fresh at the branch tip, provisioned it with `npm ci`, and copied in the `rules.test.ts` edit. `tree-record.sh` on the task checkout before creating the scratch gave a clean listing and hash 6d9b3f28...; after removal and committing it gave the same hash 6d9b3f28... (the one intervening change was my rules.test.ts commit, made after the breaks, which was not part of the breaks). I never edited the task checkout during breaks. Under "Fixed alternative" below, the "rejected alternative" break is the one marked ALT.

| Item (file:line) | Break | Failing line |
|---|---|---|
| fish-color.test.ts:17 row [0,0] | fish-color.ts nextFishColor returns 1 for count 0 | fish-color.test.ts:22 |
| :18 row [4,4] | returns 3 for count 4 | :22 |
| :19 row [5,0] | returns 5 for count 5 | :22 |
| :20 row [7,2] | returns 7 for count 7 | :22 |
| :22 assertion | `% 4` instead of `% FISH_COLORS` | :22 (rows 4,5,7), :27 |
| :26 | `FISH_COLORS = 6` | :26 |
| :27 | `% 4` | :27 |
| :34 | fallback adds Math.random | :34 |
| :35 | fallback returns hash%5 + 1 (out of range) | :35 |
| :40 | ALT: `hash % 3` (not all five values); a constant hash fails too | :40 |
| :46 to :50 rows | `fishColorVar` wrong string for one color k at a time (5 breaks) | :52, each on its own row |
| :62 | playerColor ignores the entry (`undefined ??`) | :62 |
| :66 | fallback branch returns 0 | :66 |
| rules.test.ts:486 test | rules.ts drops `p.color` (always fallback) | :488 |
| rules.test.ts:501 (re-run) | `p.color ?? 0` and `p.color ?? fallbackFishColor('x')`; also fallback returning 0 | :502 for the first two, :501 for fallback=0 |
| service.test.ts:274 | `nextFishColor(0)` | :274 |
| service.test.ts:289 | `nextFishColor(0)` | :289 |
| service.test.ts:294 | ALT: count excludes removed records | :294 |
| service.test.ts:308 | rules.ts `?? 0` | :308 |
| service.test.ts:260 (stored `toEqual`) | count + 1 | :253 test |
| api.test.ts:168 | count + 1 | :168 |
| room-view-fixture.test.ts:7 | `i % 4` | :7 |

Note on service.test.ts:260. The `count + 1` break fails the join test at :253, which is the stored-record `toEqual` that carries `color: 0` at :260.

## Invariant check
Upheld. The change adds one index field to the player entries. It reads no answer, prompt, or password. The `rules.test.ts` secrets check passes unchanged.

## Unverified assumptions
None added. The ticket already lists the Redis round trip assumption.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: d9240d22a14b002491f42dff0ee1ee6496c7e663
