# SCH-023 spec gate (report 7, after Re-spec 3)

Verdict: READY

`ticket-lint.py --graph --spec origin/main` printed no errors or warnings. The earlier code reads in report 5 (origin/main files and the SCH-021/SCH-022 end states as written) still hold; this pass re-checked only the Re-spec 3 changes.

## Previous gaps

1. Seed criterion (mechanical): fixed. Scope now says the phrase module exports the seed builder next to the pick. The seed criterion asserts the builder's strings are pairwise distinct, covers colliding triples and the no-answer marker against group numbers, and no longer compares picked phrases.
2. Derived-text criterion (mechanical): fixed. It is now over the group's raw and readable answers, with fixture answers that are not substrings of any list entry. It no longer reads SCH-022's heading field, so it agrees with Scope's "does not read or depend on where SCH-022 places the heading".

## Notes folded in

- The no-answer heading wording now matches SCH-022 ("client text saying the players gave no answer").
- The list must avoid `K2`, `Lhotse`, `a:0`, matching the existing leak test.

## Gaps

none

## Notes

- Neither SCH-021 nor SCH-022 is integrated, so the SCH-022 end state is taken from its ticket. If SCH-022 changes the heading contract, SCH-023 only needs its prose paragraph restated; no criterion depends on the heading field.
