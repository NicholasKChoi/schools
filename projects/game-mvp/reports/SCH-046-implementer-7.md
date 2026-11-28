# SCH-046 implementer report (rework 1)

- Ticket SCH-046 (Bug), branch `sch-046-user-text-wraps-by-default`, tip `62af4aec456a42935a56fe5ee7fb7f8be77c1389` (unchanged, no new commit), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-046-user-text-wraps-by-default`.

## Rework checklist

- [x] e2e/long-text-wrap.spec.ts:76 - re-ran the reveal-state mutation against the current tip. Break: `src/components/room/reveal-view.tsx:87` (`SchooledSection` heading `<h3>`) `text-lg font-bold` -> `text-lg font-bold wrap-normal`. Result: fails at `expect(scrollWidth).toBeLessThanOrEqual(clientWidth)`, `e2e/long-text-wrap.spec.ts:18` (received 745, expected <= 375), called from `:76`. The break still fails, so no code changed.

A first attempt broke line 46 (`RejectedSection` heading) by mistake; the test passed, as expected, because that section is not rendered in this flow. I reset it and broke line 87.

## Mutation check

Ran in the `mutate-SCH-046` scratch (removed afterwards), provisioned with `npm ci` and `npx playwright install chromium` through run.sh. The command was `npx playwright test e2e/long-text-wrap.spec.ts --reporter=line`.

`tree-record.sh` on the task checkout, before and after: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, matching.

| Item | Break | Failing assertion |
|---|---|---|
| spec:18 scrollWidth <= clientWidth, reveal | `reveal-view.tsx:87` heading `wrap-normal` | :18, called from :76 |

The other rows of the earlier mutation table are unchanged by this pass: `:18` called from `:41`, `:57`, and `:64` sit above the one-line `group` locator edit and keep their line numbers. The assertions at `:73` (heading visible) and `:75` (name in the heading's section) were recorded against these same lines in implementer-5 and were not re-run here.

## Other

- Files touched: none. Pre-existing tests edited: none. Doc claims: none. Unverified assumptions added: none. Out-of-scope findings: none.
- Codegen, build, lint, and unit results are as in implementer-5; no code changed.

## Verdict
verdict: needs_review
tip: 62af4aec456a42935a56fe5ee7fb7f8be77c1389
