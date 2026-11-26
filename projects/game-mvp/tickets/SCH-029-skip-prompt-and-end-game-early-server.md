# SCH-029: Skip the prompt and end the game early (server)

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: high
- **Invariants**: Room password gates the room; No answer shown before the reveal; Prompts stay hidden until played; One server-side matching function
- **Unverified assumptions**: `RoomStore.swapRoom` succeeds only when the stored `version` equals the expected one, on the Redis store as on the memory store the tests use; `RoomStore.closeRound` is idempotent and, once it ran, `submitAnswer` for that round returns `round_closed` on the Redis store as on the memory store; the Redis store round-trips the whole `RoomDoc` as JSON, so `round.discarded` comes back as written and needs no store change
- **LOC estimate**: 250 (types.ts, rules.ts `skipRound`, `endEarly` and the discarded-round branch of `buildRoomView`, service.ts `skipPrompt`, `endGameEarly` and `revealInput`/`buildView`, schemas.ts, two new routes, client api.ts; business logic only, tests excluded). One unit: both operations leave `answering` through the same close-then-swap order and share the discarded-round view.
- **Depends on**: SCH-027
- **On merge**: CONTEXT.md Key surfaces: add `POST /api/rooms/[roomId]/skip` and `POST /api/rooms/[roomId]/end`, `skipPrompt`, `endGameEarly`, `SkipRequestSchema`, `EndRequestSchema` and `RoundState.discarded`
- **Source**: M2 criterion M2.4; design/M2.md (Types, Requests, HTTP API, Behavior rules "skip", "end", "view of a discarded round", Caller tables); plans/M2.md outline D and design question 2 (settled as proposed)

## Context

The host needs to move past a prompt nobody can answer and to stop the game early. This is the server half: two host-only operations that leave `answering` (skip to the next prompt, or end the game with that round discarded) or leave `revealed` (end early). They change the swap-guarded transition path and its order of operations (close the round before the swap; a finalize that already revealed wins), and add a discarded round to the view, which must never read or show answers that were never revealed.

## Scope

All names are the design's. Names from SCH-025, SCH-026 and SCH-027 (not yet integrated) are their end state: `applyReview(raw, review, roomId)` (SCH-025); `RoomDoc.removedPlayerIds`, `advancedDoc` passing `listPlayers` minus the removed ids to `startRound`, `authenticate`'s removed check (SCH-026); `RoomDoc.review`, `RoomDoc.drinks`, `PlayerView.drinks`, `lockDrinks(doc, reviewedReveal)`, `startRound` resetting `review` to null, `buildView` passing `applyReview(raw, doc.review ?? null, roomId)` to `buildRoomView`, `reviewRound(deps, rawRoomId, auth, req)` as the pattern for a host operation, and the drinks-locking `advancedDoc` (SCH-027). This ticket defines none of those and does not edit them, except where a line below says so.

- `src/lib/game/types.ts`:
  - `RoundState` gains optional `discarded?: true`: true only when the game ended during this round's answering phase, so the round was never revealed; absent otherwise (never `undefined`-valued), with a doc comment saying so.
  - The doc comment on the `RoomView` type, "Body of every state, answer, and advance success": the skip and end routes also return the host's `RoomView`, so it names them too (SCH-027 edits the same line to add review; keep its addition).
  - The doc comments that become untrue: `RoomView.reveal` ("Non-null iff phase is "revealed" or "ended"") becomes "Non-null iff phase is revealed, or phase is ended and the round was not discarded" (the design's wording). `RoomView.round` ("in ended the last round") and `RoundView.answeredPlayerIds` / `myAnswer` gain the discarded case (empty and null).
- `src/lib/game/schemas.ts` (zod; the end request has a nested object, so the schema library is required): `SkipRequestSchema` (`{ roundIndex }`, non-negative integer) and `EndRequestSchema` (`{ from }`, a discriminated union on `phase` with only an `answering` branch and a `revealed` branch, each with a non-negative integer `roundIndex`; no `lobby` or `ended` branch), exactly as the design's Requests block, with inferred request types named like `AdvanceRequest`. Map zod errors as the file's other schemas do.
- `src/lib/game/rules.ts`:
  - New pure `skipRound(doc, players, nextPrompt, now)` or an equivalent shape: from `answering` it returns the doc for round `round.index + 1` (the new round built as `startRound` builds it: the prompt text, `startedAt` now, the deadline from `timerSeconds`, `playerIds` in join order from the players passed in, `review` null, `drinks` kept) or, when `round.index` is the last prompt, the `ended` doc with `round.discarded = true` and the round otherwise kept. It throws a plain `Error` outside `answering`, like `endGame` does. It does not bump `version`.
  - New pure `endEarly(doc)`: from `answering` it returns the `ended` doc with `round.discarded = true` (round otherwise kept, `review` and `drinks` untouched); from `revealed` it returns the `ended` doc with the round and `review` kept and `discarded` absent (drinks are locked by the service with `lockDrinks` before this call); it throws a plain `Error` from `lobby` and `ended`. It does not bump `version`.
  - `startRound`'s accepted transitions do not change: it keeps rejecting an index from `answering`, and `advanceRoom` keeps accepting exactly the transitions it accepts. `skipRound` builds its round itself (it may share an internal helper with `startRound`).
  - The doc comment on `ViewInput.reveal` ("Non-null iff doc.phase is "revealed" or "ended"") becomes untrue: a discarded `ended` doc has a null reveal and a reveal given for it is an input error. It states the discarded case.
  - `buildRoomView`: in `ended` with `round.discarded`, it needs no reveal and no answering input. `round` is kept (`index`, `prompt`, `deadline`, `playerIds`) with `answeredPlayerIds: []` and `myAnswer: null` for every viewer, and `reveal` is null. A reveal given for a discarded round is an input error (plain `Error`, like the other mismatched inputs), so a caller cannot leak one. `roundAnswers` stops requiring a reveal only in that case: an `ended` room without `discarded` and without a reveal still throws, as does a `revealed` one.
- `src/lib/game/service.ts`:
  - New `skipPrompt(deps, rawRoomId, auth, req)` and `endGameEarly(deps, rawRoomId, auth, req)`, same parameter shape as `advanceRoom` and `reviewRound`, `req` the inferred request type. Both follow the design's host-operation pattern: `authenticate`, host check (`not_host`), `finalizeRound`, then a compare-and-swap loop of `SWAP_ATTEMPTS` that re-reads the doc and re-checks the guard on every attempt; after the attempts are lost they throw `stale_state`. Each success returns the host's view of the new doc.
  - `skipPrompt` guard: phase `answering` and `req.roundIndex === round.index`, else `stale_state` (lobby, revealed, ended, a stale index, and a round that `finalizeRound` just revealed alike). Order, per attempt: guard on the fresh doc, then `store.closeRound` for that doc's `round.index`, then the swap of `skipRound`'s doc. The next prompt is read from the store like `advancedDoc` does (a missing prompt is `internal`), only when `round.index` is not the last prompt (on the last prompt no prompt is read, so a skip there ends the game instead of failing `internal`), and the next round's players are `listPlayers` minus the fresh doc's `removedPlayerIds`. No reveal is written and no drinks are added.
  - `endGameEarly` guard: `req.from.phase` equals the doc's phase and `req.from.roundIndex` equals `round.index`, else `stale_state` (a lobby or ended doc never matches). From `answering`: guard, `closeRound`, then the swap of `endEarly`, no drinks. From `revealed`, including the last prompt's reveal: in one swap, `lockDrinks(doc, applyReview(raw, doc.review ?? null, roomId))` with `raw` from `getReveal(round.index)` (missing is `internal`) computed from the doc of the current attempt, then `endEarly`; `review` is kept so the ended view shows the reviewed reveal.
  - `closeRound` is never called when the guard fails, so a stale request cannot close a round it does not own.
  - `revealInput` returns null for a discarded `ended` doc without reading the store, and `buildView` passes no reveal for it; the view reads no answers either (`answeringInput` already returns null outside `answering`). A discarded round that a concurrent `finalizeRound` had already `putReveal`'d is never shown: the stored reveal is ignored. Every other `revealed`/`ended` view is unchanged, including `internal` for a missing reveal.
- `src/app/api/rooms/[roomId]/skip/route.ts` and `src/app/api/rooms/[roomId]/end/route.ts` (new): `POST`, each a copy of the advance route: body parsed by its schema through `parseBody`, `parseAuthHeader`, `skipPrompt` / `endGameEarly`, `200` with the host's `RoomView`, `Cache-Control: no-store` via `jsonResponse`, errors through `errorResponse`.
- `src/lib/client/api.ts`: `skipPrompt(roomId, session, req)` and `endGame(roomId, session, req)` returning `ApiResult<RoomView>`, `POST` to the room's `skip` and `end` paths through the shared `request` helper, like `advanceRoom`.
- Existing tests that depend on the change (rule, not a closed list):
  - `api.test.ts`: where a table iterates every host or authenticated route (the `validBodies` rows for the 503, the validate-before-store and the 500 cases), it gets a `skip` row and an `end` row with a valid and an invalid body; the `Route` type and route map there gain both.
  - Tests that pin the whole set of error codes or schema exports are unaffected: this ticket adds no error code, and no test pins the key set of the schemas module or the `api.ts` exports (searched).
  - `rules.test.ts` "no reveal in ended" and `service.test.ts` "ended with no stored reveal gives internal" stay as they are: they cover an `ended` room that is not discarded. The `startRound` table row "the next index from answering" keeps its assertion.
  - Any other test keeps its expected values; the searches found no test that builds a discarded round or pins `RoundState`'s key set.
- Docs and comments: `README.md` and `AGENTS.md` have no text on skipping, ending or the endpoints (searched); the doc comments named above under `types.ts` are the statements that become untrue. The state-dir CONTEXT.md update is in On merge.

**Out of scope:** the Skip and End buttons, confirmations, and rendering the discarded ended screen or the summary (UI); `removePlayer`, `lockDrinks`, `applyReview`, `reviewRound` and the review route (earlier tickets); any `RoomStore` change; revealing or counting the answers given so far when a round is discarded (design Default: discard, no drinks); skipping from `revealed` (Next does that).

## Diagrams

Changes a swap-guarded state machine path and an order of operations (close, then swap), grouped into read, act, record:

```mermaid
flowchart TD
  subgraph skip["skipPrompt (host)"]
    S1[read: authenticate, host check, finalizeRound] --> S2{fresh doc: phase answering and roundIndex = round.index}
    S2 -- no, incl. finalize revealed it --> SE[stale_state]
    S2 -- yes --> S3[act: closeRound for round.index, idempotent]
    S3 --> S4{last prompt?}
    S4 -- no --> S5[act: skipRound next round, non-removed players, review null]
    S4 -- yes --> S6[act: ended, round.discarded]
    S5 --> S7[record: swap, version+1; no reveal, no drinks]
    S6 --> S7
    S7 -- lost, attempts left --> S2
    S7 -- lost, none left --> SE
  end
  subgraph end["endGameEarly (host)"]
    E1[read: authenticate, host check, finalizeRound] --> E2{fresh doc matches from.phase and roundIndex}
    E2 -- no --> EE[stale_state]
    E2 -- answering --> E3[act: closeRound, endEarly with discarded]
    E2 -- revealed --> E4[read: raw reveal, act: applyReview, lockDrinks, endEarly, review kept]
    E3 --> E5[record: one swap, version+1]
    E4 --> E5
    E5 -- lost --> E2
  end
```

```mermaid
stateDiagram-v2
  answering --> answering: skip, not the last prompt (round closed first, no drinks)
  answering --> ended: skip on the last prompt, or end from answering (round.discarded, no reveal, no drinks)
  revealed --> ended: end from revealed (drinks locked, review kept)
```

## Acceptance criteria

- [ ] `skipPrompt` as the host in `answering` for `round.index` starts the next round in the same swap: the stored `version` goes up by one, the new round has the next prompt and `round.playerIds` equal to `listPlayers` minus `removedPlayerIds` in join order, `review` is null, `drinks` are unchanged, no reveal is stored for the skipped round, and the host's returned view is `answering` for the new index. A test fails if a removed player is in the new round or if drinks change.
- [ ] `skipPrompt` closes the skipped round: after the call, an answer submitted for the skipped round's index gets `round_closed`, and a test with a store that records calls fails if `closeRound` runs after the swap rather than before it (the order the swap and the close happen in is asserted, not only that both happened).
- [ ] `skipPrompt` on the last prompt ends the game: phase `ended`, `round.discarded` set, no reveal stored, drinks unchanged, and a following `getRoomView` for the host and for a player returns the discarded view. A skip on a non-last prompt does not set `discarded`. The next prompt is not read on the last prompt: a store with no prompt at the next index still ends the game and does not throw `internal` (respec 1).
- [ ] `skipPrompt` outside `answering` (`lobby`, `revealed`, `ended`) and with a `roundIndex` other than `round.index` throws `stale_state` and writes nothing: stored doc and `version` unchanged and `closeRound` not called (a test fails if a stale skip closes a round). A player token throws `not_host`. When the round is due and `finalizeRound` reveals it first (all players answered, or the deadline plus grace passed), the skip throws `stale_state` and the room stays `revealed` with its reveal.
- [ ] `endGameEarly` from `answering` (`from: { phase: "answering", roundIndex }` matching the doc) closes the round and swaps to `ended` with `round.discarded` set, `review` and `drinks` untouched, no reveal stored, and drinks not added for that round; the same call as a player throws `not_host`.
- [ ] `endGameEarly` from `revealed` (matching `roundIndex`, on a non-last and on the last prompt's reveal) locks the drinks of the reviewed reveal and ends the game in one swap, keeps `review`, and does not set `discarded`: the ended view's `reveal` is the reviewed reveal (a rejected entry still rejected, a merged cluster still merged) and each `players[i].drinks` equals the player's prior locked drinks plus the per-player round drinks of the reviewed reveal, equal for the host and a player (respec 1). The test sets up a rejected entry and a merged cluster so that this differs from the raw reveal's sums, and computes the expected values from those inputs. A test fails if drinks are computed from the raw reveal, added twice (in the lock and again in the view), or not added.
- [ ] `endGameEarly` with a `from` that does not match the doc (wrong phase, wrong `roundIndex`, the room already `ended`, `lobby`) throws `stale_state` and writes nothing, with `closeRound` not called; an `EndRequestSchema` body with `from.phase` `lobby` or `ended` fails validation (`invalid_request` at the route, before the store is touched).
- [ ] A removed player's round drinks are never locked by `endGameEarly` from `revealed`: with a player removed during `revealed`, their id is absent from `doc.drinks` after the end, and the other players' drinks are unaffected.
- [ ] The discarded ended view: `phase` is `ended`, `reveal` is null, `round` keeps `index`, `prompt`, `deadline` and `playerIds` and has `answeredPlayerIds` `[]` and `myAnswer` null for the host and for every player, including a player who had submitted an answer before the end. The serialized view contains none of the round's submitted answer texts, and a test with a store that records calls fails if the view reads the answers hash or the stored reveal (`listAnswers`, `getReveal` not called), including when a reveal for that round was stored by a finalize that raced the end.
- [ ] `buildRoomView` unit rows: a discarded `ended` doc with no reveal and no answering input builds the view above; a discarded `ended` doc given a reveal throws; an `ended` doc that is not discarded with no reveal still throws "needs its reveal" and one with a reveal is unchanged; a `revealed` doc with no reveal still throws. A test fails if `discarded` is ignored (the view of a discarded round shows `answeredPlayerIds` from a reveal) or if the no-reveal case is accepted for a non-discarded `ended` doc.
- [ ] Concurrency: a store whose first `swapRoom` loses to another write makes each operation re-read the doc and re-check the guard (a guard that became false between attempts, such as the room already ended or already on the next round, throws `stale_state` on the retry and writes nothing more); a store whose `swapRoom` always loses makes `skipPrompt` and `endGameEarly` throw `stale_state` after `SWAP_ATTEMPTS` tries. An end from `revealed` whose swap is lost and retried locks the round's drinks once, and a review edit that lands before the swap is counted while one after it gets `stale_state`.
- [ ] (respec 1) Lost swaps after the close leave a recoverable room: for `skipPrompt` and for `endGameEarly` from `answering`, when `closeRound` ran and every swap in `SWAP_ATTEMPTS` is lost (for example a concurrent write that keeps the room `answering` but bumps `version`), the call throws `stale_state`, the stored doc and `version` are those of the concurrent write with nothing of the operation written, and the round is closed (an answer for it gets `round_closed`). A retried call against a store that now swaps succeeds, because `closeRound` is idempotent and the guard still holds. A test fails if the retry is refused or if the doc was partly written.
- [ ] A skip or end racing a finalize that has already stored the reveal but lost its `markRevealed` swap: the room ends up as the skip or end left it (next round, or `ended` with `discarded`), the stored reveal is never in any view, and no drinks come from it.
- [ ] A `RoomDoc` stored without `review`, `drinks` and `removedPlayerIds` (a pre-change doc) works for skip, for end from `answering`, and for end from `revealed`.
- [ ] `POST /api/rooms/[roomId]/skip` and `POST /api/rooms/[roomId]/end` each return `200` with the host's `RoomView` and `Cache-Control: no-store` on success; map `not_host` to 403, `stale_state` to 409, a body that fails the schema to `invalid_request` before the store is touched, a missing or wrong token to `unauthorized`, a removed player's token to `player_removed` and a bad or unknown room id to `room_not_found`; every error response also has `Cache-Control: no-store`. (`api.test.ts`)
- [ ] The client `skipPrompt` and `endGame` send `POST` to the skip and end paths with the Bearer header of the given session and the request body, and return the parsed `RoomView` on success and the typed error on failure. (`api.test.ts` under `src/lib/client`)
- [ ] No view of `answering` or of a discarded round shows an answer, and the views of `revealed` and non-discarded `ended` are unchanged: existing assertions of "No answer shown before the reveal" and "Prompts stay hidden until played" (including the leak test over the prompt list and accepted answers) keep passing.
- [ ] Pre-existing tests keep their assertions apart from the edits the Scope rule lists (the `skip` and `end` route rows); `advanceRoom`'s accepted transitions, `startRound`'s rejected transitions, matching and the stored raw reveal are unchanged.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Underspecified: two doc comments that become untrue (`ViewInput.reveal`, the `RoomView` body comment), the source of the expected drinks in the end-from-revealed criterion, the room state after a lost swap following the close, and that the next prompt is not read on the last prompt.
- Changed: Scope names both comments and the prompt-read rule; the drinks criterion states the rule; a recoverability criterion and a last-prompt case were added.
- Branch work: none existed yet; nothing to preserve.

## Rework 1 - 2026-11-26 (review)

Findings (review report reports/SCH-029-review-6.md; branch tip a79a615b095562a9592ae17dc8e0df2a259a6563 failed review):
- src/lib/game/service.test.ts:2531 (test): the guard re-check rows ("... gives stale_state and writes nothing more") assert nothing about the stored doc after the retry; break v12 (guard moved after the swap) passes them.
- :2263 (test): test name claims "no review" but nothing asserts it.
- :2394 (test): name claims "keeping review" but before.review is already null.
- :2236 (test): expectDiscardedViews comment says "Ann having answered", false for two callers.

Required fixes:
- [x] At :2531 snapshot the stored doc inside the hook after `between` runs, assert it is unchanged after the op, for the skip and end "already on the next round" rows; confirm break v12 fails them and record it.
- [x] Rename :2263 to "starts the next round in one swap with the non-removed players, the drinks kept, and no reveal".
- [x] Rename :2394 to "closes the round, then ends with it discarded, keeping the drinks and storing no reveal".
- [x] Fix the expectDiscardedViews comment at :2236 to be true for all four callers (see the review report for the replacement text).
