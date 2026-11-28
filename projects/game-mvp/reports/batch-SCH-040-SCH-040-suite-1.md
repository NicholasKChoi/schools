# Suite report: batch SCH-040 (suite-1)

Verdict: PASS

- Scratch checkout: suite-SCH-040-SCH-040 at 76d37f205e70c069dd578c5ae3e20ad64502d4f8 (top of stack, branch sch-040-aliases-and-fuzzy-closeness), base main.
- Command: `npm test` (REPO.md commands.unit), run through run.sh.
- Summary line: Test Files 37 passed (37); Tests 1296 passed, 58 skipped (1354). Duration 21.60s.
- Log: $TMPDIR/suite-SCH-040-SCH-040/suite-SCH-040-SCH-040.unit.log (under /tmp/claude-1000, outside the scratch checkout).
- Install: `npm ci` in the scratch with npm_config_cache pointed at a scratch dir (sandbox note). Completed, 0 vulnerabilities.
- Tree after run: `git status --porcelain` empty. No codegen configured (commands.codegen empty), so no generated-file step.
- acceptanceSetup (`npx playwright install chromium`) not run: the unit suite does not need it; acceptance is out of scope for this run.

Skipped tests (58): all in the Redis store contract suite, `src/lib/store/redis.test.ts:210`, gated by `describe.skipIf(!testUrl || !testToken)`. These skip because the Redis test environment variables are not set in this sandbox. Classified environmental, not a failure.

Environment: node v24.22.2, npm 11.19.1. The repo declares no engines, .nvmrc, .node-version, .python-version, .tool-versions, or go.mod; REPO.md says node v24 is the expected runtime. No mismatch.

Failures: none.
