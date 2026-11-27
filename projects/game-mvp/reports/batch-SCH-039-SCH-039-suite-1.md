# Suite report: batch-SCH-039-SCH-039 (suite-1)

Verdict: **PASS**

- Top-of-stack SHA: e6a935743f4e02a67e5a7c5b35aea104fcb1f32c
- Branch: sch-039-playwright-acceptance-harness (base main)
- Scratch: suite-SCH-039-SCH-039 (created at the SHA, removed at the end of the run)

## Commands run

- `commands.acceptanceSetup`: empty, not run.
- `commands.codegen`: empty, not run.
- `commands.unit` (`npm test`, run through run.sh): full suite, run once.
  - Log: `$TMPDIR/suite-SCH-039-SCH-039/suite-SCH-039-SCH-039.unit.log`
  - Summary line: `Test Files  36 passed (36)`, `Tests  1205 passed | 58 skipped (1263)`, Duration 23.90s.
  - Exit status was not captured separately (the command was piped through tee). The summary shows zero failed tests.
- `git status --porcelain` after the run: clean (no output).

## Skipped tests

58 tests are skipped. The only skip in `src` is `src/lib/store/redis.test.ts:210`, `describe.skipIf(!testUrl || !testToken)("createRedisRoomStore on Redis")`. It skips because no Redis test endpoint is configured in this run. REPO.md does not name a Redis test environment; `package.json` has `redis-test:up`, which starts `compose.redis-test.yaml`. Classification: environmental. This run did not exercise the Redis store against a live Redis.

## Environment

- Node v24.22.2 and npm 11.19.1, through run.sh. REPO.md says node v24 is on the default PATH and `commands.shellSetup` is empty.
- No runtime version is declared in `package.json` (no `engines`), `.nvmrc`, `.node-version`, or `.tool-versions`. The `@types/node ^20` devDependency is a type-definition version, not a runtime declaration. No mismatch to report.
- `npm ci` in the scratch first failed with EROFS because the default npm cache (`~/.npm/_cacache`) is read-only in the sandbox. It succeeded with `NPM_CONFIG_CACHE` pointing at a scratch dir under `$TMPDIR`. Install: `npm ci` (added 439 packages).

## Failures

None.

## Scratch cleanup

Scratch removal is attempted after this report is written; see the handback for the result.
