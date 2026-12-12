# Suite report: batch-SCH-086-SCH-086 (SCH-086, docs only)

## Run

- Scratch checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/suite-SCH-086-SCH-086`, created with `checkout.sh scratch` at SHA `e69b7443126b52d90df8618264a5ea2534f8fd99`, top branch `sch-086-document-late-join-rule`.
- Setup and command: `commands.acceptanceSetup` (`npx playwright install chromium`) ran first, then `commands.unit` (`npm test`, which runs `vitest run`) as one `run.sh` call. `commands.codegen` is empty, so it was skipped. Dependencies were installed first with `npm ci` through run.sh (451 packages, lockfile install).
- Log: `$TMPDIR/suite-SCH-086-SCH-086/unit.log`. A verbose per-test listing was also written to `$TMPDIR/suite-SCH-086-SCH-086/verbose.log` to identify skips.
- Summary line: `Test Files 66 passed (66)`, `Tests 2122 passed | 68 skipped (2190)`.
- Tree check: `git status --porcelain` is empty after codegen and after the test runs. The untracked `node_modules` is gitignored and does not count.
- Diff under test: `git diff --stat HEAD~2 HEAD` shows `README.md` only (22 insertions). The branch's recent commits are documentation only.

## Skipped tests

All 68 skips are in the two Redis store suites. Both use `describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)`:

- `src/lib/store/redis.test.ts`: 63 tests. Cause: `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are unset.
- `src/lib/store/draft-store.test.ts`: 5 tests. Cause: the same two variables are unset.

REPO.md `## Tooling gaps` names these variables as never set by the factory, and says CI covers these suites. That is a permitted, stated cause (common.md, Tests), so the skips do not change the verdict. The count of 63 matches REPO.md's "about 63 skips". The 5 draft-store skips share the same cause; REPO.md names `draft-store.test.ts` among the suites that need those variables.

## Environment

- Runtime: Node v24.22.2, npm 11.19.1, run through run.sh.
- Declared version: none. `package.json` has no `engines` field, and there is no `.nvmrc`, `.node-version`, or `.tool-versions` in the repo. There is nothing to mismatch.
- Install command, for reference: `npm ci` (run through run.sh).
- `npm ci` reported 2 vulnerabilities (1 low, 1 critical) and an eslint deprecation warning. These are dependency advisories, not test failures, and this docs-only diff does not touch them.

## Result

PASS. Every non-skipped test passes. The only skips are the documented Redis-credential skips.

## Cleanup

The scratch checkout is removed with `checkout.sh remove` after this report is written. A failed remove is deferred cleanup.

## Verdict

verdict: PASS
sha: e69b7443126b52d90df8618264a5ea2534f8fd99
environment: ok
