# SCH-058 review 8

- Branch: sch-058-fish-color, tip 08f3dbebefbe9d23fd16170ff7a78f86f95cf537, base origin/main. Re-review after Rework 1 (review 6 bounced tip d9240d2). This is a full review of the diff, plus a check that each of review 6's Required fixes landed.
- Scratch: /home/choin/git/schools/.claude/code-factory/worktrees/review-sch-058-fish-color (`npm ci` run there).
- Ran: `npm run lint && npm run typecheck` (clean); `npm test` (51 files, 1723 passed, 63 skipped, 0 failed); `mutation-items.sh` over origin/main.

## Review 6 Required fixes

`git diff d9240d2..HEAD` touches only the three lines named below. Each fix landed verbatim:

1. fish-color.test.ts:65-67: the missing id is now `ids[3]`. The precondition `expect(fallbackFishColor(ids[3])).not.toBe(other)` comes first (:66), then `expect(playerColor(players, ids[3])).toBe(fallbackFishColor(ids[3]))` (:67). The break `players.find(() => true)` is recorded in implementer report 7 as failing at :67. Done.
2. service.test.ts:302 and :308: `stored` is now built from `fallbackFishColor("bbbbbbbbbbbb")`, and `expect(fallbackFishColor("aaaaaaaaaaaa")).not.toBe(0)` comes before the final `toEqual`. Report 7 records both breaks at rules.ts:306 (`?? 0`, and the stored color dropped) failing at :309. Done.
3. eslint.config.mjs:20: `"src/lib/game/fish-color.ts",` is added to the shared-module `files` list, and lint is clean. Done.

## Blocking findings

None.

## Acceptance criteria

1. nextFishColor maps a count to the count modulo five: pass. fish-color.test.ts:16-22 (rows 0, 4, 5, 7) and :27 (count 16 gives 1).
2. fallbackFishColor is stable, stays in 0 to 4, and covers all five values: pass. fish-color.test.ts:32-41.
3. fishColorVar maps 0-4 to `var(--f1)`-`var(--f5)`: pass. fish-color.test.ts:45-53; fish-color.ts:22.
4. playerColor returns the entry's color when the id matches, else the fallback: pass. fish-color.test.ts:61-68. Now that the missing id's fallback differs from the entry's color (asserted at :66), an implementation that ignores the id fails at :67.
5. Joins get colors 0, 1, 2, the sixth record gets 0, and the first stored record carries color 0: pass. service.test.ts:265-275 and :260; api.test.ts:159-169.
6. A removed player's slot is not reused: pass. service.test.ts:277-295. service.ts:178 counts every record returned by `listPlayers`.
7. A player's color is unchanged across later views: pass. service.test.ts:289 and :294.
8. Records without a color get the fallback, and a stored color wins: pass. rules.ts:306; rules.test.ts:496-503; service.test.ts:297-310. Both data dependencies are now asserted (:308 here, rules.test.ts:501).
9. Every player served through the state route has a numeric color in 0 to 4, and the key-set and secrets checks pass unchanged: pass. api.test.ts:159-169 runs over the real handlers. The only edits to the rules.test.ts secrets and key-set tests are to the `playersIn` rows.
10. makePlayers gives the index mod 5 for more than five names: pass. room-view-fixture.test.ts:5-8.
11. lint, typecheck, and test pass, and a PlayerView literal without `color` is a type error: pass. All three ran clean here, and `PlayerView.color` is required (types.ts:76).
12. No INVARIANTS.md regressions: pass (see below).

## Invariants touched

- No answer shown before the reveal: holds. The only addition to the view is an integer color per player, and no component reads it.
- One server-side matching function: holds. No matching code changed.
- Room password gates the room: holds. `joinRoom` checks the password before the new `listPlayers` read. No new route.
- Prompts stay hidden until played: holds. No prompt or list data was added to any payload.

## Contract and checklist

- The names match design/M5.md Contracts "Fish color" exactly. Behavior rules "join color" and "view color" hold. Out of scope is respected: no component reads `color`, and there are no CSS tokens, no Fish components, and no RoomStore or request-shape change.
- spec-checklist: every item passes. No open question is answered with a constant.
- Pre-existing test edits are all covered by the Existing tests rule (respec 1 included). The rework edited only tests this ticket added.
- Doc claims: report 7 adds none. The comments added earlier (service.ts:177, types.ts:55, and the fish-color.ts doc comments) still hold against the code.
- Mutation record: `mutation-items.sh` gives `at 08f3dbebefbe9d23fd16170ff7a78f86f95cf537 f2ffd3719668826d`, which equals the hash in implementer report 7. No acceptance-test report exists.
  - Items changed in the rework are covered by their own rows in report 7: fish-color.test.ts:65/:66/:67 and service.test.ts:297/:308/:309.
  - Every other printed item is unchanged since report 5, its code is unchanged too, and it has its own row in report 5.
  - rules.test.ts:486 is a test item; report 5's row fails at :488, inside that test's `toEqual`.

## Linter

`npm run lint && npm run typecheck`: no issues.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

Not run. The diff changes no UI that renders in a browser: it touches types, server logic, a fixture, tests, and the lint config.

## Non-blocking notes

- src/lib/game/fish-color.test.ts:1 still lacks the `// @vitest-environment node` header that the other `src/lib/game/*.test.ts` files carry (for example rules.test.ts:1).
- src/components/room/reveal-view.test.tsx:39, service.test.ts:302, and rules.test.ts:497 use the literal `5`. The fixture and fish-color.test.ts use `FISH_COLORS`.

## Coverage

Files reviewed: every file in the diff (eslint.config.mjs, fish-color.ts, fish-color.test.ts, types.ts, service.ts, service.test.ts, rules.ts, rules.test.ts, room-view-fixture.ts, room-view-fixture.test.ts, round-view.test.tsx, reveal-view.test.tsx, api.test.ts). I also read design/M5.md Fish color, INVARIANTS.md, spec-checklist.md, LESSONS.md (no entries), and implementer reports 5 and 7.

REPO.md Review checklist:
- Every diff: no Next.js API use and no `"use client"` file changed.
- Shared code: no `next.config.ts` change.
- App UI: the only `src/app/**` change is a test file.

The LSP tool was not used; the typecheck covers any `PlayerView` construction site the diff missed.

## Verdict
verdict: APPROVE
tip: 08f3dbebefbe9d23fd16170ff7a78f86f95cf537
