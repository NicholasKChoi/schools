# SCH-058 implementer report 7 (Rework 1)

Ticket SCH-058, branch sch-058-fish-color, tip 08f3dbebefbe9d23fd16170ff7a78f86f95cf537, checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-058-fish-color. Previous tip d9240d22 (checkout.sh reused it; no origin ref, so no own-commit check applies).

## Files touched
- src/lib/game/fish-color.test.ts: "id not in the list" case uses ids[3]; asserts its fallback differs from the list entry's color first.
- src/lib/game/service.test.ts: `stored` built from "bbbbbbbbbbbb"; added `expect(fallbackFishColor("aaaaaaaaaaaa")).not.toBe(0)` before the final toEqual.
- eslint.config.mjs: added src/lib/game/fish-color.ts to the shared-module files list.
- Ticket Required-fixes boxes ticked.

## Tests
- fish-color.test.ts + service.test.ts: 252 passed. Full `npm test`: 51 files, 1723 passed, 63 skipped, 0 failed.
- Invariants encoded: playerColor honors the id, and the stored-vs-fallback color is distinguishable in the service view.
- No pre-existing test assertions edited beyond the three the Required fixes name (both are tests this ticket added).

## Doc claims
None added or changed.

## Mutation checks
`mutation-items.sh` at 08f3dbebefbe9d23fd16170ff7a78f86f95cf537 f2ffd3719668826d. Rebuilt only for items changed in this pass (the other items' lines and text are unchanged from the prior pass). Ran in the `mutate-sch-058` scratch (provisioned with `npm ci` through run.sh). tree-record.sh on the task checkout before and after: hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f both times, empty status listing (changes committed first).

| Item | Break | Failing assertion |
|------|-------|-------------------|
| fish-color.test.ts:66 / :67 (id not in list) | fish-color.ts:28 `players.find(() => true)` (ignores the id, the rejected alternative) | fish-color.test.ts:67 |
| service.test.ts:309 (stored color wins, fallback else) | rules.ts:306 `p.color ?? 0` | service.test.ts:309 |
| service.test.ts:309 | rules.ts:306 stored color dropped (`fallbackFishColor(p.playerId)`) | service.test.ts:309 |
| service.test.ts:308 (data guard) | fish-color.ts:20 `fallbackFishColor` returns 0 | service.test.ts:308 |
| fish-color.test.ts:66 (data guard) | fish-color.ts:18 `fallbackFishColor` returns `playerId === "player000000" ? 0 : 1` (so ids[3] collides with `other`) | fish-color.test.ts:66 |

## Codegen, build, lint
No codegen. `npm run build` ok. `npm run lint` zero issues, `npm run typecheck` ok.

## Invariant check
Upheld; the change touches only tests and the lint config.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 08f3dbebefbe9d23fd16170ff7a78f86f95cf537
