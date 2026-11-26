# SCH-027: Wire review and drinks into the service: review endpoint, drinks locked on advance, drinks in the view

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: high
- **Invariants**: Room password gates the room; No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played
- **Unverified assumptions**: `RoomStore.swapRoom` succeeds only when the stored `version` equals the expected one, on the Redis store as on the memory store the tests use; the Redis store round-trips the whole `RoomDoc` as JSON, so `review: null` and a `drinks` object come back as written and need no store change; `RoomStore.getReveal` returns the set-once raw reveal for the round
- **LOC estimate**: 250 (types.ts, rules.ts `lockDrinks`, `startRound` and `buildRoomView`, service.ts `reviewRound`, `buildView` and `advancedDoc`, the new review route; business logic only, tests excluded). One unit: the review swap, the drinks lock and the view all depend on the same `RoomDoc.review` and the same swap that leaves `revealed`.
- **Depends on**: SCH-025, SCH-026
- **On merge**: CONTEXT.md Key surfaces: add `POST /api/rooms/[roomId]/review`, `reviewRound`, `lockDrinks`, `RoomDoc.review`, `RoomDoc.drinks` and `PlayerView.drinks`; CONTEXT.md Component model: add `review` to the HTTP API bullet's route list and `reviewRound` to the Game service bullet's function list
- **Source**: M2 criteria M2.2 and M2.3; design/M2.md (Types, "Reviewed reveal", "Drinks", HTTP API, Behavior rules "review", "advance from revealed", "drinks", Caller tables)

## Context

The host's review edits and the drink tally must live in the room document and be read the same way by every phone: the stored raw reveal stays set-once, the reveal a phone sees is `applyReview(raw, doc.review, roomId)`, and drinks are locked into `RoomDoc.drinks` in the same swap that leaves `revealed`. This ticket wires SCH-025's pure core (`applyReview`, `nextReview`, `roundDrinks`) and SCH-026's `removedPlayerIds` into the service, the view and one new host-only route. It changes the swap-guarded transition out of `revealed` and adds a host operation that must stay consistent with it, so the order of operations and the concurrent paths need tests.

## Scope

All names are the design's. Names from SCH-025 and SCH-026 (not yet integrated) are their end state: `applyReview(raw, review, roomId)`, `nextReview(raw, current, op)`, `roundDrinks(reveal)` in the new module `src/lib/game/review.ts` (new in SCH-025), `RoundReview`, `RevealEntry.rejected` and `merged` in `types.ts`, `ReviewRequestSchema`, `ReviewOp` and its inferred request type in `schemas.ts`, client `reviewRound` in `src/lib/client/api.ts` (SCH-025); `RoomDoc.removedPlayerIds`, `player_removed`, `authenticate`'s removed check, `advancedDoc` passing `listPlayers` minus the removed ids to `startRound`, and `buildRoomView` leaving removed players out of `players` (SCH-026). This ticket defines none of those and does not edit them, except where a line below says so.

- `src/lib/game/types.ts`:
  - `RoomDoc` gains optional `review` (the `RoundReview` of `round.index`, or null; reset to null by `startRound`; absent means none) and optional `drinks` (locked drinks per player id for rounds already left, absent key means 0, absent field means none). Read both as `?? null` and `?? {}` everywhere, because rooms stored before this change lack them. `createRoom` does not have to write them.
  - `PlayerView` gains required `drinks: number` (locked drinks, plus this round's while the phase is `revealed`; only ever counts up), with a doc comment saying so.
  - The doc comments of `RoomView.reveal` and of the type that says it is the body of "every state, answer, and advance success" become true: `reveal` is the reviewed reveal, never the raw one, and a review success returns the same `RoomView`.
- `src/lib/game/rules.ts`:
  - New pure `lockDrinks(doc, reviewedReveal)`: returns the doc with `roundDrinks(reviewedReveal)` added into `drinks` (on top of `doc.drinks ?? {}`), skipping every player id in `doc.removedPlayerIds ?? []`. It throws a plain `Error` when the phase is not `revealed` or the reveal's `roundIndex` is not `doc.round.index`, like `endGame` does, so a caller cannot lock a round twice or lock the wrong round. It does not bump `version` and does not change the phase.
  - `startRound` sets `review: null` on the doc it returns (a new round starts with no review; `drinks` is kept).
  - `buildRoomView` sets each `PlayerView.drinks` to `(doc.drinks ?? {})[id] ?? 0`, plus `roundDrinks(reveal)[id] ?? 0` only while `doc.phase` is `revealed` (`ended` and every other phase show locked drinks only). Its `reveal` input is the already-reviewed reveal; it does not call `applyReview` itself.
- `src/lib/game/service.ts`:
  - `buildView`: when it has a reveal (the `knownReveal` it is given, or the stored one `revealInput` reads), it passes `applyReview(raw, doc.review ?? null, roomId)` to `buildRoomView`, so every view of `revealed` and `ended` (state, answer, advance, review) shows the reviewed reveal and the same drinks to the host and to every player. A raw reveal missing in `revealed` or `ended` stays `internal`, as today.
  - New `reviewRound(deps, rawRoomId, auth, req)`, same parameter shape as `advanceRoom`, `req` the inferred `ReviewRequestSchema` type, following the design's host-operation pattern: `authenticate`, host check (`not_host`), `finalizeRound`, then a compare-and-swap loop of `SWAP_ATTEMPTS`, re-reading the doc and re-checking the guard on each attempt; after the attempts are lost it throws `stale_state`. Guard: phase `revealed` and `req.roundIndex === round.index`, else `stale_state`. Then `next = nextReview(raw, doc.review ?? null, req.op)` with `raw` from `getReveal(round.index)` (missing is `internal`); an `invalid_request` thrown by `nextReview` propagates and nothing is written. When `next` equals the current review (the stored one, or the empty review when it is null or for another round) nothing is swapped and the host's current view is returned with `200`. Otherwise it swaps in `{ ...doc, review: next, version: doc.version + 1 }` and returns the host's view of the new doc. A lost swap re-reads the doc and re-applies the same op to the fresh `doc.review`, so two ops at once both land.
  - `advancedDoc` (called by `advanceRoom`), for an advance from `revealed` (the next round and the last-round end alike): compute `lockDrinks(doc, applyReview(raw, doc.review ?? null, roomId))` from the doc of the current attempt, with `raw` from `getReveal(round.index)` (missing is `internal`), and build the next round or the ended doc from the locked doc, so drinks and the phase change land in the one swap. The lock uses the old round's review, so it runs before `startRound` clears it. The last-round end keeps `review`, so the ended view shows the reviewed last reveal. An advance from `lobby` is unchanged. Because every attempt recomputes from the freshly read doc, a review that lands before the advance's swap is counted and one that lands after fails with `stale_state` (the phase has moved on).
- `src/app/api/rooms/[roomId]/review/route.ts` (new): `POST`, a copy of the advance route: body parsed by `ReviewRequestSchema` through `parseBody`, `parseAuthHeader`, `reviewRound`, `200` with the host's `RoomView`, `Cache-Control: no-store` via `jsonResponse`, errors through `errorResponse`.
- `src/components/room/room-view-fixture.ts` (`makePlayers`, `makeRoomView`) and every hand-built `PlayerView` in the tests: add `drinks`. See the test rule below.
- Existing tests that depend on the change (rule, not a closed list):
  - Every test that builds or pins a `PlayerView` or a `players` list gets `drinks` (the typecheck finds each hand-built one, since `drinks` is required). Examples the search found: `rules.test.ts` (the `players` input and the `view.players` `toEqual`), `service.test.ts` (the lobby view `toEqual` with `players: [...]`), `round-view.test.tsx` (the hand-built `players`), `use-room-state.test.tsx`, and the component tests that go through `makePlayers`.
  - Every test that pins the whole doc `startRound` returns gets `review: null` in its expected value (`rules.test.ts` `startRound` cases, example). A test of a view or a doc after a transition that leaves the review alone keeps its assertions.
  - `api.test.ts`: where a table iterates every host or authenticated route (unknown room, bad token, no-store header), it gets a `review` row; the route type and route map there gain `review`.
  - Any other test keeps its expected values; the searches found no test that pins the endpoint list or the `RoomDoc` key set.
- Docs and comments: `README.md`, `AGENTS.md` and the repo have no docs that describe the reveal, drinks or endpoints (searched); the doc comments named above under `types.ts` are the statements that become untrue. The state-dir CONTEXT.md update is in On merge.

**Out of scope:** `applyReview`, `nextReview`, `roundDrinks`, `ReviewRequestSchema`, `RoundReview` and client `reviewRound` (SCH-025); `removedPlayerIds`, `player_removed`, the removed check in `authenticate`, `removePlayer` and filtering removed players out of `players` and `startRound`'s input (SCH-026); `skipRound`, `endEarly`, `endGameEarly`, `RoundState.discarded` and the discarded-round view (a later ticket); the review controls, drink marker, player list drinks and summary (UI); any `RoomStore` change.

## Diagrams

Changes a swap-guarded state machine path (the host operation on `revealed` and the transition out of it), grouped into read, act, record:

```mermaid
flowchart TD
  subgraph review["reviewRound (host)"]
    R1[read: authenticate, host check, finalizeRound] --> R2{guard: phase revealed and roundIndex = round.index}
    R2 -- no --> RE[stale_state]
    R2 -- yes --> R3[read: raw reveal, nextReview raw doc.review op]
    R3 -- invalid group or player --> RI[invalid_request, nothing written]
    R3 -- equals current review --> RN[200 current view, no swap]
    R3 -- changed --> R4[record: swap doc.review, version+1]
    R4 -- lost, attempts left --> R2
    R4 -- lost, none left --> RE
    R4 -- won --> RO[200 host view]
  end
  subgraph advance["advanceRoom from revealed"]
    A1[read: fresh doc, raw reveal] --> A2[act: applyReview, then lockDrinks, skipping removed]
    A2 --> A3{last prompt?}
    A3 -- no --> A4[act: startRound, review null]
    A3 -- yes --> A5[act: endGame, review kept]
    A4 --> A6[record: one swap, version+1]
    A5 --> A6
    A6 -- lost --> A1
  end
```

```mermaid
stateDiagram-v2
  revealed --> revealed: review edit (review changes, drinks untouched)
  revealed --> answering: Next prompt (drinks locked, review cleared)
  revealed --> ended: Next on the last prompt (drinks locked, review kept)
```

## Acceptance criteria

- [ ] `reviewRound` as the host in `revealed` for `round.index` stores the new review in `doc.review`, bumps the stored `version` by one, and returns the host's view whose `reveal` shows the edit; a following state view from a player shows the same reviewed reveal (the reveal is equal for host and player views).
- [ ] `reviewRound` outside `revealed` (`answering`, `lobby`, `ended`), and in `revealed` with a `roundIndex` other than `round.index` (a stale tab after Next prompt), throws `stale_state` and writes nothing; a player token throws `not_host`; a test fails if the edit is accepted after the room has left `revealed`.
- [ ] A no-op edit (a repeat reject, a split of an unmerged group, a merge of groups already in one cluster) returns `200` with the current view and the stored `version` is unchanged; a test fails if a no-op swaps.
- [ ] An invalid edit (a group that is no raw answered group, a player not in the reveal or with no raw answer) throws `invalid_request` and writes nothing (stored doc and `version` unchanged); a test fails if a partial review is stored. A stale round index is `stale_state` even when the op is also invalid.
- [ ] Two review ops issued concurrently (for example two different rejects, or a reject and a merge) both land in `doc.review`: a store whose first `swapRoom` loses to the other call makes each attempt re-apply its op to the fresh review; a store whose `swapRoom` always loses makes `reviewRound` throw `stale_state` after `SWAP_ATTEMPTS` tries and write nothing; a guard that becomes false between attempts (the room advanced) is honored on the retry.
- [ ] The raw reveal in the store is never changed by a review edit (the stored reveal equals the one before), and the view's `reveal` for a null review equals the raw reveal.
- [ ] (respec 1) Drinks across three rounds: with edits (a merge that schooled two answers, a reject) made before Next prompt, the drinks locked by each advance equal `roundDrinks` of that round's reviewed reveal, and a player's view after round three shows the sum over the rounds; an edit attempted after the advance is `stale_state` and changes no player's drinks. (respec 1) The expected per-round and summed drinks are computed by hand from the test's inputs, one drink per schooled entry (no-answer and rejected included, per design Drinks), never read back from `roundDrinks` or from the code under test. A test fails if drinks are computed from the raw reveal, or counted once at the advance and again in the view.
- [ ] While `revealed`, `players[i].drinks` is the locked drinks plus this round's `roundDrinks(reviewed)`, so a review edit changes the live count in the next view; in `answering`, `lobby` and `ended` it is the locked drinks only (the ended view does not add the last round a second time, because the advance that ended the game locked it). A test checks the `revealed` view before and after an edit and the `ended` view after the last advance, and fails if the live part is added in `ended`.
- [ ] Advance from the last `revealed` round locks drinks and ends the game in one swap and keeps `review`: the ended view's `reveal` is the reviewed last reveal (a rejected entry still rejected, a merged cluster still merged), and `players[i].drinks` equal for host and player views. Advance to the next round sets `review` to null and keeps `drinks`; the new round's first `revealed` view is reviewed with the new round's edits only (a test fails if the previous round's review carries over).
- [ ] (respec 1) In `revealed` with no stored reveal for the round, `advanceRoom` (to the next round and on the last round) and `reviewRound` throw `internal` and write nothing (stored doc, `version` and `drinks` unchanged); a test fails if the advance locks zero drinks or falls back to an empty reveal.
- [ ] Drinks are locked at most once per round: an advance whose swap is lost and retried (a store whose first `swapRoom` loses) ends with the round's drinks added once, and a review edit that races the advance either lands before the advance's swap and is counted, or fails with `stale_state` and is not; a test fails if the lock is computed from a doc read before a competing review swap, or from a stale review.
- [ ] `lockDrinks` unit table: adds each schooled entry's drink (including no-answer and rejected entries) on top of existing `drinks`; leaves a player with no schooled entry unchanged; skips every player in `removedPlayerIds` (a removed player's drinks never appear in `doc.drinks`); does not change `phase` or `version`; throws when the phase is not `revealed` or when the reveal is for another round; does not mutate its input doc.
- [ ] `startRound` sets `review` to null and keeps `drinks`; `buildRoomView` unit rows: drinks locked only outside `revealed`, locked plus live in `revealed`, an absent `drinks` field reads as 0 for every player, and `reveal` is passed through as given (the unit test fails if `buildRoomView` calls `applyReview` or `roundDrinks` on a non-`revealed` phase).
- [ ] A `RoomDoc` stored without `review` and `drinks` (a pre-change doc) behaves as none: state views, review edits, advance (next round and end) and drinks all work on it, and a player view shows 0 drinks.
- [ ] A removed player's round drinks are never locked: with a player removed during `revealed` (SCH-026's `removedPlayerIds`), the advance leaves their id out of `doc.drinks` and they are not in `players`; the other players' drinks are unaffected.
- [ ] `POST /api/rooms/[roomId]/review` returns `200` with the host's `RoomView` and `Cache-Control: no-store` on success; maps `not_host` to 403, `stale_state` to 409, a body that fails `ReviewRequestSchema` to `invalid_request` before the store is touched, an invalid group or player to `invalid_request`, a missing or wrong token to `unauthorized`, and a bad or unknown room id to `room_not_found`; every error response also has `Cache-Control: no-store`. (`api.test.ts`)
- [ ] (respec 1) Every `RoomView` in `revealed` or `ended` has `reveal` equal to the applied review (not the stored raw reveal) when a review exists; no view in `answering` has a `reveal` and no view in `revealed` shows an answer before the reveal: no view in `answering` has a `reveal`, and a view in `revealed` shows no answer before the reveal (existing assertions of the "No answer shown before the reveal" and "Prompts stay hidden" behavior keep passing, including the leak test over the prompt list and accepted answers).
- [ ] Pre-existing tests keep their assertions apart from the edits the Scope rule lists (`drinks` on player views, `review: null` on a `startRound` result, the `review` route rows); matching, `computeReveal` output and the stored raw reveal are unchanged.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Underspecified: the drinks test was left to snapshot the code's output; the missing-reveal failure path (new in advance) had no criterion; On merge missed two CONTEXT.md Component model bullets.
- Changed: hand-computed drink expectations, a missing-reveal `internal`/no-write criterion, the on-merge item, and the reveal-in-view criterion reworded.
- Branch work: none existed yet.
