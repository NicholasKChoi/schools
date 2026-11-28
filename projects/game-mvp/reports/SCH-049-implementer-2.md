# SCH-049 implementer report

- Ticket: SCH-049. Branch: sch-049-merge-suggestions-spec-fix. Tip: d5b6edb680487fc68467863505efcec92c9bb1df (base 88b16f3c, origin/main).
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-049-merge-suggestions-spec-fix

## Files touched
- e2e/merge-suggestions.spec.ts: `playRound` resubmits the suggested entry name when an answer post returns `{ suggestion }`, asserts the resubmit is 200 and not a suggestion, and returns `corrections` (player name to entry). The listed test asserts `corrections` equals `{ Player1: "krillion" }`, keeps the 3-entry count and no-`suggestions` check, and asserts Player1 shares Player0's group and Player2 does not.

## Tests
- Acceptance spec: `npx playwright test e2e/merge-suggestions.spec.ts` (via run.sh, after `npx playwright install chromium`): 6 passed.
- `npm run lint`, `npm run typecheck`: clean. `npm test`: 1567 passed, 63 skipped (44 files). Build not run (test-only change, no product code).
- Pinned output: entry count 3 in the listed case (one entry per player), inputs `krillion`, `krillin` (corrected to `krillion`), `plankton`, listed entry `krillion`.
- No pre-existing test edited beyond the ticket's named test; other tests and all titles unchanged (they pass).

## Bug regression
- Base SHA 88b16f3c, spec from origin/main run in scratch: `npx playwright test e2e/merge-suggestions.spec.ts -g 'no pair for unrelated'`. Failed at spec.ts:84 with `TypeError: Cannot read properties of null (reading 'entries')`, the `reveal` null from the ticket. It passes after the change.

## Doc claims
None added. No comments written.

## Mutation checks
Run in the `mutate-sch-049` scratch, provisioned with `npm ci` and `npx playwright install chromium`. `tree-record.sh` on the task checkout before: ` M e2e/merge-suggestions.spec.ts`, hash 6b9c42cc4f06b83634ffb4142f71a6d9fe76a022. It was taken again after the scratch was removed and before the commit: same listing and hash.

| Item | Break | Failed at |
|---|---|---|
| spec:40 (resubmit status 200) | resubmit posts roundIndex 5 | spec:40 |
| spec:41 (resubmit not a suggestion) | resubmit sends the typed text again, so it gets a suggestion again | spec:41 |
| spec:91 (corrections) | typed `krillin` replaced by `plankton` (not close) | spec:91 |
| spec:91 (corrections) | recorded correction set to the typed text | spec:91 |
| spec:95 (same group) | resubmit sends `plankton`, so the corrected player's answer is stored as something else (the rejected "stored as typed, not grouped" alternative) | spec:95 |
| spec:96 (plankton in other group) | third typed answer changed to `krillion` | spec:96 |

## Verdict-related notes
- Invariant check: no product code changed; no invariants touched.
- Unverified assumptions added: none.
- Out-of-scope findings: none.

## Verdict
verdict: needs_review
tip: d5b6edb680487fc68467863505efcec92c9bb1df
