# SCH-049 acceptance-test 4

Branch sch-049-merge-suggestions-spec-fix, tip d5b6edb680487fc68467863505efcec92c9bb1df.

## Tests written

None. The diff edits `e2e/merge-suggestions.spec.ts`, and that spec covers every ticket criterion through the API boundary. It records the correction, resubmits the entry name, and asserts the grouping and the absence of `suggestions`. No test was added and no commit was made.

## Run

`commands.acceptanceSetup` ran (`npx playwright install chromium`). Then I ran `e2e/merge-suggestions.spec.ts`, `e2e/answer-correction-api.spec.ts` and `e2e/answer-correction.spec.ts` with Playwright through run.sh. The harness booted its own dev server. 16 of 16 passed, including "no pair for unrelated answers, and none for an answer close to a listed form". `npm run lint && npm run typecheck` passed.

## Mutation checks

These ran in the `mutate-SCH-049` scratch. I provisioned it with `npm ci` and `npx playwright install chromium`, both through run.sh. I ran only the target test, with `-g "no pair for unrelated"`. I checked the spec's assertions, since I added none.

- `src/lib/game/suggest.ts:38`: `suggestEntry` broken to `return null`, so no correction is offered. The listed-case assertion `expect(listed.corrections).toEqual({ Player1: "krillion" })` failed, with expected a Player1 entry and received `{}`. The file was reset with `git checkout`, and `git diff --exit-code` was clean.
- `e2e/merge-suggestions.spec.ts:87`: the typed answer `krillin` swapped for `octopus`, which is not close to the listed entry. The same `corrections` assertion failed. The file was reset.

The grouping assertions (`byName.Player1.group` equals `byName.Player0.group`) and the absent-`suggestions` assertion got no break of their own. I did not run a mutation for them.

Tree record of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, identical both times. The status listing was empty. The scratch was removed.

## Criteria not expressible

None.

## Verdict
verdict: PASS
tip: d5b6edb680487fc68467863505efcec92c9bb1df
