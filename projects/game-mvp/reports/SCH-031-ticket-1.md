# SCH-031 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-031-rejoin-proof-stored-session-resumes-every-phase.md

Title: Prove a stored session resumes every phase with the drink tally. Type Chore (tests only, no production change), Milestone M2 (criterion M2.5), component web-app, risk standard, depends on SCH-027, LOC 0 business logic (about 150 lines of tests), On merge none.

Summary: two test additions.
- Service tests in `service.test.ts`: a fresh request (new `GameDeps` over the same store, same `Session`) returns the same viewer, players with `drinks`, phase, round and reveal in `answering`, `revealed` and `ended`, for the host and each player. The tally must be non-uniform and non-zero. Reads must not change the stored `version` or `drinks`.
- Component tests in a new file `room-rejoin.test.tsx`: the real `RoomScreen`, real session storage and real `useRoomState`, with only `fetchRoomState` faked. They cover a player in `answering` with and without `myAnswer`, a player in `revealed`, and a host in `revealed`. None shows the join form. The opposite state (nothing stored gives the join form) is asserted first.

Diagrams: none (single-component, outside the core loop).

Open questions: none.

Deviations and notes for the manager:
- The design and the plan name `room-screen.test.tsx` for the component tests. That file mocks `useRoomState` and the session module file-wide, so a rejoin test there would pass on its mocks, which the plan says review rejects. The ticket therefore puts them in the sibling file `room-rejoin.test.tsx`.
- The title says "with the tally", but the tally is asserted only at the service level. `PlayerList` is not mounted in answering or revealed until the UI tickets (plan outlines F and G) land, and H does not depend on them. The ticket says so explicitly.
- The ticket depends on SCH-027's end-state names (`PlayerView.drinks`, `lockDrinks`, fixture `drinks`), read from its ticket file. SCH-027 is a draft with no branch.
- There is no overlap with other tickets.
- Lint: `ticket-lint.py --graph ... --spec` printed no errors or warnings.
