# SCH-063 acceptance-test 9

Branch `sch-063-report-card`, tip `1be48244d5bb6e4675b3e7b7ac96d3f375684ead`, checked out in `worktrees/sch-063-report-card`. No commit made.

## Tests written

None. The diff's own `e2e/look-report-card.spec.ts` covers criteria 10, 11, and 12 through the real page and API:

- 30 players fit one 375x667 screen in both themes, with every mark on screen. It asserts 30 rows, 2 columns, a slash, `+N`, both labels, and the pill. It then checks the card bottom at or above 667 px, no internal scroll, `expectFitsBothThemes`, and reduced motion.
- A full room of `MAX_PLAYERS` players with `NAME_MAX_LEN` names fits in both themes, shows every name in full, and keeps the pill and count on one line.

Criteria 1 to 9 are unit-level contracts (`fish-tally`, `superlatives`, `summary-view`, `room-screen` tests) that the implementer wrote and that review checked. Nothing about them is left for the e2e boundary to cover.

## Runs

- `npx playwright install chromium` (provisioning): ran.
- `npm run test:e2e` over the whole suite: 123 passed in 33.6 s, 0 failed. This includes both `look-report-card.spec.ts` tests, `long-text-wrap.spec.ts`, and every other existing spec (criteria 10 to 13).
- `npx vitest run src/components/fish src/components/room`: 17 files, 318 passed.
- Lint and typecheck were not rerun, since no file changed and review ran both clean at this tip.
- Port 3100 is free after the runs, and I started no other process.

## Mutation checks

I added no test, row, or assertion, so no break was owed. I created no `mutate-<id>` scratch and edited nothing. `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, with an empty status listing. The two outputs match. The spec's and unit tests' own mutation records are implementer reports 5 and 7, which review 8 verified.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: 1be48244d5bb6e4675b3e7b7ac96d3f375684ead
