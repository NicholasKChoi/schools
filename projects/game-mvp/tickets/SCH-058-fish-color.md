# SCH-058: Assign each player a fish color at join and copy it into the room view

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M5
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played (their `Paths:` match `src/**`; the change adds one index field to the player entries and reads no answer, prompt, or password)
- **Unverified assumptions**: `RoomStore.addPlayer` stores the whole `PlayerRecord` and `listPlayers` returns it unchanged, so an added optional `color` survives the Redis path (`JSON.stringify` in, `parseStored` out); the in-memory and contract tests cover only the fake
- **LOC estimate**: ~46 (`fish-color.ts` ~35, `service.ts` ~5, `rules.ts` ~3, `types.ts` 2, `room-view-fixture.ts` 1)
- **Depends on**: none
- **On merge**: none
- **Source**: outline B of `plans/M5.md`; design `design/M5.md` Contracts "Fish color" and Behavior rules "join color", "view color"

## Context

M5 draws every player as a fish in a color that must not change during the game. The server assigns the color at join (count of player records mod 5) and copies it into `PlayerView.color`, so later screen tickets read it with `playerColor`. This ticket changes no rendering: no component reads `color` yet.

The type is Feature, not the launch Chore: the ticket edits the expected values of pre-existing assertions (every `toEqual` of `players`) and adds server behavior (join assigns a color), which a Chore may not do.

## Scope

- New `src/lib/game/fish-color.ts`, client-safe (no `server-only`, no `node:*`, no `"use client"`; `eslint.config.mjs` enforces this per file, so it takes no marker). It exports the design's contract names exactly: `FISH_COLORS` (5), `FishColor` (0 to 4), `nextFishColor` (count mod `FISH_COLORS`), `fallbackFishColor` (stable string hash of the player id, mod `FISH_COLORS`), `fishColorVar` (`"var(--f1)"` to `"var(--f5)"`), and `playerColor(players, playerId)` (the matching `PlayerView.color`, else `fallbackFishColor`). The hash is the implementer's choice if it is stable and spreads over all five values.
- `src/lib/game/types.ts`: `PlayerRecord.color?: FishColor` (optional; records stored before the deploy have none) and `PlayerView.color: FishColor` (required).
- `src/lib/game/service.ts` `joinRoom`: it loads only the `RoomDoc`, so it reads the room's records with `deps.store.listPlayers` once, before the `addPlayer` retry loop, and sets `record.color` to `nextFishColor(<number of records, removed players included>)`. A removed player's record stays in the store, so its slot is never reused. Two joins at once may get the same color; that is allowed.
- `src/lib/game/rules.ts` `buildRoomView`: each `PlayerView` gets `color` from `record.color` when present, else `fallbackFishColor(record.playerId)`.
- `src/components/room/room-view-fixture.ts` `makePlayers`: fills `color` as `index % 5`.
- Existing tests: every `PlayerView` literal gets `color`, and every test that compares `players` of a view with `toEqual` (or pins a player entry's key set) expects it. A test of the changed behavior gets the new expected value; a test unrelated to color keeps its other expectations. The rule also covers every test that compares a stored `PlayerRecord` written by `joinRoom` with `toEqual` (respec 1): it expects the color assigned at join, 0 for the first player. Examples found by search: `rules.test.ts` (the `playersIn` rows of the view-secrets test and the lock-drinks rows), `service.test.ts` (the lobby view `players`, and the join test that compares the stored record list from `env.inner.listPlayers` with `toEqual`, which expects `color: 0` for the first player), `round-view.test.tsx` (the `players` array), `reveal-view.test.tsx` (the `players` built from entries). The implementer lists every test it edits.
- No doc changes: no README or doc names `PlayerView` or its fields (searched `README.md` and `docs/`).

**Out of scope:** any component reading or rendering `color`; the `--f1` to `--f5` CSS tokens (another ticket defines them); `Fish` components; changing the `RoomStore` interface or the join request and response shapes.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `nextFishColor` maps a count to the count modulo five: counts 0, 4, and 5 give 0, 4, and 0, and a count past a multiple of five (such as 7) wraps; a test fails if the modulus is dropped or is not `FISH_COLORS`.
- [ ] `fallbackFishColor` returns the same value for the same id on every call, always in 0 to 4, and over a fixed list of distinct ids produces all five values (a constant hash fails).
- [ ] `fishColorVar` maps colors 0 to 4 to `var(--f1)` to `var(--f5)`.
- [ ] `playerColor` returns the matching entry's `color` when the id is in the list (a `color` that differs from `fallbackFishColor` for that id proves the entry wins), and `fallbackFishColor` for an id not in the list.
- [ ] Joining a room in sequence assigns colors 0, 1, 2 to the first three players; the sixth record in a room of five gets 0. (respec 1) The stored `PlayerRecord` written by the first join carries `color` 0, asserted by the existing join test's `toEqual` on the stored list.
- [ ] A removed player's slot is not reused: after joining three players and removing the second, the next join gets color 3, not 1. A test fails if the count excludes removed records.
- [ ] A player's color is unchanged across later views: the state read after more players join, and after a removal, shows the same `color` for that player.
- [ ] A room whose stored player records have no `color` (set up directly in the store) yields views whose players carry `fallbackFishColor(playerId)`; a record with a `color` yields that stored value, not the fallback.
- [ ] Every player in a room view served through the state route carries a numeric `color` in 0 to 4 (API test over the real handlers), and the view's top-level key set and the secrets check in `rules.test.ts` still pass unchanged.
- [ ] `makePlayers` yields `color` as the index mod 5 for lists longer than five names.
- [ ] `npm run lint`, `npm run typecheck`, and `npm test` pass; leaving a `PlayerView` literal without `color` is a type error.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-29

- Underspecified: the Existing tests rule covered only tests of a view's `players`, not the `service.test.ts` join test that `toEqual`s the stored `PlayerRecord` list, which `joinRoom` now adds `color` to.
- Changed: Scope's Existing tests rule extends to stored records written by `joinRoom` (first player expects `color: 0`); one criterion tagged `(respec 1)`. Searched tests for other stored-record comparisons: none found.
- Standing: no branch work existed for this ticket.

## Rework 1 - 2026-11-29 (review)

Source: reports/SCH-058-review-6.md; review bounced tip d9240d22a14b002491f42dff0ee1ee6496c7e663. No scope or criteria change; the fixes tighten tests and lint config.

### Findings

- `src/lib/game/fish-color.test.ts:65`: the "id not in the list" case uses `ids[1]`, whose fallback equals the list entry's color, so a `playerColor` ignoring the id passes.
- `src/lib/game/service.test.ts:301`: `stored` is built from `"aaaaaaaaaaaa"` but sits on the `"bbbbbbbbbbbb"` record; the test passes only by hash coincidence.
- `eslint.config.mjs:13`: `src/lib/game/fish-color.ts` is missing from the shared-module `files` list.

### Required fixes

- [x] src/lib/game/fish-color.test.ts:65 - Use `ids[3]` as the id not in the list. Assert `expect(fallbackFishColor(ids[3])).not.toBe(other)` first, then `expect(playerColor(players, ids[3])).toBe(fallbackFishColor(ids[3]))`. Record the break `players.find(() => true)` at fish-color.ts:28 failing at the new assertion.
- [x] src/lib/game/service.test.ts:301 - Build `stored` from the record it sits on, `((fallbackFishColor("bbbbbbbbbbbb") + 1) % 5) as FishColor`. Add `expect(fallbackFishColor("aaaaaaaaaaaa")).not.toBe(0);` before the final `toEqual`. Record the breaks `p.color ?? 0` and stored color dropped at rules.ts:306.
- [x] eslint.config.mjs:13 - Add `"src/lib/game/fish-color.ts",` to the shared-module `files` list and re-run `npm run lint`.
