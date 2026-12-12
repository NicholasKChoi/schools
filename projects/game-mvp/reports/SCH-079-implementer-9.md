# SCH-079 implementer report 9 (Rework 1)

- Ticket: SCH-079. Branch: sch-079-short-answer-typo-suggestion. Tip: 1bd048456e56da0a46427652da72495c0a3b218e (one commit on top of 42e570f).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-079-short-answer-typo-suggestion
- `checkout.sh task` reused the checkout at 42e570f. The checkout held no `origin/<branch>` ref, so no own-commit check applied.

## Rework checklist

- [x] Mutation check re-run at the final tip (see Mutation checks).
- [x] `src/lib/game/fuzzy.test.ts:76`: row renamed to `["an article is not counted", "the cat", "cart", false],`.
- [x] `src/lib/game/match.ts:64`: the line is now exactly `/** Every pair of unlisted groups whose answers are close, each once with a < b, sorted. */`.
- [x] `README.md:215`: the line is now exactly ``groups, meaning groups that match no listed entry or alias, whose answers are close by `isClose`. A``.

## Files touched

- `src/lib/game/fuzzy.test.ts`: row name only.
- `src/lib/game/match.ts`: `closePairs` doc comment only.
- `README.md`: one line of the "At the reveal" paragraph.

## Tests

`npm test`: 66 files passed, 2057 passed, 63 skipped (Redis, environmental). Only a row name and two doc lines changed, so the invariants the tests encode are as in report 7. No acceptance spec was added or edited.

## Pre-existing tests edited

None beyond the row rename in `fuzzy.test.ts` (a row this ticket added; no assertion or value changed).

## Doc claims

- `match.ts:closePairs`: "Every pair of unlisted groups whose answers are close, each once with a < b, sorted." True: `closePairs` filters to unlisted heads and calls `isClose` on forms.
- `README.md` At the reveal: "whose answers are close by `isClose`". True: `closePairs` calls `isClose` (`fuzzy.ts`).

## Pinned outputs

None new. The `krillions`/`krillin` pin is unchanged from report 7.

## Bug regression

Unchanged from report 7 (base 2937be562803e9345cdc6ab55c76bbc60c78a0f1; 8 of the new suggest and match rows fail there). This pass changed no production code.

## Mutation checks

`mutation-items.sh` line: `at 1bd048456e56da0a46427652da72495c0a3b218e bfe0e6f2849915fe`. It prints nine items, all in `fuzzy.test.ts` (38, 39, 42, 43, 44, 66, 67, 81, 82). The row rename is a table-row name, which the script does not list as its own item; I broke it separately (M5).

Ran in the `mutate-SCH-079` scratch, provisioned with `npm ci` through `run.sh`. Each break was reset with `git checkout -- <file>` and `git diff --exit-code` before the next. The scratch was removed. `tree-record.sh` of the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. The two match.

Breaks (the test run for each was `npx vitest run src/lib/game/fuzzy.test.ts`):
- A1: `fuzzy.ts:28` `Math.min(a.typedLength, b.typedLength)` becomes `b.typedLength`. Failed 38, 43, 66, 81.
- A2: same, becomes `a.typedLength`. Failed 39, 67, 82.
- A3: `fuzzy.ts:29` `shorter < 4` becomes `shorter < 5`. Failed 38, 43, 66, 81.
- M1: `Math.min` becomes `Math.max` (the rejected alternative, the longer typed length). Failed 38, 43, 66, 81.
- M2: typed length becomes key length (the base behavior). Failed 38, 43, 81.
- M4: `fuzzy.ts:30` `shorter < 8` becomes `shorter < 9`. Failed 38, 44, 66, 81.
- M5: `normalize.ts` `typedAnswer` stops dropping the leading article (`words(text).join("")`). Failed 81, on the "an article is not counted" row only.

| item | break | failing line |
|------|-------|--------------|
| fuzzy.test.ts:38 `maxEdits` assertion | A1 | fuzzy.test.ts:38 |
| fuzzy.test.ts:39 `maxEdits` reversed | A2 | fuzzy.test.ts:39 |
| fuzzy.test.ts:42 test "follows the typed length, not the key length" | M2 | fuzzy.test.ts:43 |
| claim row, :42 "follows the typed length" | M2 (key length, the base behavior) | fuzzy.test.ts:43 |
| claim row, :42 "not the key length" for the 8 band | M4 | fuzzy.test.ts:44 |
| fuzzy.test.ts:43 | A3 | fuzzy.test.ts:43 |
| fuzzy.test.ts:44 | M4 | fuzzy.test.ts:44 |
| fuzzy.test.ts:66 `isClose` (key rows) | A1 | fuzzy.test.ts:66 |
| fuzzy.test.ts:67 reversed | A2 | fuzzy.test.ts:67 |
| fuzzy.test.ts:81 typed-length rows | A1, A3, M1, M2, M4 | fuzzy.test.ts:81 |
| fuzzy.test.ts:82 reversed | A2 | fuzzy.test.ts:82 |
| fuzzy.test.ts:76 row "an article is not counted" | M5 | fuzzy.test.ts:81 (the row's own failure) |
| shorter-not-longer choice (rejected alternative) | M1 | fuzzy.test.ts:43 |

## Build, lint, codegen

- Codegen: none set.
- Build (`npm run build`): passes.
- Lint and typecheck (`npm run lint && npm run typecheck`): pass with zero issues.
- Unit (`npm test`): 2057 passed, 63 skipped.

## Invariant check

Unchanged from report 7: one `isClose` for both call sites; `normalizeAnswer` untouched; the suggestion returns only the entry name; no read or auth path touched.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None beyond the Rework 1 items.

## Out-of-scope findings

- The M3 design doc Fuzzy section still describes keys and `min(a.length, b.length)`. For the designer (as in report 7).

## Verdict
verdict: needs_review
tip: 1bd048456e56da0a46427652da72495c0a3b218e
