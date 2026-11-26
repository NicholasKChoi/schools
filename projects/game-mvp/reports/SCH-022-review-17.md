# SCH-022 review 17 (delta mode)

Verdict: APPROVE

Tip: 67652377104c587dfd49ac9806a8a07adf6455c0, unchanged from review-15. The rework (implementer-16) changes no code. I did not run the linter or the review bot. Review-15 found no blocking findings there.

## Blocking findings

None. Both review-15 findings are resolved by the recorded evidence.

1. `match.test.ts:218` (was missing a break). Resolved. Implementer-16 break 1 sets each group's heading to the alphabetically lowest readable form among its members.
   - Line 217 (`Taco`, `tacos`) passes under it, since the lowest form is "taco", the first member's form.
   - Line 218 (`tacos`, `Taco`) fails on that line: expected `["tacos","tacos"]`, received `["taco","taco"]`.
   - The line numbers match the file at the tip: 217 and 218 are the two assertions.
   - The break was reset and the diff was clean.
2. `match.test.ts:211-213`, the "n: key" claim in the test name. Resolved. Implementer-16 break 2 sets `match.ts:85` to `heading = answerKey(first, index)`.
   - The test fails on line 213: expected `["the big apple","the big apple"]`, received `["n:bigappl","n:bigappl"]`.
   - The key is `n:bigappl`, not the `n:bigapple` review-15 guessed. The name's "n: key" claim stays correct and no rename is needed.
   - The break was reset and the diff was clean.

The recorded tree hash is the same before and after, and the checkout HEAD is the approved tip. The production code, `match.ts:78-89` (heading loop: `readableAnswer(first) || first`), is the code those breaks were run against.

## Spec gaps

None.

## Acceptance criteria

- Criterion 10 (a failing break for every item of the checked unit) now passes.
- All other criteria passed review-15 and the code is unchanged.

## Invariants

No change since review-15.

## Bot reconciliation

No change since review-15.

## Non-blocking notes

The review-15 notes still stand. I did not re-check them.

## Coverage

I read the implementer-16 and review-15 reports, and `match.test.ts:205-220` and `match.ts:78-90` at the tip. I did not re-run anything.
