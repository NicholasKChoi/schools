# SCH-026: Remove a player: removed list, auth gate, route

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: high
- **Invariants**: Room password gates the room; No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: `RoomStore.swapRoom` succeeds only when the stored `version` equals the expected one, on the Redis store as on the memory store the tests use; `RoomStore.listPlayers` keeps a removed player's record (the store has no remove method)
- **LOC estimate**: 200 (errors.ts, schemas.ts, types.ts, rules.ts `removeFromRoom` and `buildRoomView`, service.ts `removePlayer`, `authenticate`, `advancedDoc`, the new route, client api.ts; business logic only)
- **Depends on**: none
- **On merge**: CONTEXT.md Key surfaces: add `POST /api/rooms/[roomId]/remove`, `RemovePlayerRequestSchema`, the `player_removed` and `player_not_found` codes, `removePlayer`, and `RoomDoc.removedPlayerIds`
- **Source**: M2 criterion M2.4; design/M2.md (Types, Requests, HTTP API, Behavior rules "remove", "removed player's requests", "startRound players")

## Context

The host needs to take a player out of a running game. This ticket is the server half: the removed list in `RoomDoc`, an auth gate that rejects a removed player's token, the host-only remove endpoint, and the rules that keep removed players out of later rounds, the player list, and the start count. It guards the room's auth path ("Room password gates the room"), and it changes the swap-guarded transition path of an answering round.

## Scope

All names are the design's. Read `RoomDoc` fields as `?? []` because rooms stored before this change lack the field.

- `src/lib/game/types.ts`: `RoomDoc` gains optional `removedPlayerIds` (removed players, in removal order; absent means none). `PlayerView` and `RoomView` shapes do not change. Two comments there become untrue and are updated: the `RoundState.playerIds` comment ("Players at round start, join order; never the host"; it now loses a removed id during `answering`) and the `RoomView.players` comment ("Join order ...; never contains the host"; it now also excludes removed players).
- `src/lib/game/errors.ts`: `ErrorCode` and `ERROR_STATUS` gain `player_removed` (403) and `player_not_found` (404). The client's code check in `src/lib/client/api.ts` is derived from `ERROR_STATUS`, so it accepts them with no further edit.
- `src/lib/game/schemas.ts`: `RemovePlayerRequestSchema` (`{ playerId }`, matching `PLAYER_ID_PATTERN`) and its inferred request type. It has 1 field, so no hand-rolled checks are needed beyond the zod object (the schema library is zod).
- `src/lib/game/rules.ts`:
  - New pure transition `removeFromRoom(doc, playerId)`: appends the id to `removedPlayerIds`; when the phase is `answering`, also drops the id from `round.playerIds`; any other phase leaves the round untouched (the current reveal is not changed). It does not bump `version` (the service does, like the other transitions).
  - `buildRoomView` leaves removed players out of `players`; every other field is built as today.
- `src/lib/game/service.ts`:
  - `authenticate`: after the token verifies, a player whose id is in the doc's `removedPlayerIds` throws `player_removed`. A removed id with a wrong token stays `unauthorized`. The host is unaffected. Every service entry point that calls `authenticate` (state, answer, advance, and the new one) therefore rejects a removed token.
  - New `removePlayer(deps, roomId, session, req)` following the design's host-operation pattern: `authenticate`, host check (`not_host`), `finalizeRound`, then a compare-and-swap loop of `SWAP_ATTEMPTS`, re-reading the doc and re-checking every guard on each attempt; after the attempts are lost it throws `stale_state`. Guards, in this order: phase `ended` throws `game_ended`; an id that is not in `listPlayers` throws `player_not_found`; an id already in `removedPlayerIds` returns the host's view with no swap. Otherwise it swaps in `removeFromRoom`'s result and returns the host's view of the new doc. Two removals at once both land (each attempt re-applies its removal to the fresh doc).
  - `advancedDoc` (called by `advanceRoom`): the players passed to `startRound` are `listPlayers` minus the fresh doc's `removedPlayerIds`, in join order, and the lobby `MIN_PLAYERS_TO_START` check counts only non-removed players. No minimum is enforced after the game has started, so removal may leave fewer than 2 players, or none.
  - Removing the last unanswered player in `answering` leaves a round whose remaining players have all answered; `finalizeRound` (which runs at the start of each request, through `roundIsDue` and `shouldCloseRound`) closes it on the next request. With no players left the round also closes on the next request. This needs no new code beyond `removeFromRoom` dropping the id; the tests prove it.
- `src/app/api/rooms/[roomId]/remove/route.ts` (new): `POST`, a copy of the advance route: body parsed by `RemovePlayerRequestSchema`, `parseAuthHeader`, `removePlayer`, `200` with the host's `RoomView`, `Cache-Control: no-store`, errors through `errorResponse`.
- `src/lib/client/api.ts`: `removePlayer(roomId, session, req)` returning `ApiResult<RoomView>`, calling `POST /api/rooms/<roomId>/remove` through the shared `request` helper.
- Unchanged by design: `joinRoom` and the store. A removed player's `nameKey` stays in the store, so rejoining under the same name is `name_taken` and any other name joins as a new player with a new id; removed players still count against `MAX_PLAYERS`.
- Existing tests that depend on the change (rule, not a closed list): the test that pins the `ErrorCode` and `ERROR_STATUS` key set (`src/lib/game/errors.test.ts`, example) gets the two new codes, and its count assertion and the title that states the count follow the size of the code table (a rule, not a literal), as the `designStatus` table in that test gains `player_removed: 403` and `player_not_found: 404` (respec 2); every other existing test keeps its assertions. The searches found no existing test that pins the endpoint list, the `players` shape, or the `RoomDoc` key set.
- An answer already submitted by the removed player in `answering` never reaches the reveal, since `storeReveal` builds it from `round.playerIds` only; `removeFromRoom` dropping the id is what ensures this. In `revealed`, the view's `round.playerIds` and `answeredPlayerIds` still hold the removed id (the round is untouched by design) while `players` excludes it, so consumers must not look names up through `round.playerIds`.
- Unverified-assumption note: the Redis store keeps the optional `removedPlayerIds` field through `swapRoom` unchanged (the doc is stored as JSON).
- Docs: the searches of `README.md`, `AGENTS.md`, and the repo docs found no statement that becomes untrue (the endpoint list lives in the state-dir CONTEXT.md, covered by On merge).

**Out of scope:** the Remove button, confirmation, and the removed-player notice (UI); the `player_removed` terminal handling in `use-room-state.ts` and `room-screen.tsx`; drinks (`lockDrinks` skipping removed players, `PlayerView.drinks`); skip and end-early; any `RoomStore` change; filtering a removed player out of a reveal that a concurrent finalize already stored.

## Diagrams

Changes a swap-guarded state transition; the remove path by phase:

```mermaid
flowchart TD
  A[authenticate: token ok, not removed] --> B{host?}
  B -- no --> E1[not_host]
  B -- yes --> C[finalizeRound]
  C --> D{fresh doc guard}
  D -- phase ended --> E2[game_ended]
  D -- id not in listPlayers --> E3[player_not_found]
  D -- already removed --> OK0[200, no swap]
  D -- lobby / answering / revealed --> S[swap: removeFromRoom]
  S -- won --> OK[200 host view]
  S -- lost, attempts left --> D
  S -- lost, no attempts --> E4[stale_state]
```

## Acceptance criteria

- [ ] A host removal in `lobby`, in `answering`, and in `revealed` each puts the id in `removedPlayerIds` and the player no longer appears in the host's or any player's `players` list; the stored `version` goes up by one per removal.
- [ ] In `answering`, the removed player is dropped from `round.playerIds` and from the view's `answeredPlayerIds` and `playerIds`; once every remaining player has answered, a following `getRoomView` returns `revealed` (a test fails if the removed player's missing answer still holds the round open). The same holds when the removed player is the only one left (an empty round closes on the next request).
- [ ] (respec 1) A player who answered and was then removed in `answering` appears in neither the reveal nor the round's `answeredPlayerIds`, and another player who typed the same answer is not schooled by it (a test fails if the removed player's answer is still counted).
- [ ] (respec 1) A removal issued while the round is already due (all other players answered, or the deadline plus grace passed) leaves the removed player in the stored reveal as a no-answer entry, the phase is `revealed`, and `removedPlayerIds` holds the id (a test fails if `finalizeRound` runs after the swap or not at all).
- [ ] In `revealed`, the stored reveal is unchanged by a removal and the view's `reveal` equals the one seen before it.
- [ ] A repeat removal of an already-removed player returns `200` with the host's view and does not swap (`version` unchanged); an id not in `listPlayers` throws `player_not_found` and writes nothing; in `ended` the call throws `game_ended` even for an unknown or already-removed id; a player token throws `not_host`.
- [ ] A removed player's token gets `player_removed` (403) on state, answer, advance, and remove; the same player id with a wrong token still gets `unauthorized`; the host token is never `player_removed`. A test fails if the removed check runs before the token is verified.
- [ ] Two removals of different players issued concurrently both end up in `removedPlayerIds`; a store whose `swapRoom` always loses makes `removePlayer` throw `stale_state` after the same number of attempts as advance and write nothing; a guard that becomes true between attempts (the room ended, or the other call already removed the id) is honored on the retry.
- [ ] (respec 1) Removal racing with advance gives the same end state in both orders, using a store wrapper that lets the other call's swap land between attempts: (a) advance from `revealed` wins first, so the retry sees an `answering` doc with the next round and drops the removed id from that round's `playerIds`; (b) removal lands first and advance builds the round from the fresh `removedPlayerIds`. In both, the id is in `removedPlayerIds` and in neither the new round's `playerIds` nor its view.
- [ ] The next round after a removal (advance from `revealed`) has `round.playerIds` equal to `listPlayers` minus the removed ids, in join order; a test fails if a removed player is still in the new round.
- [ ] From the lobby, `not_enough_players` is decided on non-removed players (a lobby of 3 with 2 removed cannot start; a lobby of 3 with 1 removed can). After the game starts, removal down to fewer than 2 players, or to none, succeeds and the game still advances through `revealed` to the next round and to `ended`.
- [ ] A removed player joining again with the same name gets `name_taken`; joining with another name succeeds as a new player id that is in `players` and in the next round, with the old id still removed.
- [ ] `POST /api/rooms/[roomId]/remove` maps `player_removed` to 403, `player_not_found` to 404, `game_ended` and `stale_state` to 409, `not_host` to 403, a body that fails `RemovePlayerRequestSchema` to `invalid_request` before the store is touched, and `room_not_found` for a bad or unknown room id; every response, success or error, has `Cache-Control: no-store`; a success body is the host's `RoomView`. (`api.test.ts`)
- [ ] The client `removePlayer` sends `POST` to the remove path with the Bearer header of the given session and the request body, and returns the parsed `RoomView` on success and the typed error (including `player_removed` and `player_not_found`) on failure. (`api.test.ts` under `src/lib/client`)
- [ ] A `RoomDoc` stored without `removedPlayerIds` behaves as having none: authentication, views, advance, and a first removal all work on it.
- [ ] (respec 2) Pre-existing tests keep their assertions, apart from the error-code tests: the count assertion and its title follow the code table's size, and the `designStatus` table gains the two new codes with their statuses.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Underspecified: the finalize-first ordering, the race with advance, the removed player's own answer, and two stale `types.ts` comments had no criterion or Scope line.
- Changed: three new criteria (finalize-first, advance race in both orders, removed player's answer) tagged `(respec 1)`; `types.ts` comment updates in Scope; the stale-state criterion no longer quotes `SWAP_ATTEMPTS`; Scope notes the `revealed` view caveat and the Redis round-trip assumption.
- Stands: the design, endpoint, schema, auth gate, and other criteria are unchanged.

## Re-spec 2 - 2026-11-26

- Underspecified: `errors.test.ts` pins the code count and a title stating it; Scope and the last criterion did not say how that follows the two new codes.
- Changed: Scope's existing-tests bullet and the pre-existing-tests criterion state the count assertion and title follow the code table size, and `designStatus` gains the two codes (`(respec 2)`).
- Stands: all other Scope and criteria, and Re-spec 1 work.

## Rework 1 - 2026-11-26 (review)

Findings (review at tip 3378c76; production code passed all criteria, only tests bounce; see reports/SCH-026-review-8.md):

- `src/lib/game/service.test.ts:1653`: title says "writing nothing" but nothing asserts it.
- `src/lib/game/service.test.ts:1555`: title says it returns "the host's view" but the returned value is never checked.
- `src/app/api/rooms/api.test.ts:404`: title says "the host's view" but `viewer` is never asserted.
- `src/lib/game/schemas.test.ts:147`: the `"no player id"` row has no failing break in the mutation record.

Required fixes:

- [ ] (text) Rename the test at `service.test.ts:1653` to `"gives stale_state after as many lost swaps as advance"`.
- [ ] (text) Rename the test at `service.test.ts:1555` to `"returns without a swap for a repeat removal"`.
- [ ] (text) Rename the test at `api.test.ts:404` to `"returns 200 with a view without the removed player"`.
- [ ] Run a break at `schemas.ts:54` that makes `playerId` optional and record whether the `"no player id"` row fails; if no break fails it, delete the row. Update the mutation record.
