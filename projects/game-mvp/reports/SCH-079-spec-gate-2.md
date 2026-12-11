# SCH-079 spec-gate report (2)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md

Read at origin/main 794de18. `git fetch origin` failed in the sandbox (ssh access denied), so the local origin/main ref was used and may lag the remote. `ticket-lint.py --graph --spec` printed no errors or warnings.

## Checked and fine

- The cause is correct as written. `normalizeAnswer("blue")` gives `blu` (singularize strips a trailing `e`), `bleu` stays `bleu`, the distance is 1, and `maxEdits` gives 0 for a shorter key of 3. Both `suggestEntry` (`suggest.ts`) and `closePairs` (`match.ts`) call `isClose` on keys.
- Every file named exists: `fuzzy.ts`, `normalize.ts`, `suggest.ts`, `match.ts`, `fuzzy.test.ts`, `suggest.test.ts`, `match.test.ts`, `e2e/merge-suggestions.spec.ts` and README "Answer correction".
- The two quoted `fuzzy.test.ts` row names exist. The `krillion`/`krillin` rows hold at the base, so criterion 4 is a regression pin and is not a mutation criterion.
- No existing unit or e2e test found uses a word that singularize shortens across the 4-character floor. Words checked: krillion, krillin, batman/batmon/batmen, pizza, sushi, plankton, idaho, ohio, quokka.
- No open question. No dependencies. Size is about 40 LOC. No diagram trigger fires. No `On merge` item is needed. No input-validation or unverified-assumption item applies.
- Risk `standard` is acceptable. The change keeps the one-matching-function invariant and does not breach it. Nothing in `criticalPaths` applies, because it is empty.

## Notes

- Moving closeness to typed length also makes `cats`/`bats` and `dogs`/`dots` close, where they were not before. Both words are 4 characters as typed, and the ticket's Context says trailing `s` is in scope. The ticket does not say so as a case, so the criteria changes below ask for one.
- The M3 design note for the designer is correct: its Fuzzy section says all three functions take keys and gives `cat`/`bat` as the sample. The implementer reports it and does not edit it.

## Spec gaps

- Scope (typed length) - the ticket never says how to count "the length of the answers before `singularize` shortens them" for answers with more than one word, a leading article, or punctuation. `New York`, `the blue`, `Bleu!`, `ice cream` and `icecream` each have several candidate lengths (raw text, words joined, article kept or dropped). `normalizeAnswer` joins the words and drops a leading article, and the ticket forbids changing it. An implementer would guess, and the guess changes who gets a suggestion. Fix: state the rule, for example "typed length is the length of the folded, apostrophe-stripped words joined with no spaces and with a leading article dropped, before any suffix stripping, and the pair's allowance comes from the shorter of the two typed lengths". Add a criterion row for one multiword pair, for example a leading article on a 3-character word.
- Acceptance criterion 3 - "a 3-character answer against a 4-character one that differs by more than the allowance" is vague. The allowance for typed length 3 is 0, so "more than the allowance" means "differs at all", and a reader could take it as allowing one edit. Fix: rewrite it as "a 3-character answer against a different 4-character answer (for example `cat`/`cart`) gets no suggestion from `suggestEntry` or `computeReveal`". [mechanical]
- Acceptance criteria (boundaries) - the typed-length rule also moves the 8-character step. A pair whose typed shorter length is 8 and whose key is 7 now gets 2 edits instead of 1. A trailing-`s` pair of 4 typed characters (`cats`/`bats`) now gets 1 edit instead of 0. Neither case is stated, and criterion 4 only pins the 4 to 7 band where nothing changes. Fix: add criteria for the new results at these two boundaries, one 4-typed-character pair that loses a letter in singularize and one pair that is 8 characters as typed with a 7-character key, so the stated rule is tested where it changes behavior. [mechanical]
- Docs (stale at the seam) - the ticket lists only README. `fuzzy.ts` carries the comment "Edits allowed between two keys, by the shorter key's length" on `maxEdits`, which becomes untrue. `CONTEXT.md` line 61 describes `fuzzy.ts` (`editDistance`, `maxEdits`, `isClose`) as closeness of keys, and goes stale if signatures change. Fix: add to Scope that the `maxEdits` and `isClose` doc comments in `fuzzy.ts` are updated to match the new rule, and that `CONTEXT.md` line 61 is updated if any `fuzzy.ts` signature changes (tech-lead or the manager applies the state-dir edit, so list it under `On merge` in that case). [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 4 owner=0 mechanical=3
