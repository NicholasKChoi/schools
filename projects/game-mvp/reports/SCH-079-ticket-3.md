# SCH-079 ticket report (3): re-spec 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md

The code was read at the local origin/main, ce6f6b0. Fetch was not run because the manager says it fails in the sandbox. Spec-gate 2 read 794de18. The closeness code in `fuzzy.ts`, `normalize.ts`, `suggest.ts` and `match.ts` matches what it read.

## Summary

SCH-079, "Offer a 'did you mean' for a one-edit typo of a short answer". This is a Bug in web-app with Milestone `none` and Risk `standard`. It is about 50 business-logic LOC and has no dependencies. I folded in all four spec-gate-2 gaps:

1. **Typed length rule.** Scope now defines an answer's typed form as `normalizeAnswer`'s processing without `singularize`:
   - The text is folded, apostrophes are dropped, and punctuation and spaces separate words.
   - A leading `the`/`a`/`an` is dropped when more than one word remains.
   - The words are joined with no spaces.
   - The pair's allowance comes from the shorter of the two typed lengths. The edit distance is still measured on the keys.

   `normalize.ts` gets a typed-form export built from the same `words` and article rule. `normalizeAnswer` does not change. A new criterion covers this: `the bleu` gets `blue` (fails at the base), and `the cat` and `Cat!` against `bat` get nothing (fails if the article or the punctuation is counted).
2. **Criterion 3** now names `cat`/`cart`. Its test fails if the allowance comes from the longer typed length instead of the shorter.
3. **Boundaries.** Two new criteria cover where the rule changes results:
   - `cats`/`bats`: 4 typed characters, 3-character keys, now close.
   - `pinguens`/`penguins`: 8 typed characters, 7-character keys, key distance 2, now close.

   Both are checked through `suggestEntry` and `computeReveal`, and both fail at the base.
4. **Stale docs.** The `maxEdits` doc comment in `fuzzy.ts` is now in Scope and in the docs criterion. CONTEXT.md line 61 names the `fuzzy.ts` exports, so the update goes under `On merge`. Because the implementer may change the `maxEdits`/`isClose` signatures, that line is updated to the merged exports either way.

I checked every example pair with a Python copy of `normalizeAnswer`, `editDistance` and `maxEdits`, comparing the base result with the new rule:
- `bleu`/`blue`, `the bleu`/`blue`, `cats`/`bats` and `pinguens`/`penguins` are not close at the base and are close under the new rule.
- `the cat`/`bat`, `Cat!`/`bat`, `cat`/`bat`, `red`/`rod` and `cat`/`cart` are not close under either rule.
- `krillion(s)`/`krillin` are close under both.

The guard rows work as intended. `the cat` counted with its article (6 characters) would be close. `Cat!` counted by raw length (4) would be close. `cat`/`cart` judged by the longer length (4) would be close.

Existing tests: I read `fuzzy.test.ts`, `suggest.test.ts` and the `suggestions` table in `match.test.ts`. None of them uses a word that `singularize` shortens across the 4- or 8-character step, so their expected results stand. `fuzzy.test.ts` inputs change shape only if the signature changes. Scope states this as a rule and lists those files as examples.

No branch `sch-079-short-answer-typo-suggestion` exists, so no branch work is affected.

Diagrams: none (single component, not a control loop).

Open questions: none. Every gap was decided here.

Overlap with existing tickets: none found.

Lint: `ticket-lint.py --graph --spec` first flagged `design/M3.md` as not at the base, because it is a state-dir file. I reworded that line to name the M3 design doc without a repo path. The re-run printed no errors or warnings.

Self-check items 1 to 17: skipped, since the ticket is `standard` and spec-gate runs them. I did run the searches behind items 2, 11 and 17:
- **Tests:** `fuzzy.test.ts`, `suggest.test.ts`, `match.test.ts` and `e2e/merge-suggestions.spec.ts`.
- **Docs and comments that become untrue:** README Answer correction, the `maxEdits` comment, CONTEXT.md line 61, and the M3 design Fuzzy section. The M3 design is left for the designer and noted in Scope.
- **Rule exceptions:** none.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md
risk: standard
questions: 0
