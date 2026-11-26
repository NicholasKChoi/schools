# Suite report: batch SCH-023 (branch sch-023-fun-phrase-per-schooled-group)

Verdict: PASS

- Command run: `npm test` (`commands.unit`, run through run.sh, full suite)
- Summary line: Test Files 33 passed (33); Tests 802 passed, 58 skipped (860); Duration 10.08s
- Branch: sch-023-fun-phrase-per-schooled-group
- Branch SHA: a18874f1fa5f57379c738f5630f0e17d80d24ed2
- Log: /tmp/claude-1000/suite-SCH-023-SCH-023/suite-SCH-023-SCH-023.unit.log
- Tree after run: clean (`git status --porcelain` empty)
- Install: `npm ci` ran in the scratch checkout before the suite (436 packages, 0 vulnerabilities). `commands.codegen` and `commands.acceptanceSetup` are empty, so neither ran.

## Skipped tests (environmental, not a failure)

58 tests skipped. The only skip guard in `src` is `describe.skipIf(!testUrl || !testToken)` in `src/lib/store/redis.test.ts:210`, which needs `REDIS_TEST_URL` and `REDIS_TEST_TOKEN`. Neither is set in this run, so the Redis store suite did not execute. Running it needs the `redis-test:up` compose service and the two env vars. This gap is not caused by the diff.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 (on PATH).
- Declared: no `engines` in `package.json`, and no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. REPO.md names node v24 as the runtime. No mismatch.
- `commands.shellSetup` is empty, so run.sh loaded nothing extra.

## Failures

None.
