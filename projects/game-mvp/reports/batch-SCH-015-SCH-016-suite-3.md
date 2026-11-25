# Suite report: batch SCH-015-SCH-016 (suite-3)

Verdict: PASS (SCH-016 branch, sch-016-room-screen)

- Branch: sch-016-room-screen
- Tip SHA tested: 036f7ab1b9ab052d4f0573c166d3ac09b2d46d18
- Base: main
- Scope: SCH-016 only (SCH-015 is an independent branch and was not tested here)
- Command: `npm test` (commands.unit, run through run.sh, full suite)
- Summary line: `Test Files  29 passed (29)`, `Tests  658 passed | 58 skipped (716)`, exit 0
- Log: $TMPDIR/suite-SCH-015-SCH-016/suite-SCH-015-SCH-016.unit.log
- Skipped: the 58 skipped tests sit in one gated block, `src/lib/store/redis.test.ts:210`
  (`describe.skipIf(!testUrl || !testToken)`, "createRedisRoomStore on Redis"). They are skipped because
  the sandbox has no Redis test URL/token. This is environmental. I did not verify the per-test count
  against that block.
- Tree after run: `git status --porcelain` is empty. No codegen is configured, so nothing dirty came from it.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 on the default PATH.
- Declared version: none. The repo has no `engines`, `.nvmrc`, `.node-version`, `.python-version`, or
  `.tool-versions`. REPO.md also states node v24. No mismatch.
- Dependencies: `npm ci --cache $TMPDIR/npmcache` in the scratch checkout, 436 packages, 0 vulnerabilities.
- commands.shellSetup, acceptanceSetup, and codegen are empty; none were run.
- commands.build and commands.lint were not run. commands.unit was non-empty, so the fallback did not apply.

## Failures

None.

## Cleanup

Scratch `suite-SCH-016` was created with `checkout.sh scratch`; removal is attempted after this report is written.
