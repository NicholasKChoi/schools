# SCH-013 implementer 7 (Rework 1)

- Ticket: SCH-013, rework pass for "Rework 1 - 2026-11-24 (review)" (review report SCH-013-review-6.md)
- Branch: `sch-013-game-service-rounds`, tip `65b82bb5bb50d6454692633e78923675653590da` (previous tip `ffd102d96611809c49adc4674e80b60d9d9296c2`), base `origin/main`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-013-game-service-rounds`
- `checkout.sh task` reused the checkout at the same tip (`ffd102d`). There was no `origin/sch-013-game-service-rounds` ref, so the own-commit check was skipped, as common.md allows.

## Required fixes (all ticked in the ticket)

- [x] Break recorded for the `expectGameError(call(r), code)` line (old :1040, now :1049). See break A below.
- [x] Break recorded for the post-close doc check at :504. See break B below.
- [x] Renamed the test to exactly `"%s gives %s and leaves the doc and the reveal unchanged"`.
- [x] Added `revealFirstRound(r)` and `playToEnd(r)` right after the `roundRoom` / `answer` / `view` / `advance` helpers. They replace the copied setup in all 7 blocks: the phase rows `revealed` and `ended`, the stale rows "repeat from a reveal", "wrong round index", and "game ended", the walk test "plays each prompt in order", and the due-round row "last round". No assertion changed. I re-ran the recorded breaks that cover those blocks (C to K below).

## Files touched

- `src/lib/game/service.test.ts`: adds the two setup helpers, uses them in 7 blocks, and renames one test. The diff is +22/-21.

`service.ts` is unchanged in this pass.

## Tests run

- `npx vitest run src/lib/game/service.test.ts`: 103 passed.
- `npm test` (commands.unit): 21 files passed, 563 tests passed, 58 skipped.
- No acceptance spec was added or edited (`acceptanceHarness` is empty).
- The invariants these tests encode are unchanged from implementer-5. Only setup moved into helpers.

## Pre-existing tests edited

None in this pass. The changed SCH-010 test at :488-508 was not touched again.

## Doc claims

Two helper doc comments were added. I checked each against the code.
- `/** Ann and Bob answer round 0, which closes it. */` on `revealFirstRound`. `roundRoom` starts round 0 with Ann and Bob as the only round players (Late joins after the start, and `roundRoom` asserts this). `roundIsDue` therefore closes the round once both have answered. Breaks C to K confirm the phase is `revealed` or `ended` downstream.
- `/** Closes round 0, plays round 1 with Ann, Bob, and Late, and ends the game. */` on `playToEnd`. The helper body does exactly this. Break G shows that the `ended` precondition at :718 depends on it.

## Pinned outputs

None.

## Mutation checks

All breaks ran in the `mutate-SCH-013` scratch, created with `checkout.sh scratch ... mutate-SCH-013 sch-013-game-service-rounds sch-013-game-service-rounds` at the committed tip `65b82bb`.
- The task checkout was clean, so nothing needed to be copied in or committed in the scratch.
- Provisioning: `npm ci --cache <scratch>/.npm-cache`, through run.sh. A plain `npm ci` failed with EROFS on `~/.npm/_cacache` under the sandbox, so I gave it a cache directory inside the scratch. `commands.codegen` and `acceptanceSetup` are empty.
- After each break: `git checkout -- <file>`, then `git diff --exit-code` printed RESET.
- The scratch was removed with `checkout.sh remove`.
- `tree-record.sh` on the task checkout, before and after: the status listing is empty and the hash is `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

| # | Break (file:line) | Run against | Failure |
|---|---|---|---|
| A | `service.ts:407-409`: deleted the `not_host` check in `advanceRoom` | "a player's advance gives not_host and leaves the doc and the reveal unchanged" | `service.test.ts:1049` (`expectGameError(call(r), code)`, which was :1040 before the helpers were added): "expected null to be an instance of GameError". Only that row failed; the other 5 passed. |
| B | `service.ts:309`: replaced `await deps.store.swapRoom(roomId, current.version, next)` with `true` | "is read-only before the deadline plus grace, and %s's view closes the round at it", host row and unanswered-player row | Both rows fail at `service.test.ts:504:48`, the post-close stored-doc `toEqual`: "expected { version: 2 } to deeply equal { version: 3 }" |
| C (=32) | `service.ts:338`: dropped `doc.phase !== "answering"` from the phase/round check | "gives round_closed in revealed / ended" (both use the helpers) | `:719` via `expectGameError`: "expected 'answer_empty' to be 'round_closed'", both rows |
| D (=55) | `service.ts:413`: removed the `from` comparison | all 4 "%s gives stale_state" rows (3 use the helpers) | `:1122` (`expectGameError(advance(r, req), "stale_state")`): null, a startRound Error, or `internal` in place of a `stale_state` GameError |
| E (=56) | `service.ts:413-417`: `from` comparison moved after the swap | "a revealed from with the wrong round index gives stale_state" | `:1123` snapshot: "expected { doc: { version: 4 } } to deeply equal { doc: { version: 3 } }" |
| F (=62) | `service.ts:396`: `loadPrompt(deps, roomId, 0)` | "plays each prompt in order, ..." | `:1158` `next.round` toMatchObject: the prompt was not 'Name a fruit' |
| G (=64) | `rules.ts:79`: `endGame` returns `phase: "revealed"` | walk test; due-round row "last round"; phase row `ended`; stale row "game ended" | walk `:1166` (`ended` toMatchObject); due-round `:1199` ("expected 'revealed' to be 'ended'"); phase row `:718` precondition (the `playToEnd` setup); stale row `:1122` |
| H (=63) | `service.ts:397`: `startRound` given only the previous round's players | walk test | `:1159` `playerIds`: 2 ids, expected 4 |
| I (=61) | `service.ts:417`: a second swap after a successful advance | walk test | `:1157`: "expected 6 to be 5" |
| J (=65) | `service.ts:148`: `game_ended` check made unreachable (`&& doc.version < 0`) | walk test | `:1167` `expectGameError(joinRoom(...), "game_ended")`: null |
| K (=66) | `service.ts:411`: `advanceRoom` compares `from` against `room.doc` (the pre-finalize doc) | both "closes the round first when %s" rows | `:1197`: `stale_state` GameError thrown at the advance |
| L (=74) | `service.ts:277-279`: `storeReveal` passes only the players who answered | due-round row "last round"; changed test (host and Bob rows) | `:1200` reveal `toEqual(expected)`: `entries: []`; `:506` `bobEntry` undefined |

No stated-choice criterion is new in this pass.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passed.
- `npm run lint && npm run typecheck` (commands.lint): clean. typecheck runs `next typegen && tsc --noEmit`.
- `git diff --stat origin/main` shows only `src/lib/game/service.ts` and `src/lib/game/service.test.ts`. No tool-made changes.

## Invariant check

- **One server-side matching function:** upheld. `service.ts` is unchanged.
- **No answer shown before the reveal:** upheld. `service.ts` is unchanged.
- **Prompts stay hidden until played:** upheld. `service.ts` is unchanged.
- **Room password gates the room:** upheld. `service.ts` is unchanged, and break A confirms the role check is exercised.

## Unverified assumptions added

None.

## Out-of-scope findings

- None in the code.
- Environment note: under this sandbox, `npm ci` cannot write `~/.npm/_cacache` (EROFS). Scratch provisioning needs `--cache` pointed inside the scratch.

## Status

`needs_review`
