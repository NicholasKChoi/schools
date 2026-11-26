# SCH-022 spec gate (report 8)

**Verdict: READY**

Re-spec check after report 6 and ticket report 7. Read at `origin/main` plus the SCH-021 branch tip (`origin/sch-021-no-answer-counts-as-schooled`). `ticket-lint.py` printed no errors or warnings.

## Report 6 gaps

1. Unschooled leak criterion: fixed. Criterion 7 now checks the `heading` property on unschooled and no-answer entries and says explicitly it is not a search of the serialized reveal. The separate leak criterion no longer forbids the unschooled entry's own `answer`.
2. Contracts and docs: fixed. Scope fixes `readableAnswer(text: string): string`, and the design-doc update list includes the Contracts row for `normalize.ts` with `match.ts` as a consumer.

## Checked, no new gap

- Grounded scope: `normalizeAnswer`, `computeReveal`, `displayText`, `answerKey` and `buildAnswerIndex` exist on the SCH-021 tip as described.
- Group members share one strict key. An `a:<i>` group matches a single list index, and an `n:` group shares its normalized text. So "first member's readable form" is well defined.
- The empty-readable rule holds. The readable form is empty exactly when `normalizeAnswer` is empty, because `singularize` never reduces a non-empty word to empty.
- No criterion pins a stale number or list. Expected values are rules or properties, and the example inputs are inputs.
- Existing-test rule in Scope covers the tests that depend on the change (previous search stands: `match.test.ts` leak test, `reveal-view.test.tsx`, `room-screen.test.tsx` `Schooled!` counts).
- Open questions: none. Risk `standard` is correct: no `criticalPaths` or strong-model trigger, and matching output is unchanged. On merge is `none`. There is no trust-boundary input, no new rule exceptions, and no throwaway overlap with SCH-023.

## Notes

- Criterion 9 (stored reveal without `heading`) needs a fixture that lacks `heading`. The primary-path criteria need a fixture that carries it. The implementer should keep both, not only the fallback.
