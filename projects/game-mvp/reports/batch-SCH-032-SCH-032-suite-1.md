# Suite report: batch SCH-032-SCH-032 (suite-1)

**Verdict: PASS** (with a note: 58 Redis integration tests skipped, see Environment)

- Top-of-stack branch: `sch-032-host-controls-ui`
- Branch SHA tested: `c5e39991ca9833d945dfe538ac1067fa552df587`
- Base: `origin/main`
- Scratch checkout (removed after this report): `/home/choin/git/schools/.claude/code-factory/worktrees/suite-SCH-032-SCH-032`
- Full unit log: `/tmp/claude-1000/suite-SCH-032-SCH-032/suite-SCH-032-SCH-032.unit.log`

## Command run

`commands.unit` = `npm test` (`vitest run`), run in full through `run.sh`. The verdict comes from the full run, not a subset.

Summary line:

```
Test Files  36 passed (36)
     Tests  1200 passed | 58 skipped (1258)
```

No failures.

## Other steps

- `commands.acceptanceSetup`: empty, not run.
- `commands.codegen`: empty, not run.
- `npm ci` ran first in the scratch (436 packages, 0 vulnerabilities).
- `git status --porcelain` after the run: clean (empty). No dirty-tree CI failure.
- `commands.build` and `commands.lint` were not run. The unit command is set, so the fallback did not apply.

## Failures

None.

## Environment

- Runtime: installed Node v24.22.2, npm 11.19.1. REPO.md declares Node v24 on the default PATH and no `.nvmrc`, `.node-version`, `engines`, or other version file exists in the checkout. No mismatch.
- `@types/node` is pinned at `^20` in devDependencies while the runtime is Node 24. This is a type-package version, not a runtime declaration, so it is not reported as a mismatch.
- Skipped tests: 58 tests are skipped by design. `src/lib/store/redis.test.ts:210` uses `describe.skipIf(!testUrl || !testToken)` and needs `REDIS_TEST_URL` and `REDIS_TEST_TOKEN`, which are not set in this run. The Redis store integration suite therefore did not execute here. The `compose.redis-test.yaml` stack was not started. Classification if it were a failure would be environmental. The unit suite itself is green. A run with the Redis test env set would cover that suite.
