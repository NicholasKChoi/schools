# SCH-058 review 6

- Branch: sch-058-fish-color, tip d9240d22a14b002491f42dff0ee1ee6496c7e663, base origin/main. Full review (first pass).
- Scratch: /home/choin/git/schools/.claude/code-factory/worktrees/review-sch-058-fish-color (npm ci there).
- Ran: `npm run lint && npm run typecheck` (clean), `npm test` (51 files, 1723 passed, 63 skipped, 0 failed), `mutation-items.sh` over origin/main.

## Blocking findings

1. src/lib/game/fish-color.test.ts:65 - test - The "id not in the list" case uses `ids[1]`, whose fallback is 4. The list's only entry has `color: other`, which is `fallbackFishColor(ids[0]) + 1`, also 4 (`player000000` hashes to 3). So a version of `playerColor` that ignores the id and returns the first entry's color passes both `playerColor` tests. That is the rejected alternative to "the matching entry" (an entry matched by id, not any entry). Example break: fish-color.ts:28, change `players.find((p) => p.playerId === playerId)` to `players.find(() => true)`. Then `playerColor(players, ids[1])` returns 4, and the test expects 4. The record's only break for :66 ("fallback branch returns 0") does not cover this. Direction: use `ids[3]` (`player000003`, fallback 1) as the missing id. First assert the precondition `expect(fallbackFishColor(ids[3])).not.toBe(other)`, then `expect(playerColor(players, ids[3])).toBe(fallbackFishColor(ids[3]))`. Under the break above, the result goes from 1 (correct) to 4 (wrong), so the test fails.
2. src/lib/game/service.test.ts:301 - test - `stored` is built from `fallbackFishColor("aaaaaaaaaaaa")`, but it is put on the `"bbbbbbbbbbbb"` record. The claim "a stored color as is" depends on `stored !== fallbackFishColor("bbbbbbbbbbbb")`. That holds today (2 vs 1) only because both ids happen to hash to 1. Catching the `p.color ?? 0` break also depends on `fallbackFishColor("aaaaaaaaaaaa")` not being 0. The test asserts neither condition (common.md Tests: a test whose meaning depends on the data first asserts that condition; rules.test.ts:501 does this for its own fallback id). Direction: build `stored` from the record it sits on, `const stored = ((fallbackFishColor("bbbbbbbbbbbb") + 1) % 5) as FishColor;`, and add `expect(fallbackFishColor("aaaaaaaaaaaa")).not.toBe(0);` before the final `toEqual`. Breaks this then catches by construction: rules.ts:306 `p.color ?? 0` changes the view from `[1, 2]` to `[0, 2]`, and `color: fallbackFishColor(p.playerId)` (stored color dropped) changes it from `[1, 2]` to `[1, 1]`.
3. eslint.config.mjs:13 - contract - `src/lib/game/fish-color.ts` is a module shared by server and client code, but it is missing from the shared-module `files` list. The rule at eslint.config.mjs:12 is that a module in this directory is either on that list or imports `"server-only"`. Every other shared module in the directory (types.ts, limits.ts, schemas.ts, errors.ts, auth-header.ts, parse-answer-lines.ts) is listed. The ticket's Scope says `eslint.config.mjs` enforces the file's client safety per file, which is true only once it is listed. As it stands, nothing stops a later edit from adding `server-only` or `"use client"` to the module the client screen tickets will import. Direction: add `"src/lib/game/fish-color.ts",` to the `files` array at eslint.config.mjs:13-20, then re-run `npm run lint`.

## Acceptance criteria

1. nextFishColor modulo five: pass. fish-color.test.ts:16-22 rows 0/4/5/7, plus :27 (count 16 gives 1, so `% 4` and `% 6` both fail).
2. fallbackFishColor stable, 0 to 4, covers all five values: pass. fish-color.test.ts:32-41. I checked the 40 fixture ids, and all five values occur.
3. fishColorVar 0-4 to `var(--f1)`-`var(--f5)`: pass. fish-color.test.ts:45-53, fish-color.ts:22.
4. playerColor uses the entry's color when present, else the fallback: the code passes (fish-color.ts:26-31). The not-in-list test cannot tell the code apart from one that returns any entry's color (blocking finding 1).
5. Join colors 0,1,2, the sixth record gets 0, the first stored record carries color 0: pass. service.test.ts:265-275 and :260; api.test.ts:159-169.
6. A removed player's slot is not reused (next join gets 3, not 1): pass. service.test.ts:277-295; service.ts:178 counts `listPlayers`, and `removePlayer` (service.ts:511-544) only edits the doc.
7. Color unchanged across later views: pass. service.test.ts:289 and :294 (Ann 0 and Cy 2 hold after the removal and Dee's join).
8. Records without a color get the fallback, a stored color wins: pass. rules.ts:306; rules.test.ts:496-503 and service.test.ts:297-309. The service test's data dependence is blocking finding 2.
9. The state route gives every player a numeric color in 0 to 4; key-set and secrets checks unchanged: pass. api.test.ts:159-169 over the real handlers. The rules.test.ts secrets and view-key tests pass, and their edits are limited to the `playersIn` rows.
10. makePlayers gives index mod 5 for more than five names: pass. room-view-fixture.test.ts:5-8, room-view-fixture.ts:11.
11. lint, typecheck, and test pass; a PlayerView literal without `color` is a type error: pass. All three were run here and are clean. `PlayerView.color` is required (types.ts:76).
12. No INVARIANTS.md regressions: pass (see below).

## Invariants touched

- No answer shown before the reveal: holds. The view gains only an integer color per player, and no component reads it.
- One server-side matching function: holds. No matching code is touched.
- Room password gates the room: holds. `joinRoom` still checks the password (service.ts:167) before the new `listPlayers` read at :178. No new route or read path.
- Prompts stay hidden until played: holds. No prompt or list data is added to any payload.

## Contract and checklist

- The design names (design/M5.md Contracts "Fish color") match exactly: `FISH_COLORS`, `FishColor`, `nextFishColor(existingPlayerCount)`, `fallbackFishColor`, `fishColorVar`, `playerColor(players, playerId)`.
- Behavior rules "join color" and "view color" hold. The "rejoin keeps the stored color" row has no code path: `joinRoom` always creates a new record, so nothing is closed off.
- Out of scope is respected: no component reads `color`, no CSS tokens, no Fish components, no RoomStore or request-shape change.
- No open question is answered with a constant.
- spec-checklist items pass.
- Pre-existing test edits are all within the ticket's Existing tests rule (respec 1 included): rules.test.ts `player()` helper and fixtures, `playersIn`, :486 and the removed-players `toEqual`; service.test.ts :260 and the lobby `players`; round-view.test.tsx `players`; reveal-view.test.tsx `makeView` players.
- Doc claims: I checked all five against the code, and each holds. In particular, the service.ts:177 comment is true, because `removePlayer` only adds the id to `removedPlayerIds`.
- Mutation record: `mutation-items.sh` gives `at d9240d22a14b002491f42dff0ee1ee6496c7e663 3d0fd26426f5e498`, which equals the hash in implementer report 5. There is no acceptance-test report. Every printed item has a row whose failing line is its own:
  - Test items are covered by the rows of their own assertions.
  - The :52 assertion is covered by the :46-:50 rows failing at :52.
  - The :502 assertion is covered by the rules.test.ts:501 row failing at :502.
  - The recorded breaks are real. Blocking finding 1 is a rejected alternative the record did not try.

## Linter

`npm run lint && npm run typecheck`: no issues.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run. The diff changes no UI that renders in a browser: it touches only types, server logic, a test fixture, and tests, and no component reads `color`.

## Non-blocking notes

- src/lib/game/fish-color.test.ts:1 has no `// @vitest-environment node`. Every other `src/lib/game/*.test.ts` has it (for example parse-answer-lines.test.ts:1). Without it the file runs in the default jsdom environment.
- src/components/room/reveal-view.test.tsx:39 uses the literal `5`. room-view-fixture.ts:11 uses `FISH_COLORS`.
- src/lib/game/fish-color.test.ts:26 `expect(FISH_COLORS).toBe(5)` pins the contract constant. It is the only assertion that fails if the constant changes, since `FISH_COLORS * 3 + 1` gives 1 for any modulus, so it is kept.

## Coverage

Reviewed every file in the diff: fish-color.ts, fish-color.test.ts, types.ts, service.ts, service.test.ts, rules.ts, rules.test.ts, room-view-fixture.ts, room-view-fixture.test.ts, round-view.test.tsx, reveal-view.test.tsx, api.test.ts. Also read redis.ts `listPlayers`/`addPlayer` (the record round-trips through `JSON.stringify`/`parseStored` unchanged, so the ticket's unverified assumption holds by reading), `removePlayer`, eslint.config.mjs, AGENTS.md, and the design contract.

REPO.md Review checklist:
- Every diff: no Next.js API use and no `"use client"` file changed.
- Shared code: no `next.config.ts` change.
- App UI: no `src/app/**` change besides a test file.

LESSONS.md has no entries. I did not use the LSP tool. The typecheck covers missed `PlayerView` construction sites, and grep shows the only non-test constructors are rules.ts and room-view-fixture.ts.

## Required fixes

- [ ] src/lib/game/fish-color.test.ts:65 - Use `ids[3]` as the id not in the list. Assert `expect(fallbackFishColor(ids[3])).not.toBe(other)` first, then `expect(playerColor(players, ids[3])).toBe(fallbackFishColor(ids[3]))`. Record the break `players.find(() => true)` at fish-color.ts:28 failing at the new assertion.
- [ ] src/lib/game/service.test.ts:301 - Build `stored` from the record it sits on, `((fallbackFishColor("bbbbbbbbbbbb") + 1) % 5) as FishColor`. Add `expect(fallbackFishColor("aaaaaaaaaaaa")).not.toBe(0);` before the final `toEqual`. Record the breaks `p.color ?? 0` and stored color dropped at rules.ts:306.
- [ ] eslint.config.mjs:13 - Add `"src/lib/game/fish-color.ts",` to the shared-module `files` list and re-run `npm run lint`.

## Verdict
verdict: REQUEST_CHANGES
tip: d9240d22a14b002491f42dff0ee1ee6496c7e663
text-only: no
