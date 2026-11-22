# SCH-007 ticket re-spec (report 3)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-007-room-rules-and-auth-helpers.md

## Summary

"Add pure room rules and server auth helpers" (web-app, M1, risk high, about 220 business-logic LOC, depends on SCH-004). This re-spec folds in all four blocking gaps from spec-gate report 2:

1. **Untested hotspot.** The review-only constant-time criterion is replaced by a `(respec 1)` criterion. The test partially mocks `node:crypto` with `vi.mock` plus `importActual`, and asserts the following for both `verifyPassword` and `verifyToken`:
   - `timingSafeEqual` is called with two buffers of equal length.
   - The function returns the mock's result.
   - A wrong decoded length returns `false` without calling `timingSafeEqual`.
   - The test fails if `===` or `Buffer.equals` replaces the compare, or if the length check is made on the encoded strings.

   Scope now says the length check uses the decoded buffers, and `node:crypto` is imported by that specifier so the mock works.
2. **getRandomValues ambiguity.** Scope requires the global `globalThis.crypto.getRandomValues`, looked up at call time and not `webcrypto` or `randomFillSync`. The bias test stubs it with `vi.spyOn(globalThis.crypto, "getRandomValues")`, and the stub fills the array it is passed.
3. **Code-search criteria.** The "`rules.ts` imports no `node:`" clause is dropped, because the rules tests already show purity. `import "server-only"` is kept as the one review-only check, with the reason: an empty stub alias cannot fail a test.
4. **verifyPassword length.** Scope says the length after `trim()` is compared to `0` and `PASSWORD_MAX_LEN` before scrypt runs, matching the design's Password rule. The password criterion now covers:
   - A password whose trimmed length is exactly `PASSWORD_MAX_LEN`, with surrounding whitespace, verifies against its own hash.
   - Empty, whitespace-only, and over-long inputs return `false` without throwing, and the mocked `scrypt` is not called.

Non-blocking notes I folded in because they change what the implementer does:
- The scrypt `maxmem` note is added to Scope.
- The `startRound` "never a host id" clause, which cannot fail, is replaced by the requirement that `playerIds` equal the passed ids sorted into join order. That criterion is tagged `(respec 1)`.

Notes left as they were:
- The trivially-true prompt-text assertion is harmless, so it stays.
- The PROJECT.md timer TODO is the manager's to clear. The ticket is unaffected.

I appended `## Re-spec 1 - 2026-11-22`.

## Diagrams

The existing room-lifecycle stateDiagram is unchanged.

## Lint

`ticket-lint.py --spec ... origin/main` exits 0 with no errors or warnings. An earlier run warned `code-search` on the exports criterion: the words "not by a search" set it off. I removed them. The ticket is `high` risk, so spec-gate runs the checklist and I did not do the low-risk self-check.

## Open questions

none

## Overlap

None new. SCH-004 is `needs_spec` in TASK-GRAPH. The names this ticket uses, `PASSWORD_MAX_LEN`, the `server-only` stub alias, `ROOM_ID_PATTERN`, and `PLAYER_ID_PATTERN`, follow SCH-004's Scope and the design.
