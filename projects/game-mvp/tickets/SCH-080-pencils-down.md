# SCH-080: Host ends an answering round early with "Pencils down"

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M7
- **Priority**: high
- **Risk**: high
- **Invariants**: No answer shown before the reveal (the host control sits in `src/components/**` and the reveal it triggers is the normal one); One server-side matching function (reveal still built by `computeReveal`); Room password gates the room (new route authenticates like every room route); Prompts stay hidden until played (the new view payload is the existing `RoomView`)
- **Unverified assumptions**: the in-memory and Redis `RoomStore` `closeRound` makes a later `submitAnswer` for that round return `round_closed`, and `putReveal` keeps the first reveal written (both are already relied on by the timer path and are exercised by the existing store contract suite); none other
- **LOC estimate**: 90 (service `endRound` plus the forced-finalize option ~45, `EndRoundRequestSchema` ~4, route ~20, client wrapper ~6, one `ConfirmAction` in `HostControls` ~12; tests excluded)
- **Depends on**: none
- **On merge**: CONTEXT.md Key surfaces: add `POST /api/rooms/[roomId]/end-round` (`endRound`, `EndRoundRequestSchema`) next to the skip and end entries, add `endRound` to the service function list, and add the M7 design row to Design docs
- **Source**: M7 criteria M7.1, M7.2, M7.3; `design/M7.md`; `plans/M7.md` outline A

## Context

Today an answering round reveals only when everyone answered or the timer plus grace passes (`shouldCloseRound` in `src/lib/game/rules.ts`, applied by `finalizeRound` in `src/lib/game/service.ts`), so a table waiting on one slow phone cannot move on. The host gets a "Pencils down" action that runs the same close-then-reveal path with the due check skipped; players with no stored answer get the existing no-answer entry and are schooled. The risk is the phase machine: a new `answering` to `revealed` transition that must converge with timer, all-answered, skip, end, and remove writes under compare-and-swap.

## Scope

- `src/lib/game/schemas.ts`: add `EndRoundRequestSchema` (`roundIndex`, integer, at least 0, same shape as `SkipRequestSchema`, its own name) and `type EndRoundRequest`. Flat, 1 field, so no further schema work.
- `src/lib/game/service.ts`:
  - `finalizeRound` gains an options argument with `force` (default off). Every existing caller (`getRoomView`, `submitAnswer`, `removePlayer`, `skipPrompt`, `endGameEarly`) keeps its behavior with no argument. With force on, the `roundIsDue` check is skipped on every attempt, but only while the re-read doc is still `answering` at the round index `endRound` was asked for (`req.roundIndex`), not the re-read doc's own index. Whether the index travels in the options object or the loop lives in `endRound` is the implementer's call (design "Left to tickets").
  - New exported `endRound(deps, rawRoomId, auth, req)` returning `Promise<RoomView>`. Order: `authenticate`; viewer not host throws `not_host` ("Only the host can end the round.") with no write; run `finalizeRound` without force first (a round already due reveals by the normal path); then, on the resulting doc: `answering` at `req.roundIndex` runs the forced finalize (`closeRound`, `storeReveal`, `markRevealed` swap) and returns `buildView` with the reveal; `revealed` at `req.roundIndex` writes nothing and returns the current view with 200; any other phase or index (lobby, ended, a later or earlier round) throws `stale_state`; after `SWAP_ATTEMPTS` lost swaps it throws `stale_state` and the round stays closed and `answering` (same accepted state as `skipPrompt`; a retry or the timer finishes it).
- New `src/app/api/rooms/[roomId]/end-round/route.ts`: `POST`, a copy of `skip/route.ts` using `EndRoundRequestSchema` and `endRound`. No new error code; no new module, so `SERVER_ONLY_MODULES` is unchanged.
- `src/lib/client/api.ts`: `endRound(roomId, session, req)` returning `Promise<ApiResult<RoomView>>` on `roomPath(roomId, "end-round")`.
- `src/components/room/host-controls.tsx`: while `answering` for the host, between Skip prompt and End game, a `ConfirmAction` with label "Pencils down", confirmLabel "Yes, pencils down", cancelLabel "Never mind", no `question` (as End game's confirm), `disabled={busy}`, whose confirm runs `send(() => endRound(roomId, session, { roundIndex }))` with `roundIndex` the same `skipIndex` value Skip prompt uses (from `view.round.index`). Not shown to players or in `revealed`, `lobby`, `ended`. Success, `stale_state`, and other-error handling are `send`'s existing behavior. Each `ConfirmAction` keeps its own open state, so the Pencils down and End game confirmations can be open at once (precedent: `e2e/confirm-action-focus.spec.ts`); a test that opens both scopes its "Never mind" locator.
- Settled answers, so nobody re-raises them:
  - A player whose submit returned a typo suggestion or the unlisted warning and who never confirmed has no stored answer, so is schooled. That is correct, not a bug.
  - A failed Skip can leave a round closed but still `answering`; Pencils down reveals it with the answers stored before the close. No special case.
  - A removal landing between the forced finalize's `putReveal` and its swap leaves a stored reveal holding the removed player. This is the residual window the timer path already accepts: `lockDrinks` skips removed players and the view builder filters them out. No code or test for it.
  - No rules change: `storeReveal` and `computeReveal` already give a no-answer entry to every `round.playerIds` member without a stored answer.
- Existing tests and docs the change makes untrue (searched source, e2e, the top-level readme, docs, and the How to play component): no readme, docs, or How to play text describes when a round ends or lists host buttons, so none changes. Tests pinning the host's button list in `answering` take the new list (Skip prompt, Pencils down, End game), for example the "buttons in answering" rows in `src/components/room/host-controls.test.tsx` and the host-viewer button list in `src/components/room/round-view.test.tsx`; any other test keeps its expectation. `src/app/api/rooms/api.test.ts` gets `end-round` in its `Route` union and route map, the bad-body rows, and the auth rows next to `skip`; `src/lib/client/api.test.ts` gets a row in its `calls` table; `src/lib/game/schemas.test.ts` gets a table beside `SkipRequestSchema`. The implementer lists every test edited.
- New tests: rows in `src/lib/game/service.test.ts` (reuse `setup`, `reviewRoom`-style helpers and the interleaved swap hook the skip and end tests use), `host-controls.test.tsx` (mirror the End game confirm cases), and new `e2e/end-round.spec.ts` using `e2e/helpers.ts` (`startRound`, `bearer`, `joinPlayer`).

**Out of scope:** a minimum time before Pencils down; reusing `advance` with a new `from` phase; a softer no-answer rule for host-ended rounds; "end when N answered"; readme or How to play changes; the real-phone evidence for M7.4 (human action).

## Diagrams

```mermaid
stateDiagram-v2
    [*] --> answering
    answering --> revealed: timer, all answered, or endRound (force, same roundIndex)
    answering --> answering: skip (next round index) or lost swaps (round closed, stale_state)
    answering --> ended: end
    revealed --> revealed: endRound repeat (no write, 200)
```

```mermaid
flowchart LR
    Host["HostControls (Pencils down)"] -->|"POST end-round, roundIndex"| Route["end-round route"]
    Route -->|"endRound(auth, req)"| Svc["service.endRound"]
    Svc -->|"1. finalizeRound (not forced)"| Store["RoomStore"]
    Svc -->|"2. forced finalize: closeRound, putReveal, swapRoom"| Store
    Store -->|"doc, reveal"| Svc
    Svc -->|"RoomView"| Host
    Players["other phones: 2 s poll"] -->|"getRoomView"| Store
```

## Acceptance criteria

- [ ] A host call to `endRound` on an `answering` round that is not due moves the room to `revealed` with a reveal; a player with no stored answer appears with no answer, is schooled, and counts one drink once drinks lock; a player who answered is revealed with their answer. Unit test in `service.test.ts`; base has no `endRound`.
- [ ] A round already due (everyone answered, or past the deadline plus grace) is revealed by the non-forced path first, and `endRound` then returns the revealed view without a second write. Unit test counts swaps.
- [ ] A non-host caller (player, or a bad host token via `authenticate`) gets `not_host` or the auth error and nothing is written. Unit test asserts the store snapshot is unchanged.
- [ ] A second `endRound` at the same index (double tap, another host tab, timer or all-answered won the race) returns 200 with the current revealed view and performs no swap. Unit test asserts the swap count did not change.
- [ ] `endRound` in `lobby`, in `ended`, with `roundIndex` of a later round, and with `roundIndex` of an earlier round each throw `stale_state` and write nothing. A table test, one row per case.
- [ ] After `endRound`, a player's `submitAnswer` for that round gets `round_closed` and the stored answers do not change. Unit test.
- [ ] An answer stored before `closeRound` is in the reveal `endRound` produces. Unit test with the concurrent submit landing before the close.
- [ ] After `SWAP_ATTEMPTS` lost swaps, `endRound` throws `stale_state`, exactly `SWAP_ATTEMPTS` swaps were tried, the round is closed (a submit gets `round_closed`) and the doc is still `answering`; a retry once swaps succeed reveals it. Unit test.
- [ ] Force is bound to the requested index: when a skip lands between forced attempts (the doc moves from `answering` i to `answering` i+1), `endRound` for i throws `stale_state` and round i+1 is still `answering` with no stored reveal. Unit test with a swap stub that lets a skip land between attempts; it fails if the forced check uses the re-read doc's index. Mutation: forcing on the re-read doc's index must fail this test.
- [ ] Existing callers of `finalizeRound` are unchanged: every pre-existing service test passes without an edited assertion, and a due check still gates `getRoomView` (a not-due round is not revealed by a state read). Existing suite, plus one unit case that a read does not reveal a not-due round.
- [ ] `POST /api/rooms/[roomId]/end-round` returns 200 with the `RoomView` for the host, validates the body with `EndRoundRequestSchema` (non-JSON, empty body, negative or non-integer `roundIndex` give `invalid_request`), requires the Bearer header like every room route (missing and wrong-room credentials give the same codes as `skip`), and returns `not_host` 403 and `stale_state` 409 through `errorResponse`. Rows in `api.test.ts`.
- [ ] `EndRoundRequestSchema` accepts a non-negative integer `roundIndex` and rejects negative, fractional, string, and missing values. Table in `schemas.test.ts`.
- [ ] Client `endRound` posts to the end-round path with the Bearer header and the body, and returns the `ApiResult`. Row in the `calls` table in `client/api.test.ts`.
- [ ] For the host in `answering` the buttons are Skip prompt, Pencils down, End game in that order, for every prompt including the last; players never see Pencils down; it is absent in `revealed`, `lobby`, and `ended`. Rows in `host-controls.test.tsx`.
- [ ] Tapping Pencils down opens a confirm showing "Yes, pencils down" and "Never mind"; no request is sent until the confirm; confirming sends `endRound` with the round's index and applies the returned view; Escape cancels and returns focus to the Pencils down trigger; while the request is in flight Skip prompt, Pencils down, and End game are all disabled; `stale_state` refreshes; another error shows in the `role="alert"` line. Component tests mirroring the End game confirm cases.
- [ ] With the Pencils down confirmation open, opening End game's confirmation leaves the first open, and the test scopes each "Never mind". Component or acceptance test.
- [ ] Acceptance spec `e2e/end-round.spec.ts`: with host and two players, one player answers, the host taps Pencils down then "Yes, pencils down", the round screen swaps to the reveal on the host phone and the silent player is marked no answer (schooled) there; the silent player's phone reaches the reveal on its next poll; a submit by the silent player after the reveal is refused with `round_closed`. API case: end-round by the host reveals, by a player is 403 `not_host`.
- [ ] Lint, typecheck, build, and unit suite pass; `SERVER_ONLY_MODULES` is unchanged.
- [ ] No INVARIANTS.md regressions

## Open questions

none
