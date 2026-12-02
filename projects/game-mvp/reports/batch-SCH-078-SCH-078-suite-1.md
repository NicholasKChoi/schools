# Suite report: batch SCH-078-SCH-078

Top-of-stack: `sch-078-saved-packs-form` at `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1`, base `main`.
Scratch checkout: `suite-SCH-078-SCH-078` (created with `checkout.sh scratch`, removed after this report).

## Run

1. `checkout.sh scratch` at `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1` with `sch-078-saved-packs-form` listed: created at the expected SHA.
2. Runtime: `node v24.22.2`, `npm 11.19.1` (via run.sh). The repo declares no `engines` in `package.json`, and has no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`. No mismatch to report.
3. `commands.codegen` is empty. `commands.acceptanceSetup` is set, so the unit command ran as `npx playwright install chromium && timeout 540 npm test` in one run.sh call.
4. `commands.unit` (`npm test`, which runs `vitest run`) was run in full. Log: `/tmp/claude-1000/suite-SCH-078-SCH-078/unit.log`. Dependencies were installed first with `npm ci` through run.sh (451 packages, no install errors).
5. `git status --porcelain` after the run: empty (clean tree).

## Result

Command: `npm test` (vitest run), full suite.
Summary: `Test Files  66 passed (66)`, `Tests  2010 passed | 63 skipped (2073)`.

No failures.

## Skipped tests (63)

All 63 skips come from two files gated on the Redis test environment:
- `src/lib/store/redis.test.ts:210`: `describe.skipIf(!testUrl || !testToken)("createRedisRoomStore on Redis")`
- `src/lib/store/draft-store.test.ts:226`: `describe.skipIf(!testUrl || !testToken)("createRedisDraftStore on Redis")`

Cause: `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are not set in the factory environment. REPO.md `## Tooling gaps` names this as unavailable in the factory environment and states that CI covers them, so this is a permitted, stated skip. The verdict stays PASS.

Not part of this command: `e2e/draft-answers.spec.ts:29` has a `test.skip` when `ANTHROPIC_API_KEY` is set. It sits in the acceptance suite, which the unit command does not run, so it is outside this verdict.

## Outcome

PASS for `d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1`. No failures, no blockers. Environment ok.

## Verdict

verdict: PASS
sha: d2ccd2e14e706ed6eaad09872c4edfd6f4eb4be1
environment: ok
