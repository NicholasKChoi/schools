# SCH-062 acceptance-test 11

Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-062-lobby-tank-water-line, tip b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4.

## Tests written

None. The diff already adds `e2e/look-lobby-round.spec.ts` (tank height at 1/20/22 players and the 20-fish cap, both-theme fit with a long name, host lobby without a rotating line, bob and drift on API join, rotating line with and without reduced motion, round fit, water bar calm and red with the pulse only at 5 to 1 s, bubbles shown and hidden), and edits `long-text-wrap`, `answer-correction` and `answer-correction-api`. These cover each e2e criterion of the ticket, so I added nothing and committed nothing.

## Run

- `npx playwright install chromium` (through run.sh): ok.
- `npm run test:e2e` (the full suite, Playwright on port 3100 with its own dev server): 113 passed, 0 failed, 55.7 s. This includes all 7 tests in `look-lobby-round.spec.ts`, `long-text-wrap.spec.ts` and both answer-correction specs.
- `npm run lint && npm run typecheck && npm test`: lint and typecheck clean. Vitest had 55 files passed and 1798 tests passed (63 skipped).
- The task checkout is clean. No server is left running.

## Mutation checks

Not run in this gate. I wrote or changed no test, so there is no item of mine to check. The implementer's mutation records for the existing spec (rework 1 and 2) are what review 10 approved.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: b6d3b998ef27b42d98e9a8dbac2393f2101a5ba4
