# Suite report: batch-SCH-080-SCH-080

Scratch checkout: `suite-SCH-080-SCH-080` at `ca3e0353bff9c23250decee4d9e34a8edd902226` (branch `sch-080-pencils-down`, base `main`).

## Run

- Setup and unit (one run.sh call): `npx playwright install chromium && npm test`
  (`commands.acceptanceSetup` first, then `commands.unit`; `commands.codegen` is empty, so no codegen step).
- Dependencies: `npm ci` through run.sh, 451 packages installed, no error.
- Log: `$TMPDIR/suite-SCH-080-SCH-080/unit.log` (TMPDIR is `/tmp/claude-1000`).
- Result: exit 0. Vitest summary: `Test Files 66 passed (66)`, `Tests 2077 passed | 63 skipped (2140)`.
- Verdict comes from the full `commands.unit` run. No focused re-run was used for the verdict.
- `commands.build` and `commands.lint` were not run, since `commands.unit` is set.

## Skipped tests

All 63 skips are in two files that gate on Redis credentials. `REPO.md` `## Tooling gaps` names this as unavailable in the factory environment, with the same skip count ("about 63"). The skip is permitted and stated.

- `src/lib/store/redis.test.ts`: 58 tests, `describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)` (line 210).
- `src/lib/store/draft-store.test.ts`: 5 tests, `createRedisDraftStore on Redis` (Redis gate, same cause).

Cause for both: `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are not set in the factory environment. CI covers them.

## Tree

`git status --porcelain` after the run: clean (empty). No codegen ran, and `npm ci` left no tracked changes.

## Failures

None.

## Environment

- Runtime: node v24.22.2, npm 11.19.1. `REPO.md` `## Tooling gaps` states node v24 is on the default PATH, which matches.
- The repo declares no runtime version: no `engines` in `package.json`, no `.nvmrc`, no `.node-version`. Nothing to compare.
- `environment: ok`

## Verdict

verdict: PASS
sha: ca3e0353bff9c23250decee4d9e34a8edd902226
environment: ok
