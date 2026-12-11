# SCH-079 implementer report 7

- Ticket: SCH-079. Branch: sch-079-short-answer-typo-suggestion. Tip: 42e570f7549ab08fff72bb79896e1538dbbdf20a (one commit on origin/main 2937be5).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-079-short-answer-typo-suggestion

## Files touched

- `src/lib/game/normalize.ts`: new `typedAnswer` export; `contentWords` (words plus article drop) shared by `normalizeAnswer` and `typedAnswer`. `normalizeAnswer` output is unchanged.
- `src/lib/game/fuzzy.ts`: `ClosenessForm = { key, typedLength }`; `maxEdits(a, b)` and `isClose(a, b)` take forms and use the shorter typed length; `editDistance` untouched.
- `src/lib/game/suggest.ts`: targets and the typed text carry `ClosenessForm`; ranking still uses `editDistance` on keys.
- `src/lib/game/match.ts`: `GroupHead.typedLength`; `closePairs` passes forms to `isClose`.
- `README.md`: Answer correction "At submit" bullet restated by typed length.
- `src/lib/game/fuzzy.test.ts`, `suggest.test.ts`, `match.test.ts`: tests.

## Tests

`npx vitest run` (full suite): 66 files passed, 2058 passed, 63 skipped (Redis, environmental). Invariants encoded: allowance comes from the shorter typed length, with the 4 and 8 thresholds unchanged; the article and punctuation are not counted in the typed length; suggest and reveal agree; typed 3 stays not close; the `krillions`/`krillin` result is pinned and unchanged. No acceptance spec was added or edited, so none was run.

## Pre-existing tests edited

- `src/lib/game/fuzzy.test.ts` `maxEdits` table and `isClose` table (all rows): inputs changed shape from key strings to `ClosenessForm`; the expected values are unchanged. The `isClose` rows build forms with typed length equal to key length. Allowed by the ticket's "inputs change shape if the signature changes".
- `suggest.test.ts` and `match.test.ts`: new rows only, no edits to existing rows. `e2e/merge-suggestions.spec.ts` is untouched; I did not run it (acceptance-test's).

## Doc claims

- `README.md` Answer correction: "the tolerance grows with the length of the answer as typed, before plural or trailing-`e` stripping, and an answer under 4 typed characters is never close". True by `fuzzy.ts:maxEdits` (shorter typed length under 4 gives 0) and `normalize.ts:typedAnswer`.
- `fuzzy.ts:maxEdits`: "Edits allowed between two answers, by the shorter typed length: none under 4, one under 8, else two."
- `fuzzy.ts:ClosenessForm`: "An answer's normalizeAnswer key, and the length of its typedAnswer form."
- `normalize.ts:typedAnswer`: "normalizeAnswer's form without the plural and trailing-e stripping: the answer as typed, which closeness measures its length on." True: it is `contentWords(text).join("")`.
- `match.ts:closePairs`: "whose answers are close" (was "normalized answers").

## Pinned outputs

- `suggestEntry` with `krillin` listed and typed `krillions` returns `krillin` (pins the existing result; also `isClose` row "a longer word still allows one edit" and the `computeReveal` row `krillions`/`krillin`). This result is the same at base.

## Bug regression

Base SHA 2937be562803e9345cdc6ab55c76bbc60c78a0f1 (scratch `regress-SCH-079`, removed after). I copied `suggest.test.ts` and `match.test.ts` into it and ran `npx vitest run src/lib/game/suggest.test.ts src/lib/game/match.test.ts`. 8 failed and 82 passed. The failures, each on the assertion that checks the missing suggestion:
- suggest: `a typed 4 that keys to 3` (`bleu` to `blue`), the capitals row, `a typed 4 with a leading article` (`the bleu`), `a typed 4 plural against a typed 4 plural` (`cats` to `bats`), and `typed 8 with 7-character keys at distance 2` (`pinguens` to `penguins`).
- match: `a typed 4 pair that keys to 3`, `a typed 4 plural pair`, and `typed 8 with 7-character keys at distance 2`.

`fuzzy.test.ts` cannot compile its calls at base, since the signature changed, so I left it out.

## Mutation checks

`mutation-items.sh` line at the table's run: `at 352c7c8fc8ef7f744c4cf2a2666c0d225d6bb8ae 440c422a4097f2dd`. The final tip is 42e570f with hash `39f74623a29254ff`. The test changes since are two added `match.test.ts` rows ("an article is not counted in the typed length", "punctuation is not counted in the typed length"). I re-ran M9 for exactly those after copying the file in. I also deleted one redundant negative `isClose` row ("typed 7 at distance 2"), which no break failed and the existing "shorter key 7 at distance 2" row covers, so lines 82 and 83 are now 81 and 82; the breaks that failed them ran before the deletion and the assertions are unchanged. The listed items, which are all in `fuzzy.test.ts`, did not change.

Ran in the `mutate-SCH-079` scratch, provisioned with `npm ci` through `run.sh`. Each break was reset with `git checkout -- <file>`. The scratch was removed. `tree-record.sh` of the task checkout before and after: status listing empty (clean) both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (it was taken at the commit before the amend). Match.

Breaks:
- A1: `fuzzy.ts` `Math.min(a.typedLength, b.typedLength)` becomes `b.typedLength`.
- A2: same, becomes `a.typedLength`.
- A3: `shorter < 4` becomes `shorter < 5`.
- M1: `Math.min` becomes `Math.max`. This is the rejected alternative of taking the longer typed length.
- M2: typed length becomes key length. This is the base behavior.
- M3: `shorter < 4` becomes `< 3`.
- M4: `shorter < 8 ? 1` becomes `< 9`.
- M5: `typedAnswer` counts the article.
- M6: `typedAnswer` is singularized.
- M7: `suggest.ts` typed length taken from the key (base).
- M8: `match.ts` typed length taken from the key (base).
- M9: `match.ts` typed length taken from the displayed answer.
- M10: `suggest.ts` typed length taken from the raw text.
- M11: drops the `a.key !== b.key` guard.

| item | break | failing line |
|------|-------|--------------|
| fuzzy.test.ts:38 `maxEdits` assertion | A1 | fuzzy.test.ts:38 |
| fuzzy.test.ts:39 `maxEdits` reversed | A2 | fuzzy.test.ts:39 |
| fuzzy.test.ts:42 test "follows the typed length, not the key length" | M2 | fuzzy.test.ts:43 |
| claim row, :42 "follows the typed length" | M2 (key length, the base behavior) | fuzzy.test.ts:43 |
| claim row, :42 "not the key length" for the 8 band | M4 | fuzzy.test.ts:44 |
| fuzzy.test.ts:43 | A3 (and A1) | fuzzy.test.ts:43 |
| fuzzy.test.ts:44 | M4 | fuzzy.test.ts:44 |
| fuzzy.test.ts:66 `isClose` (key rows) | A1 | fuzzy.test.ts:66 |
| fuzzy.test.ts:67 reversed | A2 | fuzzy.test.ts:67 |
| fuzzy.test.ts:81 typed-length rows | A1, A3, M1, M2 | fuzzy.test.ts:81 |
| fuzzy.test.ts:82 reversed | A2 | fuzzy.test.ts:82 |
| new `suggest.test.ts` rows | M7 (base) fails the 5 positive rows; M1 fails the `cart` rows; M5 fails the article row; M10 fails the article and punctuation rows | suggest.test.ts:51 (the row's own assertion) |
| new `match.test.ts` rows | M8 (base) fails the 3 positive rows; M1 fails `cat`/`cart`; M3 fails the typed-3 rows; M9 fails the article and punctuation rows | match.test.ts:462 and 463 |

Rows of the new `suggest.test.ts` and `match.test.ts` tables did not appear as items in `mutation-items.sh`. I ran breaks on them anyway (above) and verified every added row fails under at least one break, except the `krillions` pin rows. Those pin an unchanged result, so no break of the new code fails them, and `krillions` keeps its result at base.

## Build, lint, codegen

- Codegen: none set.
- Build (`npm run build`): passes.
- Lint (`npm run lint`) and typecheck: pass with zero issues.
- Unit (`npm test`): 2058 passed, 63 skipped.

## Invariant check

- One server-side matching function: `isClose` stays one function applied identically to every pair in both call sites. `normalizeAnswer`, `answerKey`, and `buildAnswerIndex` are unchanged.
- Prompts stay hidden: `suggestEntry` still returns only the entry text.
- Room password gate: no read or auth path touched.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None beyond the ticket's bug.

## Out-of-scope findings

- The M3 design doc Fuzzy section ("All three functions take `normalizeAnswer` keys", `maxEdits` by `min(a.length, b.length)`) is now untrue. For the designer. CONTEXT.md line 61 is handled under On merge.

## Verdict
verdict: needs_review
tip: 42e570f7549ab08fff72bb79896e1538dbbdf20a
