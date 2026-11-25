# Suite report: sch-010-game-service-create-join (suite-SCH-010)

Verdict: PASS

- Branch: sch-010-game-service-create-join
- Tip SHA: e8a8d002b669681ed29f616037fd68614a3f1ed9
- Base: origin/main
- Scratch checkout: suite-SCH-010 (created with checkout.sh scratch, removed after this report)

## Command run

- `commands.unit` = `npm test` (`vitest run`), run through run.sh in the scratch checkout after `npm ci`.
- `commands.acceptanceSetup` is empty, so none was run. `commands.codegen` is empty, so none was run.
- Log: `/tmp/claude-1000/suite-SCH-010/suite-SCH-010.unit.log`

## Summary line

```
Test Files  14 passed (14)
     Tests  392 passed (392)
```

## Working tree

`git status --porcelain` after the run is empty. HEAD remains e8a8d002b669681ed29f616037fd68614a3f1ed9. No codegen dirtiness.

## Failures

None.

## Environment

- Node v24.22.2, npm 11.19.1. The repo declares no `engines`, no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. REPO.md says node v24 is on the default PATH, so no mismatch.
- `npm ci` installed 434 packages with 0 vulnerabilities. It printed a deprecation warning for eslint@9.39.5, which is not a test failure.
- A first `tee` attempt failed because the scratchpad log directory did not exist. It created no log and the test run was repeated; the suite result above comes from the second run.
