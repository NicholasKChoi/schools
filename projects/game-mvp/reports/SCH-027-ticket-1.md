# SCH-027 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-027-review-and-drinks-in-the-service.md

Summary: "Wire review and drinks into the service: review endpoint, drinks locked on advance, drinks in the view". Feature, M2 (M2.2, M2.3), web-app, risk high, about 250 LOC of business logic, Depends on SCH-025 and SCH-026. It adds `RoomDoc.review` and `RoomDoc.drinks`, required `PlayerView.drinks`, `lockDrinks`, `startRound` resetting `review`, `buildRoomView` drinks, `buildView` applying `applyReview`, service `reviewRound`, `advancedDoc` locking drinks in the swap that leaves `revealed`, and the `POST /api/rooms/[roomId]/review` route. It uses SCH-025's `applyReview`, `nextReview`, `roundDrinks`, `ReviewRequestSchema` and client `reviewRound`, and SCH-026's `removedPlayerIds`, without redefining them (Out of scope names them).

Criteria cover:
- the review swap guard (`stale_state`, `not_host`);
- no-op edits (200, no swap);
- invalid edits (`invalid_request`, nothing written);
- concurrent and always-losing swaps;
- the raw reveal staying unchanged;
- drinks over three rounds with edits before and after Next;
- live versus locked drinks by phase;
- last-round advance keeping `review`;
- the lock happening once under a retried swap and under a race with a review;
- a `lockDrinks` table (skips removed players, throws outside `revealed`);
- `buildRoomView` rows;
- pre-change docs;
- the route's status mapping and no-store header.

Diagrams: a flowchart of `reviewRound` and the advance in read/act/record phases, plus a state diagram of the `revealed` transitions.

Existing-test rule in Scope: `drinks` goes on every hand-built `PlayerView` and `players` pin. The search found these examples:
- `rules.test.ts`;
- `service.test.ts` (lobby `toEqual`);
- `round-view.test.tsx`;
- `use-room-state.test.tsx`;
- `makePlayers` users.

`startRound` doc pins get `review: null`, and `api.test.ts` route tables get a `review` row.

Open questions: none.

Overlap: `advancedDoc` is also edited by SCH-026 (filters removed players), and SCH-027 depends on it, so it is written as SCH-026's end state. A later skip/end ticket (outline D) reuses `lockDrinks`.

Lint: `ticket-lint.py --graph ... --spec <code repo> origin/main` passes with no output after one fix (SCH-025's new `review.ts` path is marked as new in SCH-025). No scratch checkout was made, and no criterion names a runnable search or mutation command.

Notes for the manager:
- TASK-GRAPH rows for SCH-025 and SCH-026 have blank component and criteria columns (SCH-025's criteria column says M2.2 only, though its ticket covers M2.3 too); the manager may want to fix them. SCH-027's row needs component web-app, criteria M2.2 and M2.3, dependsOn SCH-025, SCH-026.
- Header parameter shape: `reviewRound(deps, rawRoomId, auth, req)` follows `advanceRoom`, not the design's `session` name.
