# Suite report: batch-SCH-045-SCH-045

Task SCH-045 (branch sch-045-draft-button-per-card, base origin/main, M3 Feature, high risk).
Run on SHA 01b2efe534152eba5daebf2fcb93cd181720b46f in scratch checkout `suite-SCH-045-SCH-045`.

## Result

`npm test` (commands.unit, `vitest run`) over the full suite:

- Test Files: 44 passed (44)
- Tests: 1567 passed, 63 skipped (1630)
- Duration: 24.16s

Log: `/tmp/claude-1000/scratchpad/suite-SCH-045-SCH-045/unit.log`

The 63 skipped tests are not `.skip`/`.todo` markers in `src/` at this SHA (grep found none), so they come from conditional or data-driven skips elsewhere in the suite. I did not trace them further.

Not run: commands.codegen (empty), commands.acceptanceSetup and commands.acceptance (acceptance runs belong to acceptance-test, not suite), build and lint (only run when commands.unit is empty, which it is not).

## Working tree

`git status --porcelain` after the run: clean (empty). No codegen step, so no generated-file dirtiness.

## Environment

- Node v24.22.2, npm 11.19.1 (through run.sh, after commands.shellSetup).
- Declared runtime: package.json has no `engines`; no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions` at the root. REPO.md states "node v24 and npm are on the default PATH", which matches the installed runtime. Result: no mismatch.
- Dependencies: `npm ci` through run.sh, 446 packages added, 0 vulnerabilities.

## FAIL list

None.

## Verdict

verdict: PASS
sha: 01b2efe534152eba5daebf2fcb93cd181720b46f
environment: ok
