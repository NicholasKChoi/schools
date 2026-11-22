# SCH-007 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-007-room-rules-and-auth-helpers.md

Summary: "Add pure room rules and server auth helpers" (Feature, web-app, M1, Risk high, ~220 LOC, Depends on SCH-004, On merge none). New server-only `src/lib/game/auth.ts` (async scrypt `hashPassword`/`verifyPassword`, `newRoomId`, `newPlayerId` with no modulo bias, `newToken`, `hashToken`, `verifyToken`) and `src/lib/game/rules.ts` (`startRound`, `markRevealed`, `endGame`, `shouldCloseRound`, `buildRoomView`, `ViewInput`), with colocated node-environment tests. Criteria cover M1.3, M1.4, M1.6: transition tables, `shouldCloseRound` boundaries, whole-object and serialized-search visibility test for host and player views in every phase, the per-phase `answeredPlayerIds`/`myAnswer` table, password and token behavior, and an id-draw test that stubs `crypto.getRandomValues` to catch modulo bias. Review-only criterion for constant-time comparison.

Diagram: Mermaid state diagram of the lifecycle transitions `rules.ts` implements.

Open questions: none. ticket-lint passed with no output.

Decisions I made that the design leaves open (sibling F1/F2 authors and the manager should know):
- `hashPassword(password): Promise<string>` and `verifyPassword(password, stored): Promise<boolean>` are async, and apply `trim().toLowerCase()` themselves, so the service passes the raw string. `verifyPassword` returns false (never throws) for empty, over-long, or malformed stored values.
- `startRound`'s `index` is the round index (not `AnswerIndex`); `prompt: Prompt`, only `.text` is copied into `round.prompt`.
- Illegal transitions and inconsistent `ViewInput`s throw a plain `Error` (surfaces as 500 `internal`, same as the design's `swapRoom` bad-version rule); the service owns all `GameError`s (`not_host`, `stale_state`, `not_enough_players`).
- `buildRoomView` forces `myAnswer` to null for a host viewer and sorts players by `joinedAt` then `playerId`; `startRound` orders `playerIds` the same way.
- `endGame` additionally requires the last round index.

Overlap: none with SCH-005, SCH-006, SCH-008 (`rules.ts` does not import `normalize.ts`/`match.ts`). The later service tickets (F1, F2) must call `await hashPassword/verifyPassword`.

Note: the test-visibility criterion cannot see prompt lists directly because `buildRoomView` never receives them; the guard is the exact-shape `toEqual` plus the serialized search, and the service ticket must not pass a prompt list into the view.
