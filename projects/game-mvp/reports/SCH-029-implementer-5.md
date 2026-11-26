# SCH-029 implementer report (5)

- Ticket: SCH-029 Skip the prompt and end the game early (server)
- Branch: `sch-029-skip-prompt-end-game`, base `origin/main` (4267149, SCH-025/026/027/028 integrated)
- Tip: `a79a615b095562a9592ae17dc8e0df2a259a6563` (one commit)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-029-skip-prompt-end-game`
- Pre-call record and own-commit check: skipped (the checkout did not exist before `checkout.sh task`)
- Status: **needs_review**

## Files touched

- `src/lib/game/types.ts`: `RoundState.discarded?: true` with its doc comment; doc comments updated on `RoundView.answeredPlayerIds`, `RoundView.myAnswer`, the `RoomView` body comment, `RoomView.round`, `RoomView.reveal`.
- `src/lib/game/schemas.ts`: `SkipRequestSchema`/`SkipRequest`, `EndRequestSchema`/`EndRequest` (only `answering` and `revealed` branches).
- `src/lib/game/rules.ts`: `skipRound`, `endEarly`, `isDiscarded`; `startRound`'s body moved into a private `answeringRound` helper that both use (accepted transitions unchanged); `buildRoomView` handles a discarded ended round (no reveal or answering input needed, `[]`/null answers, a given reveal throws); `ViewInput.reveal` comment.
- `src/lib/game/service.ts`: `skipPrompt`, `endGameEarly`; `revealInput` returns null for a discarded ended doc without a store read; `matchesFrom` widened to accept `EndRequest["from"]`; `SWAP_ATTEMPTS` comment.
- `src/app/api/rooms/[roomId]/skip/route.ts`, `src/app/api/rooms/[roomId]/end/route.ts` (new): copies of the advance route.
- `src/lib/client/api.ts`: `skipPrompt`, `endGame`.
- Tests: `rules.test.ts`, `schemas.test.ts`, `service.test.ts`, `src/app/api/rooms/api.test.ts`, `src/lib/client/api.test.ts`.

## Tests run

- `npm test` (full suite, task checkout): 34 files, 1125 passed, 58 skipped (the skips were already there before this change), 0 failed.
- Added tests and the invariants they encode:
  - rules: `skipRound` (next round from answering, with players in join order, review null, drinks kept, input not mutated, old prompt gone; last prompt goes to `ended` with `discarded`; throws outside answering; throws when there is a next round but no prompt); `endEarly` (answering goes to discarded; revealed keeps round and review, and `discarded` is absent, not undefined-valued; throws from lobby and ended); `buildRoomView` (a discarded round's view for host and player; a reveal given for a discarded round throws).
  - schemas: `SkipRequestSchema` and `EndRequestSchema` tables (lobby and ended rejected).
  - service: skip next round (one swap, non-removed players including one who joined late, drinks kept, no reveal stored, `discarded` absent); close happens before swap (call log) and the round ends up `round_closed`; skip on the last prompt ends with `discarded` and never reads prompt index 2; guard tables for skip and end (lobby, stale index, revealed/ended, wrong phase, already ended, player token): each gives its error, writes nothing and closes no round; a round that is already due is finalized first, giving `stale_state` with the room left `revealed` with its reveal; end from answering (close then swap, discarded, review and drinks unchanged, no reveal); end from revealed on round 0 and on the last round (reviewed drinks locked once with a merge and a reject that differ from the raw sums, review kept, `discarded` absent, ended view shows the reviewed reveal to host and player, drinks not added twice); a removed player's drinks are never locked; a missing reveal gives `internal` and writes nothing; a guard re-check after a lost swap (4 rows); `stale_state` after `SWAP_ATTEMPTS`; recoverable room after every swap is lost to a concurrent write (round closed, doc is the concurrent write's, a retry succeeds); end from revealed with one lost swap locks once; a review edit before the end's swap is counted and one after it is `stale_state`; a race with a finalize that stored a reveal but lost its swap (3 rows); docs stored before this change (3 rows). The discarded-view helper checks host plus every player (Ann had answered): `reveal` null, `round` kept with `[]`/null, and `listAnswers`/`getReveal` not called.
  - routes (`api.test.ts`): 200 with the host view for skip and end; not_host, unauthorized (wrong host token, no header), player_removed, and stale_state for both; validation, room_not_found and failure-path rows.
  - client (`api.test.ts`): request shape, 2xx body, and error mapping for `skipPrompt` and `endGame`.
- No acceptance spec was added or edited (`acceptanceHarness` is empty and no criterion names one).

## Pre-existing tests edited

- `src/app/api/rooms/api.test.ts`: the `Route` type and `roomHandlers` gained `skip` and `end`. Rows were added to "body validation precedes auth and room lookup" (skip: not JSON, empty, negative index; end: not JSON, empty, from lobby, from ended), to "room id handling stays in the service" (skip and end), and to the `failure paths` `validBodies` table (skip and end, each with a valid and an invalid body). Allowed by the Scope rule ("where a table iterates every host or authenticated route ... gets a `skip` row and an `end` row"). No existing assertion changed.
- `src/lib/client/api.test.ts`: two rows (`skipPrompt (host)`, `endGame (host)`) added to the shared `calls` table. This is the client criterion's named test file. No existing assertion changed.
- `schemas.test.ts`, `rules.test.ts`, `service.test.ts`: new describes and imports only; no existing test changed ("no reveal in ended", "ended with no stored reveal gives internal" and the `startRound` "next index from answering" row are untouched).

## Doc claims

- `types.ts` `RoundState.discarded`: "True only when the game ended during this round's answering phase, so it was never revealed. Absent otherwise." Source: `rules.ts:endEarly` sets it only in the answering branch, and `skipRound` reaches it only through `endEarly` on the last prompt. Test "leaves discarded absent from revealed".
- `types.ts` `RoundView.answeredPlayerIds`: "Ids only, never answer text; empty for a discarded round." and `myAnswer`: "always null for the host and for a discarded round." Source: `rules.ts:roundAnswers` `isDiscarded` branch, and `buildRoundView`'s host override.
- `types.ts` `RoomView`: "Body of every state, answer, advance, review, remove, skip, and end success." Source: `skip/route.ts`, `end/route.ts` `jsonResponse(view, 200)`.
- `types.ts` `RoomView.round`: "in "ended" the last round played, which may be a discarded one." Source: `endEarly` keeps the round.
- `types.ts` `RoomView.reveal`: "Non-null iff phase is revealed, or phase is ended and the round was not discarded; for round.index, with the host's review applied." Source: `service.ts:revealInput` (null for a discarded doc, otherwise `rawReveal` or `internal`) and `buildRoomView`'s throw.
- `rules.ts` `ViewInput.reveal`: "Non-null iff doc.phase is "revealed", or "ended" with a round that was not discarded; already reviewed. A reveal given for a discarded round is an input error." Source: `buildRoomView` "reveal given for a discarded round" throw.
- `rules.ts` `skipRound`: "From `answering`, the next round; on the last prompt, the `ended` doc with the round discarded. `nextPrompt` is read only when there is a next round, so it is null on the last prompt." Source: `skipRound` body, and `service.ts:skipPrompt` (`index < doc.promptCount ? loadPrompt : null`).
- `rules.ts` `endEarly`: "From `answering`, ends with the round discarded; from `revealed`, ends with the round and review kept (the caller locks the round's drinks first)." Source: `endEarly` body, and `endGameEarly` calls `lockDrinks` before it.
- `service.ts` `SWAP_ATTEMPTS`: "Swap attempts per finalize step, advance, review edit, removal, skip, or end before giving up." Source: each of those loops uses `SWAP_ATTEMPTS`.
- `service.ts` `revealInput` comment: "A finalize that lost to the end may have stored a reveal for a discarded round; it is never shown." Source: `if (isDiscarded(doc)) return null;` comes before `rawReveal`. Race test rows.
- `service.ts` `skipPrompt`: "Leaves the answering round with no reveal and no drinks: to the next round, or on the last prompt to `ended` with the round discarded. The round is closed before the swap, so no answer lands once the room has moved on; after lost swaps it stays closed and `answering`, and a retry can still skip it." Source: `skipPrompt` order (guard, `closeRound`, swap) and the recoverability test.
- `service.ts` `endGameEarly`: "Ends the game from `answering` (the round is closed, then discarded with no drinks) or from `revealed` (the round's reviewed drinks are locked in the same swap, and the review is kept)." Source: the `endGameEarly` branches.

## Pinned outputs

None. The ticket asks for no engine-returned values to be pinned. The expected drinks are computed from the inputs: prior drinks plus 1 each for a merged Ann and Bob and a rejected Cy, with a precondition that the raw reveal schools no one.

## Mutation checks

The checks ran in the `mutate-SCH-029` scratch (`checkout.sh scratch ... mutate-SCH-029 sch-029-skip-prompt-end-game sch-029-skip-prompt-end-game`, created at tip a79a615). Provisioning was `npm ci` through run.sh in the scratch. No codegen or acceptanceSetup is set. The task checkout was clean (everything committed), so no files were copied in. `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before the scratch was created and after it was removed; the two match. A runner script applied each break, ran the named test file(s), listed the failing tests with their first assertion message, then ran `git checkout -- <file>` and `git diff --exit-code`. Every break printed a clean reset ("ALL RESET", with no diff). A first scratch round was discarded after two test names were renamed and a dead schema row was deleted. Then the tree was recorded again (same output), the scratch was recreated and every break below was rerun.

Each entry gives the break (file:symbol), what it fails, and the failing assertion.

Rules (`rules.ts`):
- r1 `skipRound` keeps `doc.review`: "starts the next round ..." `toEqual(next)` fails.
- r2 `skipRound` keeps the old prompt text: same test, the `not.toContain("skipped-prompt-secret")` assertion fails.
- r3 `skipRound` mutates its input: same test, the `expect(input).toEqual(before)` assertion fails.
- r4 `skipRound` last prompt returns `ended` without `discarded`: rules "ends the game with the round discarded" `toEqual` fails; service "on the last prompt ..." and the race row "a skip on the last prompt" fail.
- r5 `skipRound` phase guard removed: rows "throws from lobby" (regex mismatch), "revealed" and "ended" (no throw) fail.
- r6 `skipRound` next-prompt null check removed: "throws when a next round has no prompt" fails on the regex.
- r5b `skipRound` next round carries `discarded: true`: service "starts the next round ..." `hasDiscarded(after)` fails.
- r7 `endEarly` answering branch without `discarded`: rules "from answering discards the round" fails; service end-from-answering, race "an end from answering", and pre-change "an end from answering" rows fail.
- r8 `endEarly` revealed branch sets `discarded: true`: rules "from revealed keeps the round and the review" fails.
- r9 `endEarly` revealed branch sets `discarded: undefined`: rules "leaves discarded absent ..." fails, and service end-from-revealed (both rows) fails on `hasDiscarded(after)`.
- r10 `endEarly` mutates its input: rules "from answering" fails on the input assertion.
- r11 `endEarly` guard removed: rows "throws from lobby" and "throws from ended" fail.
- r24 `endEarly` revealed keeps phase `revealed`: service "counts a review edit before its swap, and one after it is stale_state" fails on the final `stale_state` assertion.
- r12 `roundAnswers` discarded branch returns the round's ids and an answer: rules discarded-view rows (host, round player) fail on `round` `toEqual`; service `expectDiscardedViews` per-viewer `toEqual` fails.
- r13 `buildRoomView` discarded-reveal throw removed: the row "a reveal for a discarded round" fails.
- r14 `isDiscarded` always false (the rejected alternative: ignore `discarded`): the rules discarded rows and the throw row fail, and the service discarded-view tests fail.
- x3 `buildRoomView` shows an empty reveal for any ended room: `expectDiscardedViews` `toEqual` (reveal) fails.
- w10 live drinks also added in `ended`: service end-from-revealed fails on the views' `drinksOf` (added twice).
- w11 `lockDrinks` stops skipping removed players: service "never locks a removed player's drinks" fails.

Service `skipPrompt` (`service.ts`):
- v1 a second swap after success: "starts the next round" fails on the `version` assertion.
- v2 drinks reset to `{}`: the same test's `toMatchObject` (drinks) fails.
- v3 removed players kept: same test, `after.round` `toMatchObject` fails.
- v4 `round.playerIds` used instead of `listPlayers` (rejected alternative): the same assertion fails.
- v6 `storeReveal` before the close (rejected alternative: reveal the answers so far): "starts the next round" fails on `getReveal(0)` null; "on the last prompt" fails on `getReveal(1)` null.
- v7 returns the view of the old doc: "starts the next round" fails on `[v.phase, v.round.index]`; the route "skip starts the next round" fails.
- v8 close moved after the swap (rejected order): "closes the skipped round before the swap" fails on the `log` assertion.
- v9 close dropped: the same test fails on `round_closed`, and so does recoverable "skip" `round_closed`.
- v10 next prompt always read (rejected alternative): "on the last prompt ..." fails with `internal`; the race last-prompt row fails.
- v11 close before the guard: skip guard rows lobby, stale index, revealed and ended fail on the `closeRound` count.
- v12 guard moved after the swap: the stale-index row fails on the `snapshot` assertion; the lobby, revealed and ended rows fail on the code; the finalize-first rows fail.
- v13 host check removed: the skip guard row "a player's token" and the route "skip with a player's token" fail.
- v14 `finalizeRound` skipped: both "on a round due because ..." rows fail on the combined `[code, phase, roundIndex]`.
- v15 host check made from the header before `authenticate`: route rows skip room_not_found (2), "no header" and "removed player's token" fail.
- v15b a host-role header trusted without its token: route "skip with a wrong host token" fails.
- v16 `attempt <= SWAP_ATTEMPTS`: "skip gives stale_state after SWAP_ATTEMPTS" fails on the swap count; recoverable "skip" fails on doc equality.
- v17 guard checked only on the first attempt: re-check rows "skip, the room already ended" and "skip, the room already on the next round" fail.
- v18 gives up after the first lost swap: recoverable "skip" fails on doc equality (version +1, not +3); the SWAP_ATTEMPTS row fails.
- v20 a stored reveal treated as a finalize that won (swap to revealed): race rows "a skip to the next round" (`toMatchObject`) and "a skip on the last prompt" fail.
- v21 `doc.removedPlayerIds` read without `?? []`: pre-change "a skip" fails, along with other skip tests.
- v22 guard checks the phase only: skip guard "a stale round index" fails, and so do the re-check row "skip ... next round" and the route "skip with a room that has moved on".

Service `endGameEarly` (`service.ts`):
- w1 close dropped: "end from answering" fails on `round_closed`, and so does recoverable "end from answering".
- w2 close moved after the swap (rejected order): "end from answering" fails on the `log` assertion.
- w3b a reveal is put before the close: "end from answering" fails on `getReveal(0)` null.
- w27 drinks reset in the answering branch: "end from answering" fails on the `after` `toEqual`; the race row fails on drinks.
- w5 drinks locked from the raw reveal (rejected alternative): end-from-revealed rows fail on the `after` `toEqual` (drinks); "counts a review edit ..." fails.
- w6 no lock: the end-from-revealed rows, the removed-player test, "locks once ...", and pre-change "an end from revealed" fail.
- w7 locked twice: the end-from-revealed rows and "locks once ..." fail.
- w8 returned view built with the review cleared: end-from-revealed rows fail on `ended.reveal`.
- w9 `getRoomView` drops the review in ended: end-from-revealed rows fail on `annView.reveal`.
- w12 a missing reveal read as empty: "with no stored reveal gives internal" fails on the code.
- w13 swap to ended before reading the reveal: the same test fails on the doc equality.
- w14 `matchesFrom` guard removed: end guard rows (lobby, from answering when revealed, from revealed when answering, stale index answering, stale index revealed, already ended) fail.
- w15 guard after the swap: guard rows fail on `snapshot` ("from answering when revealed", both stale-index rows).
- w16 close before the guard: guard rows fail on the `closeRound` count (all six host rows).
- w17 host check removed: guard rows for a player's token (answering, revealed) and the route "end with a player's token" fail.
- w18 host check from the header: route end room_not_found (2), "no header" and "removed player's token" fail.
- w18b a host-role header trusted without its token: route "end with a wrong host token" fails.
- w18c guard checks the phase only: both stale-index rows, the re-check row "end ... next round", and the route "end with a room that has moved on" fail.
- w19 guard checked only on the first attempt: the re-check rows "end, the room already ended" and "end, ... next round" fail.
- w20 `attempt <= SWAP_ATTEMPTS`: the SWAP_ATTEMPTS rows "end from answering" and "end from revealed" fail on the count; recoverable "end from answering" fails on doc equality.
- w21 gives up after the first lost swap: recoverable "end from answering" fails on doc equality.
- w22 the retry carries the locked drinks forward: "locks the drinks once ..." fails on drinks.
- w23 an extra swap after success: "locks the drinks once ..." fails on the swap count (2).
- w25 retry keeps the stale doc (re-reads the version only): "counts a review edit that lands before its swap" fails on drinks.
- w26 a stored raced reveal locked when ending from answering: race row "an end from answering" fails on drinks.
- a9 end returns the old view: the route "end from answering ends the game" fails.

Views (`service.ts:revealInput`):
- x1 reads the stored reveal and ignores it (rejected alternative): `expectDiscardedViews` fails on its reads assertion in the skip-last, end-from-answering and both race rows.
- x2 `isDiscarded` check removed: the discarded-view tests fail (`internal`, or the rules throw).

Schemas (`schemas.ts`):
- s1 `roundIndex: z.any()`: rows negative, fractional and null fail; the route "skip, a negative round index" and "skip validates the body before touching the store" fail.
- s2 `.min(1)`: row "round 0" fails.
- s3 `.optional()`: row "no round index" fails.
- e1 lobby/ended allowed in the answering branch: schema rows lobby, lobby with a number, ended and answering with null fail; the routes "end, from the lobby", "end, from ended" and "end validates the body before touching the store" fail.
- e2 revealed `z.number()`: row "revealed with a negative" fails.
- e3 answering without `.int()`: row "answering with a fraction" fails.
- e4 revealed branch removed: row "revealed with 3" fails.
- e5 answering branch removed: row "answering with 0" fails.
- e6 `from` optional: row "no from" fails.

Client (`api.ts`):
- c1/c2 wrong path: the request-shape rows for `skipPrompt` / `endGame` fail.
- c3/c4 response ignored: the 2xx-body rows and the error-mapping rows fail.

Routes (`skip/route.ts`, `end/route.ts`):
- a1/a2 lenient body parse: rows "skip/end, not JSON" and "skip/end, empty" fail.
- a3/a4 body parsed after `getGameDeps()`: "skip/end validates the body before touching the store" fails.
- a5/a6 errors masked as internal: "skip/end returns 503 when the store is unavailable" fails, along with the other skip/end rows.
- a7/a8 an internal error's message leaked: "skip/end returns 500 internal without the error's message" fails on `not.toContain("secret-host")`.

Breaks that test a rejected alternative: v4 (round players instead of `listPlayers` minus removed), v6/w3b (reveal the answers so far), v8/w2 (close after the swap), v10 (read the next prompt on the last prompt), v11/w16 (close before the guard), w5 (drinks from the raw reveal), w7/w10 (drinks added twice), r14 (`discarded` ignored), x1 (read and ignore the stored reveal), v20/w26 (a raced stored reveal treated as a win).

Assertions deleted because no single break could fail them:
- `say(...)` `round_closed` after a skip: the service already rejects a stale index.
- `v.reveal` null on the skip return.
- `drinksOf(v)` on end from answering (the doc `toEqual` covers it).
- The serialized-text check in the discarded views. The reads assertion (`listAnswers`/`getReveal` not called, break x1), together with the exact `{reveal, round}` `toEqual`, now pins that no answer source reaches the view.
- The "writes nothing more" doc equality in the re-check rows.
- The `version + 4` after the recoverable retry (the retry call itself must resolve).
- Separate review-after-end drinks.
- The duplicate valid "round 4" schema row.

Kept as data preconditions (asserted before the act, per common.md Tests), not as mutation items:
- `before.round.playerIds`
- `getPrompt(2)` null
- the raw reveal schools no one
- the reviewed entries are merged/rejected
- `hook.before` is null after the act
- the `expectDiscardedViews` doc shape
- `lastRound`'s round index

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passes (routes `/api/rooms/[roomId]/skip` and `/end` listed).
- `npm run lint && npm run typecheck`: zero issues.
- No stage was skipped. No acceptance spec, so no acceptance blocker.
- `git diff --stat origin/main` lists only the 12 files above; no lockfile or tool changes.

## Invariant check

- Room password gates the room: both operations go through `authenticate` first (route rows for unauthorized, room_not_found and player_removed). Upheld.
- No answer shown before the reveal: a discarded round's view reads neither the answers nor the stored reveal and shows `[]`/null. The answering view of the next round is unchanged. Upheld.
- Prompts stay hidden until played: `skipRound` puts only the next prompt's text in the doc (rules test checks that the old prompt and accepted answers are absent). Upheld.
- One server-side matching function: matching is not touched; end-from-revealed uses `applyReview` and `roundDrinks` as advance does. Upheld.
- `advanceRoom`'s accepted transitions, `startRound`'s rejected transitions (including "the next index from answering"), and the stored raw reveal are unchanged.

## Unverified assumptions

None added. The code relies only on the three the ticket already lists (`swapRoom` CAS, `closeRound` idempotence and its effect on `submitAnswer`, and the JSON round-trip of `round.discarded`). The tests fake them with the memory store.

## Out-of-scope findings

- `RoomDoc.review`'s doc comment says "Reset to null by startRound". `skipRound` also resets it. The comment is still true but no longer complete (`src/lib/game/types.ts` `RoomDoc.review`). I left it alone because the ticket does not name it.
- Process note: one edit to `api.test.ts` was made with a Bash-run Python replace instead of the Edit tool. The result was checked by lint, typecheck and the test run.

## Status

`needs_review`
