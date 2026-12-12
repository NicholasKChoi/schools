# SCH-079 acceptance-test report

Branch sch-079-short-answer-typo-suggestion, input tip 1bd048456e56da0a46427652da72495c0a3b218e, new tip 563928b23948c2d70dde7cc7673325e8a11e4e40 (one test commit).

## Tests written

New file `e2e/short-answer-typo-api.spec.ts` (Playwright, API boundary: `POST /answer` and `GET /state` via `startRound`). The diff added no acceptance spec of its own.

Player submit table (11 rows, `suggestEntry` through the answer API):
- `blue` <- `bleu`, `BLEU`, `the bleu`: returns `blue` (criteria 1 and 4).
- `bats` <- `cats`: trailing-s boundary at 4 typed characters (5).
- `penguins` <- `pinguens`: 8-typed-character boundary at key distance 2 (6).
- `bat` <- `cat`, `red` <- `rod`, `cart` <- `cat`: no suggestion (3).
- `cart` <- `the cat`, `cart` <- `Cat!`: no suggestion, article and punctuation not counted (4).
- `krillin` <- `krillions`: existing result kept (7).

Reveal table (6 rows, host's `reveal.suggestions` through the state API):
- `blue`/`bleu`, `cats`/`bats`, `penguins`/`pinguens`: one merge suggestion each.
- `cat`/`bat`, `red`/`rod`, `cat`/`cart`: none.

## Results

All 17 new tests pass at the new tip. Run in one `run.sh` command with `npx playwright install chromium` first: the new spec plus `merge-suggestions.spec.ts` and `answer-correction-api.spec.ts` (33 passed, 0 failed). The new spec was rerun alone after I fixed my own unsorted expectation in the `blue`/`bleu` row (17 passed). Harness ran.
`npm run lint && npm run typecheck` is clean.

## Skipped tests

None.

## Mutation checks

Run in scratch `mutate-SCH-079` (checkout.sh scratch, then `npm ci` and `npx playwright install chromium` via run.sh). Each break was reset with `git checkout -- src` and `git diff --exit-code`.

- `fuzzy.ts:28` allowance from `Math.max` of the typed lengths, the rejected alternative of the longer typed length. Failed `cart <- cat`, `cart <- the cat`, `cart <- Cat!`, and reveal `cat / cart`. Only those four failed.
- `fuzzy.ts:29` floor `< 3` instead of `< 4`. Failed `bat <- cat`, `red <- rod`, and reveal `cat / bat` and `red / rod` on their own checks, plus the cart rows.
- `suggest.ts` `closenessForm` typedLength from `normalizeAnswer(text).length` (base behavior). Failed `bleu`, `BLEU`, `the bleu`, `cats`, and `pinguens`.
- `match.ts` head `typedLength: normalized.length` (base behavior). Failed reveal `blue / bleu`, `cats / bats`, and `penguins / pinguens`.
- `normalize.ts` `typedAnswer` counts the article (`words` instead of `contentWords`). Failed `cart <- the cat` only.
- `normalize.ts` `typedAnswer` returns the raw lower-cased text, counting punctuation and spaces. Failed `cart <- the cat` and `cart <- Cat!`.
- `suggest.ts` key not case-folded for text with capitals. Failed `blue <- BLEU` only.
- `suggest.ts` key not article-stripped for `the ...`. Failed `blue <- the bleu` only.
- `fuzzy.ts` 4 to 7 band allowance 0 instead of 1. Failed `blue <- bleu`, `BLEU`, `the bleu`, `bats <- cats`, `krillin <- krillions`, and reveal `blue / bleu` and `cats / bats`.
- `fuzzy.ts` 8-character band starts at 9 (`< 9`). Failed `penguins <- pinguens` and reveal `penguins / pinguens` only.

Every row matches a break that failed it. Stated choices: shorter versus longer typed length (the `Math.max` break), and typed versus key length (the two base-behavior breaks).

tree-record.sh of the task checkout before the scratch: `?? e2e/short-answer-typo-api.spec.ts`, hash 1488eefcd65008958e1d9e26abbcc0bf1566be98. After the scratch was removed: identical (same listing, same hash).

## Failures

None.

## Criteria not expressed

- Criteria 9 (README and `maxEdits` comment) and 10 (lint, typecheck, `npm test`) are not boundary behaviors. I ran lint and typecheck only. The full unit suite is outside this gate.
- Criterion 8 (a listed name is never corrected, an exact alias wins) is covered by the existing `suggest.test.ts` and `answer-correction-api.spec.ts`. The latter passed.

## Verdict
verdict: PASS
tip: 563928b23948c2d70dde7cc7673325e8a11e4e40
