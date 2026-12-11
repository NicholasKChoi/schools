# SCH-079 spec-gate report (4)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md

`git fetch origin` failed in the sandbox (ssh access denied), so the local `origin/main` ref (ce6f6b0) was used and may lag the remote. `ticket-lint.py --graph --spec` printed no errors or warnings.

## Checked and fine

- Re-spec 1 closes the earlier gaps. The typed-form rule is stated, it matches `words` plus the article rule in `normalize.ts`, and the sample lengths hold (`Bleu!` and `the bleu` are 4, `the cat` and `Cat!` are 3, `ice cream` is 8).
- Boundary criteria hold against the code. `cats`/`bats` have keys `cat`/`bat` at distance 1 with typed 4, so close now and not at the base. `pinguens`/`penguins` have keys `pinguen`/`penguin` at distance 2 with typed 8, so close now; the base allows 1. `cat`/`cart` has typed shorter 3 and stays not close. `bleu`/`blue` has keys `bleu`/`blu` at distance 1 with typed 4.
- The shared decision is one function used by `suggestEntry` and `closePairs`, so the one-matching-function invariant holds. `normalizeAnswer`, `answerKey` and `buildAnswerIndex` are unchanged.
- Stale docs: the README "At submit" bullet (lines 188-190), the `maxEdits` comment, CONTEXT.md line 61 (under On merge) and the M3 design note (reported, not edited) are all covered. A grep of README, AGENTS.md, docs, src and e2e found no other statement of the closeness rule.
- Existing tests: `fuzzy.test.ts` tables, `suggest.test.ts`, the `match.test.ts` suggestions table and the e2e specs use `krillion`/`krillin`, `batman`/`batmon`/`batmen`, `kuririm` and `Pizza`/`Sushi`. None shifts across the 4 or 8 step, so the ticket's claim holds and the implementer-lists-edits rule is enough.
- No open question, no dependency, about 50 LOC, no diagram trigger, no unverified assumption, no input-validation item, no rule exception. Risk `standard` is right (`criticalPaths` is empty, nothing in `strongModelTriggers`).

## Notes

- None beyond the gap below.

## Spec gaps

- Acceptance criterion 4 (multiword and punctuated) - with `bat` listed, the claimed mutation "fails if the leading article or the punctuation is counted" cannot fail. The pair's allowance comes from the shorter typed length, and `bat` is 3, so `the cat` counted as 6 or `Cat!` counted as 4 still gives allowance 0 against `bat`. An implementer who counts the article or the punctuation passes the test as written. Fix: list a different 4-character answer (for example `cart`) in place of `bat` for the `the cat` and `Cat!` cases. Then the correct rule (typed 3, allowance 0) gives no suggestion, and counting the article (`thecat`, 6) or the punctuation (4) gives allowance 1 at key distance 1 and returns `cart`. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
