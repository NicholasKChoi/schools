# SCH-026 implementer report (pass 7)

- Ticket: SCH-026, Remove a player: removed list, auth gate, route (Feature, risk high)
- Branch: `sch-026-remove-player-server`, base `origin/main` (63ee338)
- Tip: `3378c76` (one commit: "feat: Let the host remove a player from a room")
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-026-remove-player-server` (created fresh by `checkout.sh task`, so the own-commit check was skipped)
- Status: **needs_review**

## Files touched

- `src/lib/game/types.ts`: optional `RoomDoc.removedPlayerIds`. Updated the `RoundState.playerIds`, `RoomView.players`, and `RoomView` body comments.
- `src/lib/game/errors.ts`: `player_removed` (403) and `player_not_found` (404) in `ErrorCode` and `ERROR_STATUS`.
- `src/lib/game/schemas.ts`: `RemovePlayerRequestSchema` (`{ playerId }` matching `PLAYER_ID_PATTERN`) and `RemovePlayerRequest`.
- `src/lib/game/rules.ts`: new pure `removeFromRoom`. `buildRoomView` leaves removed ids out of `players`.
- `src/lib/game/service.ts`: `removedIds` helper. `authenticate` throws `player_removed` after the token verifies. `advancedDoc` uses non-removed players for the start check and `startRound`. New `removePlayer`.
- `src/app/api/rooms/[roomId]/remove/route.ts` (new): `POST`, a copy of the advance route.
- `src/lib/client/api.ts`: `removePlayer(roomId, session, req)`.
- Tests: `src/lib/game/{service,rules,schemas,errors}.test.ts`, `src/app/api/rooms/api.test.ts`, `src/lib/client/api.test.ts`.

Business logic is about 90 lines. Tests add about 520 lines.

## Tests run

- `npm test` (full suite): 33 files, **869 passed, 58 skipped, 0 failed**. The 58 skipped are `src/lib/store/redis.test.ts` `describe.skipIf(!testUrl || !testToken)`. No Redis test instance was provisioned, and those tests were skipped on the base too.
- Service tests (`service.test.ts`, memory store). Each item below is a test or test table:
  - By phase (lobby, answering, revealed): the id goes into `removedPlayerIds`, the version goes up by one, and the host's and every other player's `players` leave the id out.
  - Revealed: the round is unchanged and the returned `reveal` equals the one seen before.
  - Answering:
    - The removed player is dropped from the round, and the next request reveals once the rest have answered.
    - A removed player's answer is not counted: it is not in `answeredPlayerIds` or the reveal, and a player who typed the same answer is not schooled.
    - Leaving one player, or none, still plays through both reveals to `ended`. An empty round closes on the next request.
  - A round already due (every round player answered, or deadline plus grace) is finalized first: phase `revealed`, the id in `removedPlayerIds`, and the player's reveal entry kept.
  - Repeat removal: no write (snapshot unchanged).
  - Guards (each writes nothing):
    - unknown id gives `player_not_found`;
    - a player token gives `not_host`;
    - in `ended`, a known id, an unknown id, and an already-removed id each give `game_ended`.
  - Removed token:
    - state, answer, advance, and remove each give `player_removed`;
    - the removed id with a wrong token gives `unauthorized`;
    - the host is never rejected on state or remove, even with `"host"` in the list.
  - Concurrency and retries:
    - two removals with an interleaved swap both land;
    - a store that always loses gives `stale_state` after the same swap count as advance;
    - a guard that becomes true between attempts is honored (game ended, or another call already removed the id);
    - the advance race lands the same end state in both orders.
  - Rounds after a removal:
    - the next round is the listed players minus the removed ones, in join order;
    - lobby of 3 with 2 removed gives `not_enough_players`, and with 1 removed it starts;
    - rejoin under the same name gives `name_taken`, and another name joins as a new id in `players` and the next round;
    - a doc without the field works for auth, views, advance, and a first removal.
- Rules tests:
  - `removeFromRoom` table (answering, answering with an earlier removal, revealed, lobby): exact output, and the input is not mutated.
  - `buildRoomView` leaves removed ids out of `players` but keeps `round.playerIds`.
- Schema tests: `RemovePlayerRequestSchema` table (12 characters accepted; 11, 13, upper-case, outside the alphabet, number, and missing rejected).
- Route tests (`api.test.ts`):
  - success is 200 with the host view without the player;
  - `player_removed` on remove and on state;
  - `player_not_found`, `game_ended`, `stale_state`, and `not_host`;
  - bad bodies give `invalid_request` before the room is looked up or the store is touched;
  - `room_not_found` for a malformed or unknown id, plus 503 and 500;
  - `Cache-Control: no-store` is asserted by `send()` on every response.
- Client tests: the `removePlayer` request shape (path, POST, Bearer header, body), the parsed 2xx body, and `player_removed`/403 and `player_not_found`/404 as typed errors.
- No acceptance spec was added or edited (`acceptanceHarness` is empty).
- Flake found and fixed: in the rejoin test, Late and Bobby joined at the same clock tick, so `playerId` broke the tie at random (failed 2 of 6 runs). The test now moves the clock forward before Bobby joins, and passed 10 runs in a row afterwards.

## Pre-existing tests edited

- `src/lib/game/errors.test.ts`:
  - `designStatus` gains `player_removed: 403` and `player_not_found: 404`.
  - The title is now `` `covers exactly the ${codes.length} codes of the design` ``, and the count assertion is `expect(Object.keys(ERROR_STATUS)).toHaveLength(codes.length)`. It used `toHaveLength(16)` on `codes` before.
  - Allowed by Scope's existing-tests bullet and the Re-spec 2 criterion.
- `src/app/api/rooms/api.test.ts`:
  - The `Route` type and `roomHandlers` gain `remove`.
  - New rows in existing tables: body validation (`remove, not JSON`, `remove, empty`, `remove, a malformed player id`), room id handling (`remove` × 2), and failure paths (`remove` row in 503, validate-before-store, and 500).
  - No existing row or assertion changed. These are new cases for the new endpoint, as criterion 12 asks.
- `src/lib/client/api.test.ts`: a new `removePlayer (host)` row in the `calls` table. No existing row changed.

## Doc claims

- `types.ts` `RoundState.playerIds`: "Players at round start, join order, minus any removed during answering; never the host." True by `rules.ts:removeFromRoom` (it filters `round.playerIds` only when `phase === "answering"`) and `service.ts:advancedDoc` (it starts from non-removed players).
- `types.ts` `RoomDoc.removedPlayerIds`: "Removed players, in removal order. Absent until the first removal; absent = none." `createRoom` does not write the field. `removeFromRoom` appends, and every reader uses `?? []` (`service.ts:removedIds`, `rules.ts:removeFromRoom`, `rules.ts:buildRoomView`).
- `types.ts` `RoomView`: "Body of every state, answer, advance, and remove success." The four route handlers return `jsonResponse(view, 200)`.
- `types.ts` `RoomView.players`: "Join order (joinedAt, then playerId); never contains the host or a removed player." True by `rules.ts:buildRoomView` (it filters `removed`), and the host has no `PlayerRecord`.
- `rules.ts` `removeFromRoom` doc: "In `answering` also drops the player from the round, so it can close once the rest answer." True by the function body and `shouldCloseRound` (it counts against `round.playerIds.length`).
- `service.ts` `SWAP_ATTEMPTS`: "Swap attempts per finalize step, advance, or removal before giving up." It is used by `finalizeRound`, `advanceRoom`, and `removePlayer`.
- `service.ts` `removePlayer` doc: "A repeat removal returns the host's view without a swap." True by the `removedIds(doc).includes(req.playerId)` branch.
- `service.ts` `removePlayer` comment: "Finalize before removing: a round already due must close with this player still in it." This states why `finalizeRound` runs before the loop.

## Pinned outputs

None. The ticket does not ask for any engine output to be pinned.

## Mutation checks

All checks ran in the `mutate-SCH-026` scratch (`checkout.sh scratch ... mutate-SCH-026 sch-026-remove-player-server sch-026-remove-player-server`). Provisioning: `npm ci` through `run.sh`. There was no codegen and no acceptance setup. A script applied each break, ran the named test files, and reset with `git checkout -- <files>` plus `git diff --exit-code`. Every reset was clean, and no break stacked.

Tree records:
- Before the first scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (clean tree). After the 67-break run, I removed two legacy-test assertions that no break failed on their own check: the second `hasOwn` after advance, and the `advance(...).round.playerIds` check.
- Record taken before the re-check: ` M src/lib/game/service.test.ts` / `hash b173e58cfa34e74306b8ae549024b79b97c935ea`. I copied that file into the scratch, committed it there, and re-ran 6 breaks on the legacy test.
- After `checkout.sh remove ... mutate-SCH-026`: ` M src/lib/game/service.test.ts` / `hash b173e58cfa34e74306b8ae549024b79b97c935ea`. **This matches.**
- I took no record between the end of the first run and the test edit. The task checkout was not touched in that time.

Breaks. Each line gives the production location, the break, and the item that failed on its own check:

- errors.ts:38, drop `player_removed`: errors "covers exactly the N codes" (length assertion), "maps GameError player_removed" (status), and client "removePlayer maps a 403 … player_removed" (deep equal).
- errors.ts:39, drop `player_not_found`: client "… 404 … player_not_found" and errors count.
- errors.ts:39, `player_not_found: 409`: errors "maps GameError player_not_found" (status).
- schemas.ts:54:
  - `z.string()` fails the rows 11 characters, 13 characters, upper-case, and outside the alphabet; also api "remove, a malformed player id".
  - `z.any()` fails the row "a number", and api "remove validates the body before touching the store".
  - `/^[a-z]{11}$/` fails the row "a 12-character player id".
- rules.ts:85, `if (true)` (never drops from the round):
  - rules rows "answering drops …" and "answering keeps earlier removals" (deep equal);
  - service "drops the player … closes on the next request" (`next.phase`);
  - "leaves out an answer …" (`removed.answeredPlayerIds`);
  - "leaving one player" (first phase check);
  - race "advance lands first" (`doc.round`).
- Rejected alternative at rules.ts:85 plus service.ts:206: keep the round, filter answered ids in the view. Fails "leaves out an answer …" on `removed.round.playerIds`.
- rules.ts:84:
  - `[playerId]` (replace the list) fails rules "answering keeps earlier removals" and service "lands two concurrent removals" (`removedPlayerIds`).
  - No append fails:
    - by-phase rows (`removedPlayerIds`);
    - finalize-first rows (`removedPlayerIds`);
    - the precondition in "ended, a player already removed";
    - race rows (`toMatchObject`);
    - legacy (final `removedPlayerIds`).
- rules.ts:85:
  - `doc.round === null` (drop in any phase) fails rules "revealed leaves the round" and service "in revealed keeps the round" (`doc.round`).
  - `phase !== "answering" && round !== null` fails rules "lobby has no round" (the `removeFromRoom` call).
- rules.ts:84, mutate the input (`??=` then push): rules rows, `expect(input).toEqual(before)`.
- rules.ts:182:
  - `.filter(() => true)` fails rules "leaves removed players out of players", service by-phase rows (views assertion), race rows (host `players`), and api "returns 200 … without the removed player".
  - `.filter(() => false)` fails by-phase precondition `toContain(id)`.
- rules.ts:188, rejected alternative (filter removed players out of the reveal): service "in revealed …" `removed.reveal`.
- rules.ts:161, filter removed ids out of `round.playerIds`: rules "… keeps the round's ids" (`round.playerIds`).
- rules.ts:182, rejected alternative (players are those in the round): rejoin test `idsOf(view(bobby))`.
- rules.ts:106:
  - `>` fails "leaves out an answer …" (`closed.phase`), the by-phase revealed-row precondition `before.phase`, and "in revealed" precondition (reveal contains bob).
  - `>= length - 1` fails "drops the player …" precondition (phase answering before removal).
  - Rejected alternative (an empty round never closes by count) fails "leaving no player" (first phase check).
- service.ts:104, removed check before token verification (the rejected choice in criterion 7): "state with a wrong token gives unauthorized".
- service.ts:108:
  - `if (false)` fails the `player_removed` rows on state, answer, advance, and remove, plus api "a removed player's token" and "a removed player's state read".
  - `doc.removedPlayerIds !== null` fails the removed-token precondition (bob's view before removal) and legacy `idsOf(view(ann))`.
- service.ts:98, rejected alternative (one removed check by auth id that includes the host): both host rows.
- service.ts:82, `doc.removedPlayerIds!`: legacy test (fixture `advance`).
- service.ts:442, no host check (`if (false)`): guards "a player's token gives not_host" and api `not_host`.
- service.ts:447, no finalize: finalize-first rows (`after.doc.phase`). Finalize after the swap: finalize-first rows (`bobEntry`). Both are the rejected orders named in criterion "(respec 1) A removal issued while the round is already due".
- service.ts:449–458:
  - drop the ended guard: guards "ended, a player in the room" and api `game_ended`;
  - ended after not-found: "ended, an id not in the room";
  - ended after already-removed: "ended, a player already removed";
  - drop not-found: guards "an id not in the room" and api `player_not_found`;
  - not-found after the swap: "an id not in the room" snapshot (writes nothing);
  - drop already-removed: repeat snapshot and "another call removed the player" (`removedPlayerIds`);
  - `if (true)` (always already removed): hook-ran assertions in "lands two concurrent removals", "honors a guard …" rows, and race "advance lands first", plus by-phase `version + 1`;
  - repeat path throws: repeat removal call;
  - repeat path returns `room.doc`'s view: "another call removed the player" `idsOf(result)`.
- service.ts:463:
  - Drop the re-read: "the game ended" row (`expectGameError`).
  - Rejected alternative (bump the version instead of re-reading): "lands two concurrent removals" (`removedPlayerIds`).
- service.ts:449–458 moved before the loop (guards checked once): "honors a guard …" rows ("the game ended" code; "another call removed" `removedPlayerIds`).
- service.ts:448, `SWAP_ATTEMPTS + 1`: stale test (equal swap count). service.ts:465, return a view instead of `stale_state`: api `stale_state`. service.ts:64, `SWAP_ATTEMPTS = 1`: stale test precondition `advanceSwaps > 1`.
- service.ts:461, return the pre-swap doc's view: by-phase views assertion and api success.
- service.ts:406, `startRound(doc, players, …)`:
  - "starts the next round …";
  - "leaving one/no player" (`second.round.playerIds`);
  - race "removal lands first" (`doc.round`);
  - rejoin (`advance` round ids).
- service.ts:398: `players.length` fails lobby "2 removed". `active.length <=` fails lobby "1 removed".
- service.ts:396, `doc.removedPlayerIds!`: legacy test.
- service.ts:135, createRoom writes `removedPlayerIds: []` (the design's "always writes" alternative): legacy precondition `hasOwn === false`. advancedDoc writing the list fails the same assertion.
- service.ts:393, never end on the last round: "leaving one/no player" (`ended`) and api `endedRoom` precondition.
- service.ts:287:
  - `allPlayers` (reveal over every listed player) fails "drops the player …" (reveal entries) and "leaves out an answer …" (entries/answers/schooled).
  - `filter(() => false)` fails "in revealed" precondition.
- service.ts:206, `answeredPlayerIds: []`: "leaves out an answer …" precondition.
- rules.ts:84, `[...doc.removedPlayerIds!, playerId]`: legacy (first removal call).
- rules.ts:72, `markRevealed` keeps the phase: fixture-level kill of the revealed rows (covered on own checks by the `>` break above).
- memory.ts:109, name check removed: rejoin `name_taken` assertion.
- Route `remove/route.ts:14–16`:
  - skip schema validation: api body rows (`remove, not JSON`, `remove, empty`, `remove, a malformed player id`) and "remove validates the body before touching the store".
  - `:17` `Response.json` without no-store: `send()` no-store assertion on remove success and error-row preconditions.
  - `:17` status 201: api success `view()` status and the error-row preconditions.
  - `:19` every error mapped to internal: api room-id rows (`remove` × 2), "remove returns 503", and every error row.
  - `:19` leak a plain error's message: "remove returns 500 internal without the error's message".
- Client `api.ts:113`:
  - path `advance`, session `null`, and no body each fail request shape `removePlayer (host)` on the URL, Authorization, and body assertions respectively;
  - dropping the parsed body fails responses `removePlayer (host) resolves the parsed 2xx body`.

Assertions removed because no break failed them on their own check:

- the stored-reveal equality in "in revealed" (the store's `putReveal` is set-once);
- the second view-reveal equality there;
- the `viewer` checks on remove results;
- the repeat-removal swap count (the snapshot covers it);
- `removed.round.playerIds` in "drops the player …";
- `closed.round.answeredPlayerIds` in "leaves out an answer …";
- the removed-token and stale-test snapshots;
- the lobby-row phase check;
- the `playerId` inequality and final `removedPlayerIds` in the rejoin test;
- two legacy-test assertions;
- `removed.reveal` in the finalize-first rows.

The concurrent-removal test was rewritten to interleave deterministically through the swap hook, because its original `swapRoom` count precondition had no break of its own.

No item is left unmatched. 67 breaks ran in the first pass and 6 in the re-check. No break survived.

## Codegen, build, lint

- codegen: not set.
- `npm run build`: passes. The route list now includes `ƒ /api/rooms/[roomId]/remove`.
- `npm run lint && npm run typecheck`: 0 issues.
- `git diff --stat origin/main`: only the 13 files above. No tool-made changes, lockfile edits, or reformatting.

## Invariant check

- **Room password gates the room**: upheld. `removePlayer` goes through `authenticate` (verified host token). The new removed check only adds a rejection, and only after the token verifies.
- **No answer shown before the reveal**: upheld. The answering view still carries only `answeredPlayerIds` and the viewer's own answer. Removal drops a removed player's id, never adds text.
- **One server-side matching function**: upheld. No matching code changed. A removed player's answer is kept out of `computeReveal` by `round.playerIds`.
- **Prompts stay hidden until played**: upheld. The removal view is `buildRoomView` like every other view, and no prompt data was added.

## Unverified assumptions added

None. The code relies on the two the ticket already lists (`swapRoom` CAS on `version`; `listPlayers` keeps removed records) and on the Redis JSON round-trip of the optional field noted in Scope. The memory store stands in for all three. The Redis-backed tests that would exercise them were skipped (no test Redis).

## Out-of-scope findings

1. **Criterion wording (respec 1, "already due")**: the parenthetical "all other players answered" does not make a round due while the removed player has not answered, so that player cannot then be a "no-answer entry" of a round that is already due.
   - I tested it as two rows: every round player answered, so the entry keeps the player's answer; and deadline plus grace passed, so the entry is a no-answer entry.
   - Both rows assert phase `revealed`, the id in `removedPlayerIds`, and the player's reveal entry. The finalize-first breaks fail both.
   - Spec-gate may want the wording tightened.
2. **Design vs code**: `design/M2.md` says "A doc written by M2 code always writes all three" new fields. `createRoom` does not write `removedPlayerIds`, and the ticket's Scope did not ask for it. The existing `createRoom` test pins the doc shape with `toEqual`.
3. **Edge case in `removePlayer`**: if `finalizeRound` loses all its swaps (returns a still-due `answering` doc), the removal then drops the player from a due round, and the next request's reveal omits them. This happens only under three lost finalize swaps. It sits next to the ticket's out-of-scope "concurrent finalize already stored" case.
4. **Pre-existing flake risk**: tests that join players at the same clock tick and assert join order depend on a random `playerId` tie-break. I fixed only the new test that hit it.
