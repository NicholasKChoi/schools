# SCH-010 ticket report (3): re-spec 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-010-game-service-create-join-room-view.md

## Summary

"Add the game service: create room, join, room view" (web-app, risk high, ~200 LOC business logic, depends on SCH-004, SCH-006, SCH-007; covers M1.1, M1.2). This re-spec folds in spec-gate report 2 (NEEDS_SPEC, one blocking gap) and its non-blocking notes that change what the implementer does.

## Changes

- Gap 1 (blocking): the criterion that said "`service.ts` imports neither `normalize.ts` nor `match.ts` ... review confirms the first against the diff" was a code-reading check. Replaced it with a `(respec 1)` behavior criterion: a test stores an answer with mixed case, padding, and punctuation, and a player viewer's `myAnswer` in `answering` must equal the stored text exactly. The test fails if the service normalizes or rewrites it. I checked that the design's `store.submitAnswer` and `listAnswers` keep raw text, so the stored value is what comes back. Kept the "no `"use client"` module imports `service.ts`" half, which the typecheck and `server-only` guard. The Invariants header for "One server-side matching function" now says the same in behavior form (compares no answer text).
- Note (createRoom retry): Scope now says the `id_taken` retry rebuilds the doc with the new `roomId`.
- Note (test setup for `answering`/`revealed`/`ended`): Scope now states the design's Version-on-a-swap rule. The test passes `{ ...next, version: doc.version + 1 }` with `doc.version` as the expected version. Reaching `ended` takes `startRound`, then `markRevealed` with `putReveal` for each round, then `endGame`.
- Note (existing tests): the bullet is now in rule form: no existing test depends on this change; the service is new and nothing imports it.
- Appended `## Re-spec 1 - 2026-11-22`. This is the first re-spec section; the ticket had no earlier history sections.

## Diagrams

Unchanged: one Mermaid flowchart showing the join and view check ordering. The ticket does not change it.

## Lint

`ticket-lint.py --graph TASK-GRAPH.md --spec <code repo> origin/main <ticket>` exited 0 with no errors or warnings. The ticket is `high` risk, so I skipped the self spec-gate pass (spec-gate runs on it).

## Open questions

none

## Overlap

None new. SCH-013 extends `getRoomView` and reuses the auth step; it does not replace this ticket's work.

## Checkouts

I made no scratch checkout.
