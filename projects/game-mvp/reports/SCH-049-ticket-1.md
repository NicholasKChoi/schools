# SCH-049 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-049-merge-suggestions-spec-close-listed-answer.md

Summary: Bug, web-app, Milestone none, Priority high, Risk low, about 25 lines of test code, no dependencies. The owner's suspicion is confirmed. In the "listed" half of the failing test, `krillin` is close to the listed `krillion`. `submitAnswer` (`src/lib/game/service.ts`) calls `suggestEntry` (`src/lib/game/suggest.ts`) and returns `{ suggestion: "krillion" }` with status 200, storing nothing. The round never reveals, so `reveal` is null. This is intended product behavior, pinned by `e2e/answer-correction-api.spec.ts`, so the fix is test-only. `playRound` follows a suggestion by resubmitting the suggested entry, as the phone does. The test asserts the correction happened, then asserts no `suggestions` key and that the corrected player groups with the `krillion` player.

A stored answer close to a listed form cannot be produced through the API. The spec's intent is therefore kept as "the answer a player ends up with after accepting the correction produces no pair". The reveal-level rule that listed groups never pair is already unit-tested in `match.test.ts`.

Scope notes SCH-047: this fix lands on main first, and SCH-047 is re-specced afterwards against the `playRound` this ticket leaves.

Criteria cover:
- the test passing, and failing at the base;
- a mutation where the correction does not happen;
- a mutation where the corrected answer is not grouped;
- the other tests unchanged;
- no product code change, with lint, typecheck and unit tests passing.

Diagrams: none (single-component test change).

Open questions: none.

Overlap: SCH-047 edits the same spec (`playRound`, `PASSWORD`, `bearer`). No other open ticket does. The spec's current `playRound` is what SCH-049 changes, so SCH-047's re-spec must start from the post-SCH-049 file.

Checks run: ticket-lint with `--spec` against origin/main printed nothing after I removed two flagged path tokens from Scope (`src/` and `e2e/helpers.ts`). I did not run the spec, and I did not run the mutation criteria. The cause comes from reading the code and the two reports. Risk is low, so no spec-gate runs. The spec-gate items 1 to 15 and 17 self-check was not run item by item. Items 2, 11 and 17 searches: the tests and docs that pin correction (`answer-correction-api.spec.ts`, `suggest.test.ts`) are unaffected, since no product code changes. No doc in `README.md` or `docs/` mentions correction or suggestions.

## Proposed docs item

Title: Document answer correction and merge suggestions in the README

Code it would describe: `src/lib/game/service.ts:submitAnswer` and `src/lib/game/suggest.ts:suggestEntry` (a close or alias answer returns `{ suggestion }` and is not stored until the entry name is submitted). Also `src/lib/game/match.ts:computeReveal` and `src/lib/game/rules.ts:buildRoomView` (close unlisted groups are offered to the host only as merge suggestions).

Claim the doc must add: a typed answer that is an alias or close to a listed entry is answered with the entry name instead of being stored, and the host sees merge suggestions for close unlisted answers after the reveal.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-049-merge-suggestions-spec-close-listed-answer.md
risk: low
questions: 0
