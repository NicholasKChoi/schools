# SCH-058 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-058-fish-color.md

Summary: "Assign each player a fish color at join and copy it into the room view", web-app, M5, risk standard, about 46 business-logic lines, no dependencies. It adds `src/lib/game/fish-color.ts` (the design's six names), `PlayerRecord.color?` and `PlayerView.color`, color assignment in `joinRoom`, the copy in `buildRoomView`, and `makePlayers` filling `index % 5`. The criteria cover the modulus, hash stability and spread, the var names, the `playerColor` fallback, join order, a removed slot not reused, a stable color across views, a pre-deploy record, the state route, and the fixture.

Type change: launch Type Chore, written Type Feature (same milestone). The Scope edits the expected values of pre-existing `toEqual` assertions on `players` and adds join behavior, and a Chore may not do either.

Finding: the design says `joinRoom` has the record count from the doc it already loads. It does not. `joinRoom` loads only the `RoomDoc`, so Scope adds one `deps.store.listPlayers` call before the `addPlayer` retry loop. Removed players' records stay in the store, so counting them works as the design intends.

Diagrams: none (single-component line).
Open questions: none. Overlap with other tickets: none found. SCH-057 was not read.
Lint: `ticket-lint.py --spec` printed no errors or warnings.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-058-fish-color.md
risk: standard
questions: 0
