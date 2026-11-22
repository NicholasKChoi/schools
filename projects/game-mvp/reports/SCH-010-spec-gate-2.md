# SCH-010 spec-gate report (2)

Verdict: NEEDS_SPEC

Method: read the ticket, design/M1.md (Contracts, Service, Behavior rules, Caller tables, Defaults), PROJECT.md, INVARIANTS.md, and the SCH-004, SCH-006 and SCH-007 tickets (none integrated, so I read their Scope rather than code). `ticket-lint.py` printed no errors or warnings. `origin/main` holds only the scaffold and `src/components/harness-fixture.test.tsx` as a test, so no `src/lib` file or test exists at the base. I made no scratch checkout.

## Gaps

1. Acceptance criteria (the penultimate one, "`service.ts` imports neither `normalize.ts` nor `match.ts` ... review confirms the first against the diff") - this is a search or reading criterion over code, and it is met only by a reviewer reading the diff. Item 2 forbids a search criterion over code; removal or absence is proven by a test or the typecheck. An implementer cannot tell what would fail it.
   Proposed fix: delete the import clause. The property already holds without a check. SCH-005 is not a Depends-on of this ticket, so `normalize.ts` and `match.ts` do not exist at the dependency tips and an import fails the typecheck and build. Where the ticket wants to keep the invariant visible, state it as behavior: "`joinRoom`, `createRoom`, and `getRoomView` compare no answer text; `myAnswer` is passed through from the store or reveal unchanged." Keep the "no `"use client"` module imports `service.ts`" half, which names the typecheck and `server-only` guard.

## Checked and fine

- Grounded scope: every dependency name the ticket imports is in the SCH-004, SCH-006 or SCH-007 Scope with the same signature. These are `ViewInput`, `buildRoomView`, `startRound`, `markRevealed`, `endGame`, `hashPassword`, `verifyPassword`, `newRoomId`, `newPlayerId`, `newToken`, `hashToken`, `verifyToken`, `normalizeName`, `GameError`, `RoomStore` and `createMemoryRoomStore(now?)`.
- Orderings match design Behavior rules: join, auth and getRoomView. `store.addPlayer(roomId, record, MAX_PLAYERS, doc.expiresAt)` matches the store seam.
- Item 16 (high risk): each hotspot has a test that fails when the logic breaks. The hotspots are the auth and join ordering, the password check before the name, the prompt and answer secrecy of the view, the id_taken retry bound and its off-by-one, the unclaimed name on retry, concurrent joins, and cross-room sessions. Each is covered by a named failing-case criterion, none by reading alone.
- Risk `high` is correct: ordering and concurrency, invariant-guarded behavior.
- Open questions: none, and none in PROJECT.md decides this path.
- Input validation: none added; the service takes parsed types.
- Unverified assumptions `none` is right: the only dependencies are in-repo modules.
- Rule exceptions: none added.
- No criterion pins a stale number. The 50, 5 and 10 are design constants.
- Throwaway work: SCH-013 extends `getRoomView` and reuses the auth step, as the ticket says. That is an extension, not a replacement.

## Notes (non-blocking)

- The "Existing tests" bullet says the search found only `harness-fixture.test.tsx`. It is true at the base, but it reads as a list of today's tests. Consider the rule form: "no existing test depends on this change; the service is new and nothing imports it."
- To reach `ended` in a test the store must be driven through `startRound`, `markRevealed`, `putReveal` and `endGame` for every round. Each `swapRoom` must pass `version + 1`, because the rules functions leave `version` unchanged and the store throws on a mismatch. The ticket points to the design's Version-on-a-swap rule only implicitly; one clause would save the implementer a guess.
- The `createRoom` retry must rebuild the doc with the regenerated `roomId`. The ticket implies it; the id_taken test (second attempt succeeds with a different id) catches it.
