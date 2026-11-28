# Suite report: batch SCH-047-SCH-047

Scratch: `suite-SCH-047-SCH-047` at `7ce530090644a5397d3ce15894aade083a1cce6c`, top branch `sch-047-shared-e2e-helpers`, base `main`.

## PASS

- Command: `npm test` (`commands.unit`, vitest run), run through `run.sh` in the scratch checkout.
- Summary line: `Test Files  44 passed (44)`, `Tests  1567 passed | 63 skipped (1630)`.
- Log: `/tmp/claude-1000/scratchpad/suite-SCH-047-SCH-047/unit.log`.
- Branch SHA: `7ce530090644a5397d3ce15894aade083a1cce6c`.
- Notes: no test failed. 63 tests are skipped by the suite (`skip` markers in the code, not failures). `commands.codegen` is empty, so no codegen ran. `commands.acceptanceSetup` was not run because the unit suite does not use Playwright.
- Tree after the run: `git status --porcelain` is empty.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 (through `run.sh`, after `commands.shellSetup`).
- Declared runtime: none. The checkout has no `engines` field in `package.json`, and no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. `@types/node` is `^20`, which is a type-definition package, not a declared runtime. No mismatch.
- Install: `npm ci` through `run.sh` (446 packages, 0 vulnerabilities).

## FAIL

None.

## Verdict

verdict: PASS
sha: 7ce530090644a5397d3ce15894aade083a1cce6c
environment: ok
