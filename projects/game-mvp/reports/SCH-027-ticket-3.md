# SCH-027 ticket report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-027-review-and-drinks-in-the-service.md

Folded in the three mechanical gaps from SCH-027-spec-gate-2.md and the loosely worded reveal criterion. I did not re-explore the code, as the mechanical rule allows.

1. The drinks-across-three-rounds criterion no longer says the test pins what the code returns. It now requires per-round and summed drinks computed by hand from the test inputs, with one drink per schooled entry (no-answer and rejected included), never read from `roundDrinks`.
2. New criterion: in `revealed` with no stored reveal, `advanceRoom` (next round and last round) and `reviewRound` throw `internal` and write nothing (doc, `version` and `drinks` unchanged).
3. On merge now also updates the CONTEXT.md Component model HTTP API bullet (add `review`) and the Game service bullet (add `reviewRound`), `; `-separated.
4. The "new RoomView never carries the raw reveal" criterion is reworded: every `RoomView` in `revealed` or `ended` has `reveal` equal to the applied review when a review exists.

All changed criteria carry `(respec 1)`. A `## Re-spec 1 - 2026-11-26` section is appended. The ticket had no earlier Re-spec section, so the tag is 1, not 2.

Not folded in, because they change no part of the ticket:
- The `RevealEntry.schooled` doc comment belongs to SCH-025. Please confirm SCH-025's Scope rewrites it.
- Rebase on SCH-026's tip is covered by the dependency order.

ticket-lint (--graph and --spec against origin/main): no errors, no warnings.
Open questions: none. Diagrams unchanged. No overlap with other tickets.
