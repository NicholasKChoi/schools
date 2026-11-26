# SCH-029 review (6)

- Branch: `sch-029-skip-prompt-end-game`, tip `a79a615b095562a9592ae17dc8e0df2a259a6563`, base `origin/main`
- Mode: full review (first review of this ticket)
- Verdict: **REQUEST CHANGES**

The production code matches the contract. I found no correctness, invariant, lint, or convention defect in it. All four blocking findings are in `src/lib/game/service.test.ts`: three test names or comments claim something the assertions do not check, and one test is missing an assertion the criterion asks for.

## Blocking findings

1. `src/lib/game/service.test.ts:2531` - test - The re-check rows are named "... gives stale_state and writes nothing more", but they assert only the error code and `hook.before` null. Nothing checks that the stored doc is unchanged after the retry. The implementer's report says the doc assertion was deleted because "no single break could fail" it. That is not so. Take break v12 from the report (the guard moved after the swap) on the row "skip, the room already on the next round". On the retry the doc is answering round 1 of 2. `skipRound` turns it into `ended` with `discarded`, and the swap succeeds because it carries the fresh version. Only then does the guard throw `stale_state`. The test passes, but the room has been ended. The row "end, the room already on the next round" fails the same way: `endEarly` swaps to `ended` and then throws. Criterion 11 explicitly asks for "writes nothing more". Direction: record the doc as `between` left it, and assert that it is unchanged after the op: `let mid; hook.before = async () => { await between(r); mid = await snapshot(r); };` and then, after `expectGameError`, `expect(await snapshot(r)).toEqual(mid);`. The production change this must fail on is moving the guard in `service.ts` `skipPrompt` (the `if (doc.phase !== "answering" || doc.round?.index !== req.roundIndex)` check) after the `swapRoom` call, and the same in `endGameEarly` for `matchesFrom`. Precondition: on the retry the room is still `answering`, at round 1, so a swap can succeed. Values: correct code leaves `{ phase: "answering", round.index: 1, version: v }`; the break leaves `{ phase: "ended", round.discarded: true, version: v + 1 }`. Add this break to the mutation record for those two rows.

2. `src/lib/game/service.test.ts:2263` - test (text) - The test name claims "no review", but nothing asserts on `after.review`. It cannot fail either way: the doc is in `answering`, where `review` is already null before the skip, and the record has no break for this case at the service level. The rules test "starts the next round from answering ..." covers `review: null` (break r1). Replace the name with exactly: `"starts the next round in one swap with the non-removed players, the drinks kept, and no reveal"`. Facts kept: one swap, the non-removed players, the drinks kept, no reveal.

3. `src/lib/game/service.test.ts:2394` - test (text) - The test name claims "keeping review". `before.review` is null, as it always is in `answering`, so the realistic break (`endEarly` writing `review: null`) cannot fail the `toEqual`. The record has no break for the review case. Replace the name with exactly: `"closes the round, then ends with it discarded, keeping the drinks and storing no reveal"`. Facts kept: closes the round, then ends, discarded, drinks kept, no reveal stored.

4. `src/lib/game/service.test.ts:2236` - test (text) - The doc comment on `expectDiscardedViews` says "(host, and each player, Ann having answered)". Two of its four callers contradict it. The race rows "an end from answering" (round 0) and "a skip on the last prompt" (round 1) call it, and nobody has answered the discarded round in either: `reviewRoom` submits no answers, and `lastRound` answers only round 0. Replace the first sentence with exactly: `"Every view of the ended room (host, and each player) keeps the discarded round with no answers and no reveal, and reads neither the answers nor the stored reveal, so no answer text can reach it."` Facts kept: the host and each player; the discarded round kept with no answers and no reveal; neither the answers nor the stored reveal is read. The fact removed, because it is the defect: that Ann answered.

## Spec gaps

None.

## Acceptance criteria

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Skip to the next round | pass | `service.ts` `skipPrompt` uses `listPlayers` minus `removedIds` and swaps with `version + 1`. Service test at :2263 asserts version +1, drinks kept, `playerIds` without the removed Cy and with the late Dee, no reveal, and the view. The rules `skipRound` test asserts `review: null`. Breaks v1-v7. The name needs a fix (finding 2). |
| 2 | Skip closes the round before the swap | pass | Recorded store; `log` equals `["closeRound 0", "swapRoom"]`; `round_closed` (v8, v9). |
| 3 | Skip on the last prompt ends the game | pass | `skipRound` calls `endEarly` when `index >= promptCount`; the service reads a prompt only when `index < doc.promptCount`. Test asserts `getPrompt(2)` null as a precondition, the doc equality, no reveal, and the discarded views (r4, v10). The non-last case has no `discarded` (`hasDiscarded`, r5b). |
| 4 | Stale or non-host skip; finalize wins | pass | Guard table rows lobby, stale index, revealed, ended and player each assert the snapshot and the `closeRound` count (v11-v13). The due rows cover finalize winning (v14). |
| 5 | End from answering | pass | Close, then swap; the doc equality covers `drinks`; no reveal (w1, w2, w3b, w27). `review` is necessarily null in `answering`, so "untouched" holds by construction. The name needs a fix (finding 3). |
| 6 | End from revealed with the reviewed drinks | pass | `lockDrinks(doc, applyReview(raw, doc.review ?? null, roomId))`, then `endEarly`, in one swap. Rows for round 0 and for the last round; the raw reveal schools nobody (precondition); one merge and one reject; expected drinks computed from the inputs; host and player views (w5-w10). |
| 7 | End with a mismatched `from` | pass | `matchesFrom` is checked before `closeRound`. Guard table with six host rows plus player rows (w14-w18c). Route rows "end, from the lobby" and "end, from ended" give 400 before the store is touched. |
| 8 | A removed player's drinks are never locked | pass | `lockDrinks` skips removed players. Test at "never locks a removed player's drinks" (w11). `pizzaRound` asserts that Bob is in Ann's schooled group, so Bob would otherwise get a drink. |
| 9 | The discarded ended view | pass | `revealInput` checks `isDiscarded` before `rawReveal`, and `roundAnswers` returns `[]` and null. `expectDiscardedViews` makes an exact `toEqual` on `{reveal, round}` for every viewer and checks that the `listAnswers` and `getReveal` call counts do not change (x1, x3, r12, r14). The serialized-text assertion was removed. The exact `round`/`reveal` equality plus the no-read check cover the same leak path (non-blocking note). |
| 10 | `buildRoomView` unit rows | pass | The discarded rows for host and player, the throw row, and the existing "needs its reveal" rows are unchanged (r12-r14). |
| 11 | Concurrency | fail | Guard re-check rows, the SWAP_ATTEMPTS rows, lock-once, and review-before/after are all present. But "writes nothing more" is not asserted, and v12 passes the re-check rows (finding 1). |
| 12 | (respec 1) Recoverable after lost swaps | pass | The doc equals the concurrent write's (version +3); `round_closed`; the retry resolves. See the non-blocking note on the retry's mutation record. |
| 13 | Race with a finalize that stored its reveal | pass | Three rows; the discarded views show no reveal; drinks unchanged (v20, w26, x1). |
| 14 | Pre-change docs | pass | Three rows over a stripped doc, with a precondition that the keys are absent (v21). |
| 15 | Routes | pass | `skip/route.ts` and `end/route.ts` differ from the advance route only in the schema and the service call. `send` asserts `no-store` on every response. The 200, not_host, unauthorized (both kinds), player_removed, stale_state, validation, room_not_found and failure-path rows are present. |
| 16 | Client | pass | Rows in the `calls` table plus the error-mapping table (c1-c4). |
| 17 | No answer shown; prompts hidden | pass | The existing invariant tests pass (vitest run: 18 files, 861 tests passed). The rules test checks that the skipped prompt is gone from the next doc. |
| 18 | Pre-existing tests keep their assertions | pass | Only rows were added to the route tables the Scope rule names, plus the client `calls` table (the criterion's named file). No existing assertion changed. `startRound`'s `follows` check is unchanged. |
| 19 | No INVARIANTS.md regressions | pass | See below. |

## Invariants touched

- Room password gates the room: holds. Both operations call `authenticate` before anything else, and both routes go through `parseAuthHeader`. The route rows cover unauthorized, room_not_found and player_removed.
- No answer shown before the reveal: holds. A discarded round's view reads neither the answers nor the reveal, `answeringInput` returns null outside `answering`, and `buildRoomView` throws on a reveal given for a discarded round.
- Prompts stay hidden until played: holds. `answeringRound` writes only `prompt.text` for the next index. The prompt list and the accepted answers are never put in the doc.
- One server-side matching function: holds. No matching code changed. The end path uses `applyReview` and `roundDrinks` through `lockDrinks`, as `advancedDoc` does.

spec-checklist: the names match the design's Modules, Requests, HTTP API and Caller tables. Nothing out of scope is implemented (no UI, no `RoomStore` change, no skip from `revealed`). No invented constants. Every new route checks the session. Payloads carry no unplayed prompts.

## Bot reconciliation

REPO.md has no `reviewBot` block. Skipped.

## Lint

`npm run lint && npm run typecheck`: clean.

## Non-blocking notes

- `service.test.ts:2563`: the record has no break for the retry line `await op(r)` ("the room recoverable"). Every recorded break fails an earlier assertion first. The only breaks that would fail the retry alone are contrived (refusing to skip a round that is already closed), because the retry runs the same path as the first call's later attempts. I left this as a note.
- `service.test.ts:2637`: in the row "a skip to the next round", "never shows the reveal" is covered only indirectly, by asserting `answering` at round 1: `buildRoomView` throws on a reveal given in `answering`.
- `src/lib/game/types.ts:41` `RoomDoc.review`: "Reset to null by startRound" is now incomplete, because `skipRound` also resets it through `answeringRound`. The sentence is still true. The implementer flagged this as out of scope.
- `src/lib/game/rules.ts` `skipRound` doc: "`nextPrompt` is read only when there is a next round" describes the caller, not this pure function. It is accurate for the only caller.

## Checklists (REPO.md Review checklist)

- Every diff: the Next.js route handlers are byte-for-byte copies of `advance/route.ts`, apart from the schema and service imports. The diff adds no `"use cache"` and no request-data reads in components. `src/lib/client/api.ts` gains only type imports from `@/lib/game/schemas`, so nothing server-only is pulled in.
- App UI (`src/app/**` routes): the new state `round.discarded` is created by `rules.endEarly`. It is owned by the server (`RoomDoc`) and read by `revealInput` and `buildRoomView`. No component renders it yet (UI is out of scope). Matching normalization is not touched.
- Shared code: no `next.config.ts` change.

## UI inspection

Not run: the diff changes no UI that renders in a browser.

## Coverage

- Reviewed: all 12 changed files. I compared the code with its nearest siblings (`advanceRoom` at `service.ts:439`, `reviewRound` at `service.ts:468`, `advance/route.ts`, the `AdvanceRequestSchema` and `ReviewRequestSchema` inline style, `removedIds` as an exported const arrow) and found no departures.
- Ran: `npm ci`, lint and typecheck (clean), and `vitest run` over `src/lib/game`, `src/app/api/rooms` and `src/lib/client` (861 tests passed). I ran no mutations.
- No `LSP` tool was available.
- No REVIEW.md in the repo. LESSONS.md has no entries. The exemplars list is empty.
