# Suite report: batch SCH-061-SCH-061

Branch: sch-061-reveal-schools (top of stack), base main
Scratch checkout: suite-SCH-061-SCH-061 at 264ee09381cdc88f2e451ded2f8be5f8ffd07a45

## Commands run

- `npm ci` through run.sh (dependency install in the scratch). Installed 446 packages, 0 vulnerabilities.
- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` run with the unit command, as `npx playwright install chromium && npm test` in one run.sh call (shellSetup loaded). Log: `$TMPDIR/suite-SCH-061-SCH-061/unit.log` (`/tmp/claude-1000/suite-SCH-061-SCH-061/unit.log`).
- `commands.unit` (`npm test`, `vitest run`), full suite, not a subset.

Summary line: `Test Files  54 passed (54)`, `Tests  1783 passed | 63 skipped (1846)`, duration 24.25 s.

## Skipped tests

63 skipped, all Redis-gated (`describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)`, per the `Tooling gaps` section of REPO.md, a named factory-environment unavailability):

- `src/lib/store/redis.test.ts`: 58 tests
- `src/lib/store/draft-store.test.ts`: 5 tests (`createRedisDraftStore on Redis`)

Cause for all 63: `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are not set in the factory environment. The owner has accepted this as a known tooling gap; CI covers these tests. Classified environmental, not a BLOCKER.

## Git status

`git status --porcelain` on the scratch after the run: clean (no output, exit 0). HEAD is 264ee09381cdc88f2e451ded2f8be5f8ffd07a45.

## Environment

- Installed Node: v24.22.2 (default PATH, through run.sh).
- Declared runtime: none. The repo has no `engines` field in `package.json`, and no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. No version check is possible, so no mismatch is reported.

## Failures

None.

## Verdict result

PASS: the full unit command passed with no failing tests. The only skips are the 63 Redis-gated tests above, which the owner has accepted as environmental.

## Verdict

verdict: PASS
sha: 264ee09381cdc88f2e451ded2f8be5f8ffd07a45
environment: ok
