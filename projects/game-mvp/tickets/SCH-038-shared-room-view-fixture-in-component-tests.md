# SCH-038: Build the round, reveal and host-controls test views from the shared room-view fixture

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: No answer shown before the reveal; One server-side matching function; Prompts stay hidden until played (test-only, adjacent by path)
- **Unverified assumptions**: none
- **LOC estimate**: 60 (test-only: the three local `makeView`/`players` builders and `ROOM_ID` constants become thin wrappers over `makeRoomView`; no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG item "round-view.test.tsx, reveal-view.test.tsx and host-controls.test.tsx define their own ROOM_ID and makeView"; projects/game-mvp/retros/20261126.md pattern D (5 reworks for copied test setup)

## Context

Six sibling component tests already import `ROOM_ID`, `makePlayers` and `makeRoomView` from `src/components/room/room-view-fixture.ts`, but `round-view.test.tsx`, `reveal-view.test.tsx` and `host-controls.test.tsx` each still declare their own `ROOM_ID = "k3m7pq2xya"` and a full `RoomView` literal in a local `makeView`. A change to `RoomView` then has to be copied into each, which caused five reworks. This ticket changes no behavior the owner sees.

## Scope

Test-only change in `src/components/room/`:

- `round-view.test.tsx`: drop the local `ROOM_ID`; import it from `./room-view-fixture`. Rebuild the local `makeView` (keep the name and call signature so call sites stay) on `makeRoomView`, passing only what this test varies (viewer, its four named players via the fixture's player type, phase `answering`, the `round` object, `promptCount`, `serverNow`/`NOW` where the test depends on it). Fields the fixture already defaults (`roomId`, `timerSeconds`, `reveal`) are not restated unless the test's value differs.
- `reveal-view.test.tsx`: same for its `makeView(phase, viewer, entries, roundIndex)`; drop local `ROOM_ID`.
- `host-controls.test.tsx`: same for its `makeView(phase, index, opts)`; replace the local `players(count)` helper with `makePlayers` from the fixture (names may change to the fixture's, provided no assertion reads a player name); drop local `ROOM_ID`.
- The fixture `room-view-fixture.ts` may gain a helper or defaults only if two or more of the three files need the same addition; do not change a default another test depends on (`lobby-view`, `player-list`, `room-rejoin`, `room-screen`, `summary-view`, `join-form` import it).
- Where a test depends on a value the fixture defaults differently (for example `promptCount`, `serverNow`, player count, player names), the local wrapper passes the old value explicitly so the test's meaning is unchanged.
- No doc or comment names these local builders (searched `docs/`, `README.md`, `AGENTS.md`, CONTEXT.md); none to update.

**Out of scope:** any assertion change; production code; the other component tests; test restructuring beyond the view builders; the `ROOM_ID` copies in `src/app/api/rooms/api.test.ts` and `src/lib/game/*.test.ts` (different layer, no `RoomView`).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Pre-existing tests in the three files keep their assertions and test names; the only edits are to view/player setup and imports, and `npm test`, `npm run lint` and `npm run typecheck` pass.
- [ ] Each of the three files builds every `RoomView` it uses through `makeRoomView` from `./room-view-fixture`, and gets its room id from the fixture's `ROOM_ID`; a leftover local `ROOM_ID` declaration or a full `RoomView` object literal in these files is a failure (checked by review reading the diff, since the typecheck cannot prove it).
- [ ] Changing a default in `makeRoomView` (for example `timerSeconds`) reaches the views in all three files unless the test overrides it for a reason its setup states.
- [ ] No test's meaning changes: where a test relied on a value the fixture defaults differently, the wrapper passes the old value explicitly.
- [ ] No INVARIANTS.md regressions

## Open questions

none
