# Suite report: batch SCH-013-SCH-014 (suite-2)

Verdict: PASS

## Run

- Stack: sch-013-game-service-rounds, then sch-014-round-countdown-reveal-views on top.
- Top-of-stack SHA: 101cfda9ce7a475649fd5986660451bc619cefab (branch sch-014-round-countdown-reveal-views).
- Scratch checkout: suite-SCH-013-SCH-014, created with checkout.sh scratch at the SHA above; HEAD verified equal.
- Install: `npm ci` through run.sh. The first attempt failed with EROFS on `~/.npm/_cacache`, which the sandbox does not allow writing. The retry used `npm_config_cache=$TMPDIR/npm-cache npm ci` and added 436 packages with 0 vulnerabilities.
- commands.shellSetup, commands.acceptanceSetup, and commands.codegen are all empty, so none ran.
- Unit command: `npm test` (vitest run), run in full through run.sh. Log: /tmp/claude-1000/suite-SCH-013-SCH-014/suite-SCH-013-SCH-014.unit.log.
- Summary line: Test Files 25 passed (25); Tests 611 passed, 58 skipped (669 total). Duration 9.83s.
- Skipped tests: src/lib/store/redis.test.ts:210 is `describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)` for the Redis room store. Those env vars were not set, so the Redis suite did not run. I did not enumerate all 58 skips against that block, so the attribution is inferred from the single skipIf gate in src. A Redis-backed run needs compose.redis-test.yaml and the two env vars; that is not part of this suite's verdict and is not a failure.
- Not run: `build` and `lint` (commands.lint and commands.build). The unit command is set, so they were not required by the task.

## Git status

- `git status --porcelain` after the run is empty. The tree is clean; no codegen was needed.

## Failures

None.

## Environment

- Runtime: node v24.22.2, npm 11.19.1. REPO.md declares no engines, .nvmrc, .node-version, .python-version, .tool-versions, or go.mod. There is no version to mismatch; REPO.md notes node v24 is on the default PATH.
- npm cache: `~/.npm/_cacache` is read-only inside the sandbox. Install needed `npm_config_cache` pointed at $TMPDIR. This is a sandbox constraint, not a code issue.

## Cleanup

- Scratch removal: `checkout.sh remove` is run after this report is written. Result recorded in the handback.
