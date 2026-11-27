# CI-parity suite: batch SCH-035-SCH-035

**Verdict: PASS**

- Branch: `sch-035-end-summary-column-gutter`
- Tip SHA: `0df7252f72b4ae0f1ffe1a90acf4a82e5de0e612`
- Base: `main`
- Scratch checkout: `suite-SCH-035-SCH-035` (removed at end of run)

## Commands

- `commands.unit` (`npm test`, run as `vitest run`) through `run.sh`, full suite, exit 0.
  - Summary: `Test Files 36 passed (36)`, `Tests 1205 passed | 58 skipped (1263)`.
  - Log: `/tmp/claude-1000/suite-SCH-035-SCH-035/suite-SCH-035-SCH-035.unit.log`
- `commands.acceptanceSetup`: empty, not run.
- `commands.codegen`: empty, not run.
- `npm ci` was run first to install the lockfile dependencies (436 packages, exit 0).
- `git status --porcelain` after the suite: clean (no output).

## Skipped tests

The 58 skips are expected without Redis credentials. `src/lib/store/redis.test.ts:210` uses `describe.skipIf(!testUrl || !testToken)` for the live Redis store suite. This is not a failure.

## Environment

- Runtime: node v24.22.2, npm 11.19.1.
- Declared version: none. `package.json` has no `engines`, and there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. No mismatch to report.
- `commands.shellSetup` is empty; `run.sh` ran on the default PATH.

## Failures

None.
