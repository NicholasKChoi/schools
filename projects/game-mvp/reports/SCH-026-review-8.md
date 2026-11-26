# SCH-026 review (pass 8)

- Branch `sch-026-remove-player-server`, tip `3378c76`, base `origin/main` (63ee338). Full review (first review of this ticket).
- Scratch: `worktrees/review-sch-026-remove-player-server`.
- **Verdict: REQUEST CHANGES.** The production code matches the ticket and the design. Four test findings block: three are test titles that claim checks the tests do not make, and one is a schema table row with no break in the mutation record. All four are cheap to fix and none needs a production change.

## Blocking findings

1. `src/lib/game/service.test.ts:1653` - test (text) - The title says "writing nothing", but the test has no assertion on the store. The snapshot was removed because no break failed it: the always-losing `swapRoom` wrapper makes a write impossible. A title that claims an unmade check is blocking. Direction: rename the test, exact text:
   `it("gives stale_state after as many lost swaps as advance", async () => {`
   Facts kept: the error is `stale_state`, and the swap count equals advance's. Fact dropped (the defect): "writing nothing".

2. `src/lib/game/service.test.ts:1555` - test (text) - The title says "returns the host's view", but the test never reads the value `remove` returns. It asserts only that the snapshot is unchanged. The viewer checks were removed for lack of a break. The returned view on the repeat path is covered elsewhere: the "another call removed the player" row checks `idsOf(result)`. Direction: rename, exact text:
   `it("returns without a swap for a repeat removal", async () => {`
   Facts kept: the call returns (resolves) and makes no swap, and it is a repeat removal. Fact dropped (the defect): "the host's view".

3. `src/app/api/rooms/api.test.ts:404` - test (text) - The title says "with the host's view", but the assertions check only status 200 (through `view()`) and `players`. Nothing checks `viewer`. Direction: rename, exact text:
   `it("returns 200 with a view without the removed player", async () => {`
   Facts kept: status 200, and the view leaves out the removed player. Fact dropped (the defect): "the host's".

4. `src/lib/game/schemas.test.ts:147` - test - The row `["no player id", {}, false]` has no failing break in any implementer report. The record for `schemas.ts:54` lists `z.string()` (four rows), `z.any()` (the "a number" row plus the api validate-before-store test), and `/^[a-z]{11}$/` (the 12-character row). None of them names this row. An unmatched item is blocking. Direction: run a break at `src/lib/game/schemas.ts:54` that makes the field optional, for example `playerId: z.string().regex(PLAYER_ID_PATTERN).optional()`. The row should then fail (`success` true, expected false). Record it in the next implementer report's Mutation checks. If no break fails the row, delete it. No code change is needed when the break fails.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Removal in lobby, answering, and revealed: id recorded, gone from every `players`, version +1 | pass | `rules.ts` `removeFromRoom` and `buildRoomView` filter. Test: the service "removePlayer by phase" table (precondition `toContain(id)`, `version + 1`, `removedPlayerIds`, the host view and each other player's view). |
| 2 | Answering: dropped from round, `answeredPlayerIds`, and `playerIds`; the round closes once the rest answer, including when it becomes empty | pass | `removeFromRoom` drops the id when `phase === "answering"`. `answeringInput`, `roundIsDue`, and `storeReveal` all read `round.playerIds`. `shouldCloseRound` passes on `0 >= 0`. Tests: "drops the player ...", "leaves out an answer ..." (`round.playerIds`, `answeredPlayerIds`), and the "leaving no player" row. |
| 3 | (respec 1) A removed player's answer is not counted or shown | pass | `computeReveal` maps over `players`, which is filtered by `round.playerIds` (`match.ts:52`, `service.ts:287`). Test: "leaves out an answer ..." (Ann's "pizza" is unschooled). |
| 4 | (respec 1) A removal while the round is due finalizes first | pass | `service.ts:447` runs `finalizeRound` before the loop. Test: the two "round already due" rows (phase, `removedPlayerIds`, and Bob's entry). Both rejected orders are in the record. |
| 5 | Revealed: the stored reveal is unchanged and the view's reveal equals the one before | pass | Neither `removeFromRoom` nor `removePlayer` writes a reveal; `putReveal` is set-once. Test: "in revealed keeps the round ..." (`doc.round` and `removed.reveal` equal the earlier ones). |
| 6 | Repeat removal returns 200 with no swap; unknown id gives `player_not_found` and no write; `ended` gives `game_ended` for any id; a player token gives `not_host` | pass | Guard order at `service.ts:449-458` is ended, then not-found, then already-removed. Tests: the guards table with snapshots, and the repeat test. The repeat test's title is finding 2. |
| 7 | A removed token gets `player_removed` on state, answer, advance, and remove; a wrong token gets `unauthorized`; never the host | pass | The check at `service.ts:108` runs after `verifyToken` and only on the player branch. Tests: the "a removed player's token" tables, plus the api rows. |
| 8 | Concurrent removals both land; an always-losing store gives `stale_state` after advance's attempt count and writes nothing; a guard that becomes true between attempts is honored | pass | The loop re-reads at `service.ts:463` and re-checks every guard on each attempt. "Writes nothing" holds because `swapRoom` is the only doc write on this path and the wrapper loses it. The finalize step finds the round revealed, so nothing is due. Tests: the swap-retries describe. The stale test's title is finding 1. |
| 9 | (respec 1) Removal racing advance gives the same end state in both orders | pass | Test: the "racing with advance" table through `setupInterleaved`. |
| 10 | The next round is `listPlayers` minus removed ids, in join order | pass | `service.ts:396-406` passes `active` to `startRound`. Test: "starts the next round ..." (Mid joins late, Cy and Bob removed). |
| 11 | Lobby start counts non-removed players; no minimum after start | pass | `service.ts:398`. Tests: the lobby table, and the "leaving one/no player" rows played to `ended`. |
| 12 | Rejoin: the same name gives `name_taken`; a new name joins as a new id in `players` and the next round | pass | Test: "keeps a removed player's name taken ...". |
| 13 | Route: status mapping, `invalid_request` before the store, `room_not_found`, no-store on every response, host view body | pass | `remove/route.ts` is a line-for-line copy of `advance/route.ts`. Tests: the api tables and the "the remove endpoint" describe; `send()` asserts no-store on every response. The success test's title is finding 3. |
| 14 | Client `removePlayer`: POST, Bearer header, body, parsed view, typed errors | pass | `api.ts` `removePlayer`. Tests: the `calls` row, and the 403 and 404 rows. |
| 15 | A doc stored without `removedPlayerIds` works | pass | Every reader uses `?? []` (`service.ts:82`, `rules.ts` `removeFromRoom` and `buildRoomView`). Test: "treats a doc stored without the removed list as having none" (precondition `hasOwn === false`). |
| 16 | (respec 2) Pre-existing tests keep their assertions, apart from the error-code count and title and `designStatus` | pass | `errors.test.ts` changes only those three things. In `api.test.ts` and `client/api.test.ts` the diff adds rows and the `remove` route only; no existing row or assertion changed. |
| 17 | No INVARIANTS.md regressions | pass | See below. |

## Invariants

- **Room password gates the room**: holds. The new route goes through `authenticate` (host token verified, then the host check). The removed check only adds a rejection, after the token verifies.
- **No answer shown before the reveal**: holds. `answeringInput` is unchanged. The view still sends only `answeredPlayerIds` and the viewer's own answer, and removal only drops ids.
- **One server-side matching function**: holds. No matching code changed, and `computeReveal` is still the only grouping path.
- **Prompts stay hidden until played**: holds. The remove response is a `buildRoomView` view, with no new prompt data.

## spec-checklist

- Names match the design exactly: `RemovePlayerRequestSchema`, `removePlayer`, `player_removed` 403, `player_not_found` 404, `RoomDoc.removedPlayerIds`, `POST /api/rooms/[roomId]/remove`. CONTEXT.md Key surfaces gets them through the ticket's On merge.
- Nothing out of scope is implemented (no UI, no `use-room-state` handling, no drinks, no store change).
- No open question is answered with an invented constant.
- No dead enum values.
- The new route handler authenticates through the room's session.
- The game-rules component items do not apply: no component changed.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this step was skipped.

## Lint

`npm run lint && npm run typecheck` in the scratch: 0 issues. I also ran the unit tests under `src/lib/game`, `src/app/api`, and `src/lib/client` (vitest): 17 files, 634 passed.

## Non-blocking notes

- Design drift: `design/M2.md` says "A doc written by M2 code always writes all three" new `RoomDoc` fields. `createRoom` does not write `removedPlayerIds`. The new `types.ts` comment ("Absent until the first removal") and the legacy test's `hasOwn === false` precondition both pin that absence. The ticket's Scope does not ask for the write, so the code matches the ticket. The designer should reconcile the design sentence before a later M2 ticket writes `review` or `drinks` in `createRoom`. If one does, this legacy test's precondition will fail loudly, which is the intended signal.
- `removePlayer` finalizes only before the loop, the same pattern as `advanceRoom`. A re-read between attempts can therefore hand it an `answering` doc that just became due, and the removal is then applied to a due round. This is the ticket's out-of-scope case ("a reveal that a concurrent finalize already stored") and its neighbour. Implementer out-of-scope finding 3 covers the three-lost-finalize-swaps variant.
- In `src/lib/game/errors.test.ts:50` the `toHaveLength(codes.length)` assertion is implied by the sorted-equality assertion on the next line. The ticket's respec 2 asked for it, and the record shows it failing first on its own check. It can stay.

## Coverage

- Reviewed in full: all 13 changed files (`remove/route.ts`, `client/api.ts`, `errors.ts`, `rules.ts`, `schemas.ts`, `service.ts`, `types.ts`, and the six test files). I read `service.ts` end to end, plus `rules.ts` `shouldCloseRound`, `match.ts` `computeReveal`'s player loop, and the store serialization (`redis.ts` stores the doc as JSON, so the optional field survives; `memory.ts` uses `structuredClone`).
- Checked against the mutation record: every added test, table row, and assertion, item by item. The only gap is finding 4.
- Doc claims: all 8 in the implementer's list checked against the code; all true. The diff adds no other comment or doc sentences.
- Next.js: the new route copies its sibling `advance/route.ts` (async `ctx.params`, a POST handler, which is never cached). No `"use client"` file changed. `src/lib/client/api.ts` imports only `zod` and `@/lib/game/{auth-header,errors}` plus types.
- REPO.md review checklist: the "Every diff" steps were applied. The App UI section applies through `src/app/api/**`: removed players are owned server-side in `RoomDoc` and filtered in `buildRoomView`, and no answer normalization changed. The Shared code section has no `next.config.ts` change.
- No REVIEW.md in the repo. LESSONS.md has no entries. `exemplars` is empty.
- UI inspection was not run: the diff changes no UI.
- No LSP tool was available. I found callers by grep: `RoomDoc` consumers are only the store and the game modules.
