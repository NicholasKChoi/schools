# SCH-026 ticket report (1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-026-remove-player-server.md

Summary: "Remove a player: removed list, auth gate, route". Feature, web-app, M2 (M2.4), Risk high, Depends on none, LOC ~200. Adds `RoomDoc.removedPlayerIds`, `player_removed` (403) and `player_not_found` (404), `RemovePlayerRequestSchema`, rules `removeFromRoom` and `buildRoomView` dropping removed players, service `removePlayer`, the `authenticate` removed check (after token verification), `advancedDoc` using non-removed players for `startRound` and the lobby minimum, `POST /api/rooms/[roomId]/remove`, and client `removePlayer`. Criteria cover each phase, repeat and unknown id, `ended`, auth on every endpoint, concurrency and swap exhaustion, the next round's player list, minimum-player counting, rejoin (`name_taken` and new name), the route's wire statuses, the client call, and pre-M2 docs without the field.

Diagram: one Mermaid flowchart of the remove path and its guards.

Lint: ticket-lint with --graph and --spec ran clean (no errors or warnings). Risk high, so no self-check list is required (spec-gate runs it).

Open questions: none.

Overlap: none. C (drinks) and D (skip/end) later use `removedPlayerIds`; this ticket keeps `lockDrinks` and `PlayerView.drinks` out of scope.

Observation for the manager (not folded into criteria): if a concurrent `finalizeRound` has already stored its set-once reveal before the removal swap lands, that reveal still has a no-answer entry for the removed player, because `putReveal` keeps the first stored reveal. The design says the current reveal is not changed, so the ticket lists this as out of scope. Ticket D's design text covers a similar race for skip.

No scratch checkout created. No `## Proposed docs item` (not a Bug).
