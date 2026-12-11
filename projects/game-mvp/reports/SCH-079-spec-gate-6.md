# SCH-079 spec gate (report 6)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-079-short-answer-typo-suggestion.md

`git fetch origin` failed in the sandbox (ssh access denied), so the local `origin/main` ref was used and may lag the remote. `ticket-lint.py --graph --spec` printed no errors or warnings.

## Checked and fine

- The one gap from report 4 is closed. Criterion 4 now lists `cart`. With `cart` listed, `the cat` and `Cat!` have typed length 3, so the allowance is 0 and there is no suggestion. If the article is counted, `thecat` is 6, so the allowance is 1 at key distance 1 (`cat` against `cart`) and `cart` is returned. If the punctuation is counted, `Cat!` is 4 with the same result. So the mutation can now fail.
- I checked the code at `origin/main`. `words`, the article rule, and `singularize` in `normalize.ts` match the typed-form rule. `maxEdits` and `isClose` in `fuzzy.ts` match the described thresholds and the doc comment that goes stale.
- The boundary criteria hold. `bleu`/`blue` has keys `bleu`/`blu` at distance 1 and typed 4. `cats`/`bats` has keys `cat`/`bat` and typed 4. `pinguens`/`penguins` has keys `pinguen`/`penguin` at distance 2 and typed 8. `cat`/`cart` has typed shorter 3 and stays not close.
- The `krillion`/`krillin` pin holds at the base. The shorter key is 7, so the allowance is 1 and the distance is 1. It stays close under the typed rule, so the test passes at both ends and pins existing behavior.
- Docs (README, the `maxEdits` comment, CONTEXT.md line 61 under On merge, and the M3 design note reported to the designer), invariants, risk `standard`, size, and Open questions `none` are unchanged from report 4's findings and still hold.

## Notes

- None.

## Verdict
verdict: READY
