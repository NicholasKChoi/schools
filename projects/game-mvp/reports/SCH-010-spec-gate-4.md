# SCH-010 spec-gate report (4)

Verdict: READY

Method: read the ticket, design/M1.md in full, PROJECT-level INVARIANTS.md, CONTEXT.md, REPO.md, the Scope of SCH-004, SCH-006, SCH-007 and SCH-013, and the prior gate report (2). `ticket-lint.py` printed no errors or warnings. None of the dependencies is integrated, so I judged against their tickets rather than code. I made no scratch checkout.

## Gap from report 2

The search/reading criterion over imports of `normalize.ts` and `match.ts` is gone. It is replaced by a behavior criterion: `myAnswer` equals the stored text exactly, for example `"  PiZza!! "`. That criterion fails if the service rewrites the answer. The "no `"use client"` module imports `service.ts`" half now rests on the typecheck and `import "server-only"`. The gap is closed.

## Checked

- Grounded scope: every imported name is in the SCH-004, SCH-006 or SCH-007 Scope with the signature the ticket uses. These are `hashPassword`, `verifyPassword`, `newRoomId`, `newPlayerId`, `newToken`, `hashToken`, `verifyToken`, `buildRoomView`, `ViewInput`, `startRound`, `markRevealed`, `endGame`, `normalizeName`, `GameError`, `RoomStore` and `createMemoryRoomStore(now?)`. `service.ts` and `service.test.ts` are stated as new.
- Orderings match design Behavior rules for create, join, auth and getRoomView. The `addPlayer` call matches the store seam. `ROOM_ID_ATTEMPTS` bounds both retry loops, as the Limits section says.
- The Version-on-a-swap clause now appears in Scope for test setup. The `createRoom` retry rebuilds the doc with the new id.
- Testable criteria: no stale counts. The 50, 5 and 51st are design constants. Each criterion names an observable outcome. No criterion searches code. The ticket states the existing-tests rule as a rule, and nothing imports the service.
- Open questions: none. Decisions agree with the design Defaults (the join-error precedence and the playerId retry).
- Invariants: all four relevant entries are named, and no criterion contradicts them.
- Contracts: no new names; `GameDeps`, `AuthInput` and the three signatures match design Service. `deps.ts` is out of scope.
- Dependencies and size: dependencies are stated, and ~200 LOC is under the limit.
- Diagrams: the diagram is present and matches the orderings.
- On merge `none` is correct. Risk `high` is justified by the ordering and password-gate invariants; `criticalPaths` is empty.
- Docs: none become untrue.
- Input validation: none added; the service takes parsed types.
- Unverified assumptions `none` is right: only in-repo modules are used.
- Item 16 hotspots: each has a named failing test. The hotspots are the auth and join ordering, `game_ended` over `wrong_password` over `invalid_request`, the secrecy of the view (a serialize-and-search test), the `id_taken` retry bound and its off-by-one, the unclaimed name on retry, concurrent same-name joins, a cross-room session, the missing-reveal `internal`, and the read-only `getRoomView`.
- Item 17: no exception clauses are added against a rule stated elsewhere.
- Item 14: SCH-013 extends `getRoomView` and the auth step and rewrites the read-only test. Its Scope names that explicitly, so it is an extension, not a replacement.

## Notes (non-blocking)

- The `getRoomView` read-only criterion (deadline passed, stays `answering`) is a test SCH-013 rewrites by design. It is cheap and SCH-013 already covers it in its Existing tests rule. Nothing to change.
- 50 sequential joins each run scrypt via `verifyPassword`. That may approach Vitest's default 5 s test timeout. The implementer may set a per-test timeout or use one cheap setup path.
- `npx next typegen` appears in the build criterion; SCH-006 uses the same command, so it is consistent across the tickets.
