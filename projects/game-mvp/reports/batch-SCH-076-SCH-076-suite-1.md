# Suite report: batch SCH-076-SCH-076 (SCH-076, branch sch-076-saved-pack-list)

## Run

- Scratch checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/suite-SCH-076-SCH-076` at `2c8c7812c1d0a224f7f23a539759002b374e13cb` (the top-of-stack SHA, base `main`).
- Dependencies: `npm ci` through run.sh, 451 packages installed. npm reported 1 critical vulnerability (audit output only, not gating).
- Command: `npx playwright install chromium && npm test` through run.sh (acceptanceSetup first, then `commands.unit`; `commands.codegen` is empty). `commands.unit` is `npm test`, which runs `vitest run`.
- Logs (outside the checkout): `$TMPDIR/suite-SCH-076-SCH-076/unit.log` (first run) and `unit-rerun.log` (second run). `$TMPDIR` resolved to `/tmp/claude-1000`.
- Tree after codegen and tests: `git status --porcelain` is empty. The tree is clean.

## Environment

- Installed Node v24.22.2, npm 11.19.1.
- Declared runtime: none. The repo has no `engines` field in `package.json`, and no `.nvmrc`, `.node-version`, or `.tool-versions`. REPO.md notes "node v24 and npm are on the default PATH". No mismatch to report.

## Results

**Run 1 (`npm test`)**: 1 failed, 1975 passed, 63 skipped (2039 total).
- Failure: `src/lib/game/service.test.ts:329`, `joinRoom results > accepts MAX_PLAYERS players and gives the next one room_full`. Error: `Test timed out in 5000ms`, and the test took 5072 ms. The file ran in 33.6 s on a cold start.

**Run 2 (`npm test`, identical command, same SHA)**: 65 of 65 files passed, 1976 passed, 63 skipped (2039 total). The previously failing test passed in a later verbose `vitest run` of the same SHA, taking 2255 ms.

The first failure is a timeout on a test that depends on wall-clock time, with no assertion failure. It does not reproduce on the same SHA. Classification: **environmental** (timing flake under load, unrelated to the diff). The verdict uses run 2, the exact full command, which passed.

## Skipped tests

All 63 skips have the same cause: the Redis-backed store contracts need `REDIS_TEST_URL` and `REDIS_TEST_TOKEN`, which the factory never sets. REPO.md `## Tooling gaps` names this as unavailable in the factory environment, and CI covers these tests. This is a permitted, stated skip, so the verdict stays PASS.
- `src/lib/store/redis.test.ts` (`createRedisRoomStore on Redis > RoomStore contract`): 58 tests.
- `src/lib/store/draft-store.test.ts` (`createRedisDraftStore on Redis`): 5 tests.

## Verdict

verdict: PASS
sha: 2c8c7812c1d0a224f7f23a539759002b374e13cb
environment: ok
