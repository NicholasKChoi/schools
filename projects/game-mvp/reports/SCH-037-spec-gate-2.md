# SCH-037 spec gate (report 2)

**Verdict: NEEDS_SPEC**

ticket-lint (graph and spec at origin/main): no errors, no warnings.

## Gaps

1. **Acceptance criteria, third criterion (round due between attempts) - ambiguous, and it can hold at the base or be unsatisfiable - unmarked.**
   - The criterion says "the other call's write lands before the removal's first swap, as `setupInterleaved` does".
   - `setupInterleaved` runs the hook inside `swapRoom`, after `removePlayer`'s finalize and guard checks have already run.
   - Case A: the hook's write is an answer or a clock change that makes the round due. Answers never bump the room doc version, so the removal's swap still wins on the due `answering` doc. Neither "finalize in each attempt" nor "check due after finalize" can stop it, because the check ran before the hook. The criterion "never applied to the due answering doc" cannot be met, and the ticket does not say this window is accepted.
   - Case B: the hook's write is a finalize by another call (for example `getRoomView`). The removal swap is lost and the retry reloads a `revealed` doc. That already works at the base, so the test cannot fail.
   - The case that distinguishes the fix is a lost swap after which the reloaded doc is `answering` and due. It needs a hook that both bumps the room version (for example another player's removal) and makes the round due, with the round not due at the first check. The ticket's Context names this path ("re-reads the doc on every lost swap"), but no criterion states it.
   - Fix: rewrite the criterion to name that setup and the property: the retry finalizes the due doc before any removal swap, and the final reveal contains the removed player's no-answer entry. Add to Scope or Out of scope that a round becoming due with no version change between the last due check and a winning swap is an accepted residual window, and drop "never" wording that claims otherwise (the title and the first Scope bullet).
   - This is the retry-path ordering hotspot of a `high` ticket (item 16), so it needs a test that can fail.

## Checked and fine

- Grounded scope: `removePlayer`, `finalizeRound`, `roundIsDue`, `storeReveal`, `removeFromRoom` (`src/lib/game/rules.ts`), `setupInterleaved` and the "round already due" rows all exist at origin/main. The Context claims match the code: `removeFromRoom` drops the id from `round.playerIds` only while `answering`, and `storeReveal` filters players by `round.playerIds`. The `finalizeRound` give-up and the `removePlayer` comment text match.
- Existing tests: the other `calls.swapRoom` count assertions at lines 969, 1005, 1296, 1997, 2139, 2556 and 2602 belong to other host actions. The `removePlayer` count test (line 1656) runs on a `revealed` room, so it is unaffected. Scope's rule for existing tests is adequate.
- Docs: README has no removal text, so no doc becomes stale. The `removePlayer` comment is in Scope.
- Risk `high` is justified (new concurrency). Criteria 1 and 2 give tests that fail on a lost-swap ordering break and on dropping the id before the reveal.
- Invariants, dependencies, size (about 15 LOC), diagrams, On merge, Unverified assumptions (none needed) and rule exceptions (none added): no issues.

## Notes

- The TASK-GRAPH row for SCH-037 has an empty Component, while the ticket says `web-app`. The manager should reconcile this.
- The `Docs:` line reads `none, \`Document that ...\``. It is odd, but lint accepts it. Consider plain `none`.
- Criterion 1 should say the test makes the target the non-answerer. The two "round already due" setups (everyone else answered, deadline plus grace passed) can be reused.
