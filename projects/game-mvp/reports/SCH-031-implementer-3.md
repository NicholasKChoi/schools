# SCH-031 implementer report 3

Ticket: SCH-031. Branch: sch-031-rejoin-proof. Tip: 86102eac2d6b6366368f32b4d720c3e175983086 (base origin/main 4267149, SCH-027 already in base).
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-031-rejoin-proof

## Files touched
- src/components/room/room-rejoin.test.tsx (new): real RoomScreen, real saveSession/loadSession (jsdom localStorage), real useRoomState; only `fetchRoomState` faked (partial mock of `@/lib/client/api` via importOriginal).
- src/lib/game/service.test.ts: appended `describe("a fresh request with the same session")`.
No production file changed.

## Tests
- Full `npm test`: 35 files, 1031 passed, 58 skipped (pre-existing skips), 0 failed. New: 4 component tests, 5 service tests (all pass).
- Component (one table, 4 rows: player answering/no answer, player answering/answered, player revealed, host revealed): with nothing stored the join form ("Room password") shows and `fetchRoomState` is not called; then `saveSession`, render, and again after unmount + fresh render: fetch called with (ROOM_ID, stored session), no password field, phase content shows (answer form; "Your answer: ..." and no form; reveal heading, answer and "Waiting for the host"; host "Next prompt" button).
- Service: `it.each` answering/revealed/ended: for host and 4 players (Ann, Bob, Cy, Late), the first read and a read with fresh GameDeps (`{store: env.inner, now}`) over the same Session give equal viewer/players(with drinks)/phase/round/reveal; drinks pinned to expected tallies (answering 1,1,0,0; revealed 2,1,0,1; ended 2,1,0,1), asserted non-uniform and some non-zero first. Second `it.each` revealed/ended: stored `version` and `drinks` unchanged across all reads (locked tally pinned: revealed 1,1,0,0, ended 2,1,0,1).
- No acceptance spec added (acceptanceHarness empty).
- Pre-existing tests edited: none.

## Doc claims
None added. No comments in the new component test; service test has one JSDoc on `roomAt` ("Ann and Bob say pizza and Cy tacos in round 0; round 1 has Ann and Late saying mango, Bob kiwi, Cy fig."), true per `roomAt`.

## Mutation checks
Run in scratch `mutate-sch-031` (provisioned with `npm ci`; no codegen/acceptanceSetup configured). tree-record of the task checkout before and after: clean status, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f both times (match). Each break reset with `git checkout --` and `git diff --exit-code` clean; scratch removed.
Service (service.test.ts):
- rules.ts `buildRoomView` live drinks also in `ended` (adds last round again): failed "returns the same view ... in ended" (3 vs 2).
- service.ts `getRoomView` locks drinks from the stored reveal in `revealed` (a read locks a round): failed revealed row of both tests (version 15 vs 5; view differs on re-read). A first attempt using the finalize reveal passed (reveal is null once revealed), so it was replaced with the stored-reveal version.
- service.ts `getRoomView` writes in `ended` (extra drinks key + version bump): failed "leaves the stored drinks and version alone ... in ended" (16 vs 6).
- rules.ts `lockDrinks` overwrites instead of adding (`drinks[id] = count`): failed ended row of both tests.
- rules.ts `buildRoomView` ignores locked drinks: failed answering, revealed, ended rows.
- rules.ts `buildRoomView` drops live round drinks in `revealed`: failed revealed row.
Component (room-rejoin.test.tsx):
- room-screen.tsx ignores the stored session (session = null): all 4 rows fail at the fetch-called assertion.
- session.ts `loadSession` returns a host session when nothing stored (opposite state): all 4 fail at "join form shows when nothing is stored".
- session.ts `loadSession` removes the key after reading (closed tab): all 4 fail at the "reopened" visit.
- round-view.tsx condition flipped (`myAnswer === null`): rows 1 and 2 fail (form / stored answer).
- reveal-view.tsx host controls dropped: host row fails. "Waiting for the host" dropped: player revealed row fails.
Not individually broken: the data-guard assertions (non-uniform/non-zero tally, locked tally precondition), which guard test data, not production code.

## Build, lint
`npm run lint`, `npm run typecheck`, `npm run build`: clean. codegen not configured. Diff vs origin/main is only the two test files.

## Invariant check
No production change; no answers/prompts exposed by the tests; room password gate exercised (join form shows without a stored session).

## Unverified assumptions added
None beyond the ticket's list (Redis round-trip of `RoomDoc.drinks`; jsdom localStorage).

## Out-of-scope findings
None. Observation: a lock-on-read implemented from `finalizeRound`'s returned reveal would be dead code, since that reveal is null once the round is revealed.

## Status
needs_review
