# SCH-041 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-041-submit-time-correction.md

Summary: "Correct a close answer at submit time: server check and the phone's `<typed> -> <entry>` line". Component web-app, Milestone M3, Feature, Risk high (changes the public result of `submitAnswer`, guards the "Prompts stay hidden" invariant, depends on the order of operations in the submit path). About 125 business lines. Depends on SCH-040 (read as its end state for `AcceptedAnswer.aliases` and `fuzzy.ts`). Covers M3.3: `suggestEntry` (design rules 1-4 with tie-breaks), `AnswerSuggestion`/`SubmitAnswerResult`, `submitAnswer` ordering (no write, no `finalizeRound` on a suggestion; prompt loaded after the existing checks), the route, client `isAnswerSuggestion`, `AnswerForm` suggestion state, boundary-test entry, and `e2e/answer-correction.spec.ts`.

Diagram: one Mermaid flowchart (read / act / record) of the submit path. No scratch checkout was made, so there is nothing to remove.

Edits in `service.ts` and `types.ts` are limited to `submitAnswer` and the two new types, so they do not overlap SCH-042.

Lint: `ticket-lint.py --graph --spec` run; no errors. One warning stands (Open questions is not `none`, see below).

Test search: `service.test.ts` helpers need to narrow the union. Tests that mock `@/lib/client/api` with a partial factory (`round-view.test.tsx`, `room-screen.test.tsx`) must also supply `isAnswerSuggestion`. `api.test.ts` and the route `api.test.ts` each need a row. No existing answer text in tests is an alias of, or close to, an entry. README has no `docs/` directory or submit docs, so no doc changes.

Open questions:
- designer: an entry name that normalizes to empty (for example `?!`, with a real alias) can be returned as the suggestion, and the second Submit then fails `answer_empty`, so the player cannot accept it. The design is silent; the ticket does not pick an answer. Not main-path (needs an unusual name), so it should not block implementation.

Overlap: none found with open tickets. SCH-042 shares `service.ts` and `types.ts` at different symbols.
