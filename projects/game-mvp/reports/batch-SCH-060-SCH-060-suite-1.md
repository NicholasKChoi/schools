# Suite report: batch-SCH-060-SCH-060 (suite-1)

## Result: PASS

- Command: `npm test` (`commands.unit`), run through `run.sh` in the scratch checkout `suite-SCH-060-SCH-060`.
- Summary line: `Test Files  55 passed (55)`, `Tests  1760 passed | 63 skipped (1823)`, Duration 29.15s.
- Branch: `sch-060-voice-pass`, tip SHA `f34dd84538a1b83652ba30ad137e9552c0ed8083`.
- Log: `/tmp/claude-1000/scratchpad/suite-SCH-060-SCH-060/unit.log`.
- Tree after the run: `git status --porcelain` empty. No codegen (`commands.codegen` is empty), and no acceptance setup was needed for the unit suite.
- The 63 skipped tests are the `describe.skipIf(!testUrl || !testToken)` blocks in `src/lib/store/redis.test.ts:210` and `src/lib/store/draft-store.test.ts:226`. They need a Redis URL and token that this environment does not set. Environmental, not a failure.
- Build and lint were not run, since `commands.unit` is set.

## Environment

- Declared runtime: none. `package.json` has no `engines`, and there is no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`.
- Installed (through `run.sh`, after `commands.shellSetup`): node v24.22.2, npm 11.19.1. Nothing to compare against, so no mismatch.
- Install performed: `npm ci` (446 packages, 0 vulnerabilities).

## FAIL

None.

## Verdict

verdict: PASS
sha: f34dd84538a1b83652ba30ad137e9552c0ed8083
environment: ok
