# SCH-041 ticket report 4 (re-spec 2)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-041-submit-time-correction.md

Folded in, tagged `(respec 2)`:
- Gap 1: the `suggestEntry` table row is exact now. `answers: []` gives `null` for any text, and an entry without `aliases` matches by its name only.
- Gap 2: the review-only clause is replaced by `AnswerForm` test cases (a) to (c). (a) A case-only or whitespace-only edit clears the line, and the next Submit sends the edited text. (b) Submit sends the server's `to` verbatim. (c) A mutation comparing `normalizeAnswer(text)` to `normalizeAnswer(from)` must fail (a).
- Auth ordering: no credentials plus close text gives `unauthorized` with no `suggestion` key.
- New criterion: a suggestion arriving after unmount does nothing (no `refresh()`, no state set).
- The e2e alias case uses a fresh room or player.
- On merge now lists the CONTEXT.md Key surfaces additions: `suggest.ts`, `fuzzy.ts` (SCH-040's On merge is `none`, so it is included here), `AnswerSuggestion` and `SubmitAnswerResult`.
- `## Re-spec 2 - 2026-11-27` appended.
- `ticket-lint.py --graph --spec` reports no errors or warnings.
