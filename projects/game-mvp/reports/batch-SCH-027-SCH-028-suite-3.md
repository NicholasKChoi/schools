# Suite report: batch SCH-027-SCH-028 (scratch suite-SCH-028)

Verdict: PASS

- Branch: sch-028-reveal-review-controls
- Tip SHA: 5f80411be8347272abed198d840b75c282563caf
- Base: main
- Scratch: /home/choin/git/schools/.claude/code-factory/worktrees/suite-SCH-028 (detached at the tip SHA)
- Command: `npm test` (commands.unit, run through run.sh, full suite)
- Log: /tmp/claude-1000/suite-SCH-028/suite-SCH-028.unit.log

## Result

```
Test Files  34 passed (34)
     Tests  959 passed | 58 skipped (1017)
```

No failures.

## Skipped tests

58 tests are skipped by design. All are in `src/lib/store/redis.test.ts:210`, a `describe.skipIf(!testUrl || !testToken)` block for `createRedisRoomStore` against a live Redis. The suite ran without the Redis test credentials, so this block is not exercised. This is environmental, not a failure. Running it needs `compose.redis-test.yaml` (`npm run redis-test:up`) and the test URL and token, which this run did not set up.

## Tree state

`git status --porcelain` after the run was empty. The tree is clean.

## Environment

- Node v24.22.2, npm 11.19.1. package.json declares no `engines`, and there is no `.nvmrc`, `.node-version`, or `.tool-versions`. REPO.md says node v24 is the expected runtime, so there is no mismatch.
- Install: `npm ci` (added 436 packages, 0 vulnerabilities). Warning only: eslint@9.39.5 is deprecated upstream.
- commands.shellSetup, acceptanceSetup, and codegen are all empty in REPO.md, so none were run.
- No playwright or dev servers were started. No processes to stop.
