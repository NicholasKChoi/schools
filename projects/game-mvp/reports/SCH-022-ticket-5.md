# SCH-022 ticket author report 5 (re-spec 2)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-022-reveal-group-sections-with-answer-heading.md

## Summary
Owner answers folded in: Q23 (heading derives from normalization, never the host's list text or a raw player text) and Q24 (readable form that keeps spaces).
- Scope adds an exported function beside `normalizeAnswer` in `src/lib/game/normalize.ts` (for example `readableAnswer`). It folds accents, case, "&" to "and", punctuation and whitespace, keeps single spaces, and leaves plurals, leading articles and trailing letters as typed. It is empty exactly when `normalizeAnswer` is empty. The folding steps are shared, not copied.
- `computeReveal` sets `heading` to the readable form of the group's first member's answer in join order. Members share a strict key but can have different readable forms ("Taco" and "tacos"), so the first member's form is the one rule that gives a single value per group. If the readable form is empty, the heading is that member's display text.
- `normalizeAnswer`'s output is unchanged for every input and stays the only matching function. The existing `normalize.test.ts` assertions pass unedited; readable-form tests are new.
- Criteria: three new ones for the readable form (spaces and tidying, plurals/articles/trailing letters untouched, empty exactly when the strict form is), and the heading criteria retagged `(respec 2)` for the readable form. Open questions are none. Re-spec 2 history is appended.
- LOC estimate is now 90 (was 50). Dependency is still SCH-021.

## Risk
Stays `standard`. I checked the `strongModelTriggers` in PROJECT.md and INVARIANTS.md against the change.
- It adds a function beside the shared normalizer and does not change `normalizeAnswer`. The criterion that the existing normalize tests pass unedited guards that.
- No invariant-guarded behavior changes: the heading is derived only from player text, so no accepted-answer text reaches the reveal.
- `RevealEntry.heading` is an optional, additive field, so no current caller breaks.
- Estimated business logic is about 90 lines, far under the 250-line trigger.
- If the implementer rewrites `normalizeAnswer` rather than extracting shared steps, treat that as a review focus.

## Split
Not needed. The readable form is about 25 lines in one module with no other consumer. A split (a new ticket that SCH-022 depends on) is only worth it if the owner wants the readable form reused elsewhere.

## Checks
- Risk is `standard`, so the spec-gate self-check is skipped.
- I searched for `normalizeAnswer` callers (match.ts, service.ts, normalize.test.ts, server-only-boundary.test.ts); none depends on the new function.
- `ticket-lint.py --spec` against origin/main printed nothing.
- Diagram: none; the "no diagram required" sentence stays.

## For the manager
- The M1 design doc in the state dir needs two updates: the `RevealEntry` type block and the normalization description. Scope names both.
- SCH-023 (depends on SCH-022) still has the stale text noted in report 4. It needs a re-spec to match the heading rule here.
- Suggested PROJECT.md Decisions line: "2026-11-25: A schooled group's reveal heading is a readable normalized form of the group's first answer; the host's accepted-answer text never appears on the reveal."
