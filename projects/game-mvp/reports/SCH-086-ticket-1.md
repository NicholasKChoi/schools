# SCH-086 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-086-document-late-join-rule.md

Summary: Docs ticket, component web-app, standalone (Milestone none), risk low, 0 business-logic lines (one README section after "Joining after a removal"). Depends on SCH-084, because the section describes the reveal-phase note it adds. Five review-checked criteria cover: joins are accepted in every phase except `ended` (`joinRoom`, `game_ended`); a round's `playerIds` are fixed at start (`answeringRound`), so a later joiner gets `not_in_round` and plays from the next round; what the joiner sees in `answering` (`RoundPanel`) and `revealed` (`RevealView`); and that a lobby joiner is in the first round. The last two criteria require claims to match the code and forbid code changes.

Note on the backlog wording: "any phase except ended" holds (`joinRoom` throws `game_ended`), so I kept it.

Diagrams: none (one-line "no diagram required").
Open questions: none.
Overlap: none beyond the SCH-084 dependency. SCH-084 and this ticket touch different files (README vs. source), so no `sibling-overlap`.
Lint: errors fixed (Invariants field now names all four matching entries). Remaining warnings are `review-only` on the four doc criteria; they stand because a README's prose has no runnable proof.
No scratch checkout was made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-086-document-late-join-rule.md
risk: low
questions: 0
