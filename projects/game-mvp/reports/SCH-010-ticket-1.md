# SCH-010 ticket report 1

File: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-010-game-service-create-join-room-view.md`

Summary: "Add the game service: create room, join, room view" (Feature, M1, web-app, risk high, ~200 LOC business logic, depends on SCH-004, SCH-006, SCH-007). Adds one new server-only module, `src/lib/game/service.ts`, with `GameDeps`, `AuthInput`, `createRoom`, `joinRoom`, `getRoomView`, and a shared internal auth step the later round-operations ticket reuses. Criteria cover:
- create ordering, the stored doc, and `id_taken` retry exhaustion to `store_unavailable`;
- the join order (`game_ended`, then `wrong_password`, then `invalid_request`) and each store result, including the 50-then-51st `room_full` case, `playerId` retry exhaustion, and concurrent same-name joins;
- the auth order for `getRoomView`: room lookup, then header, then token;
- per-phase view contents, with answer text never reaching another viewer;
- `getRoomView` staying read-only, because the finalize step belongs to the next service ticket.

Names come from the design and the SCH-004, SCH-006 and SCH-007 tickets. I did not need SCH-005 or SCH-008 for this ticket. Phases the service cannot enter yet (`answering`, `revealed`, `ended`) are reached in tests by writing docs through the store with the SCH-007 rules.

Diagrams: one Mermaid flowchart of the join and view check ordering. No state-machine diagram, since the lifecycle is SCH-007's.

Open questions: none.

Overlap: none. `getRoomView` is extended, not replaced, by the later finalize ticket (outline F2). `deps.ts` and `getGameDeps` stay with the route-handler ticket, so `GameDeps` is defined here and not duplicated.

Lint: `ticket-lint.py --graph --spec` against `origin/main` prints no errors or warnings after two fixes. I named the "No answer shown before the reveal" invariant in `Invariants` because Scope names the unchanged `harness-fixture.test.tsx`, and I reworded one bare `service.ts` mention, which the linter flagged as not at the base.

Scratch checkout: none made. No criterion names a runnable command, so there was nothing to run or mutate at the base.
