# SCH-038 review 3

Verdict: APPROVE. Branch sch-038-shared-room-view-fixture-in-component-tests, tip 0ddf19a, base origin/main.

## Blocking findings
None.

## Acceptance criteria
1. Pass. The diff touches only imports and view/player setup. No assertion or test name changed. `npm run lint`, `npm run typecheck` and `npx vitest run src/components/room` (10 files, 212 tests) pass in the scratch. The implementer reports a full `npm test` pass; I did not re-run it.
2. Pass. All three files build each `RoomView` through `makeRoomView` and import `ROOM_ID` from `./room-view-fixture`. No local `ROOM_ID` declaration or `RoomView` literal remains. The remaining object literals are `PlayerView` entries and the `round` object, which are not `RoomView` literals.
3. Pass. `roomId`, `timerSeconds` and `reveal` come from the fixture defaults in round-view and host-controls. reveal-view no longer restates `serverNow` or `timerSeconds`, but it still passes `reveal` because its value differs. round-view passes `serverNow: NOW` because the test depends on it.
4. Pass. These values are passed explicitly:
   - `promptCount: 5` in all three files (the fixture default is 3).
   - round-view's four players with the old names.
   - reveal-view's players from `entries`.
   - host-controls' names as "Player N" (`Player ${i + 1}`), with ids matching the fixture's `player000000` format, which is the old one.
   - The fixture default `viewer` is overridden everywhere.
5. Pass. The change is test-only and the fixture is unchanged. The invariants are not affected.

The ticket's rule for existing tests allows setup and import edits. The implementer made no other edits.

## Non-blocking notes
- The default `serverNow` in reveal-view equals the old literal, so dropping it keeps the test's meaning.
- Lint and typecheck were clean. No bot is configured (REPO.md has no `reviewBot`).
- No mutation record is needed: the ticket is a Chore and adds no tests.

## Coverage
Reviewed the full diff of the three test files and the fixture. I did not run the UI inspection (no UI change). The scratch checkout is removed after this report is written.
