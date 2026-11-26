# SCH-022 ticket author report 7 (re-spec 3)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-022-reveal-group-sections-with-answer-heading.md

Both mechanical gaps from spec-gate 6 are fixed.

1. The unschooled-entry criterion is restated. A test checks that unschooled and no-answer entries carry no `heading` property, and it does not search the serialized reveal. A search would hit the unschooled entry's own `answer`, which is in the reveal. I did not use the suggested "no entry's `heading` equals its readable form" wording, because a schooled group's heading is by rule the first member's readable form, so that check would fail on a correct implementation. The criterion is tagged `(respec 3)`.
2. Scope now fixes `readableAnswer(text: string): string` in `normalize.ts`. The manager's design-doc update list now includes the M1 Contracts table row for `normalize.ts`: add `readableAnswer`, with `match.ts` as a consumer.

The no-answer heading is unchanged: client text saying the players gave no answer.

A Re-spec 3 section is appended. `ticket-lint.py --spec` against origin/main prints nothing. Risk is unchanged (`standard`).
