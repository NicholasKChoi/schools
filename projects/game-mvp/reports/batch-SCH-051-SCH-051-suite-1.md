# Suite report: batch-SCH-051-SCH-051

Branch: sch-051-pack-format-and-unlock-endpoint
Tip SHA run: 80b50487a29d8e8e04fd2252597b97bb9229a45d (scratch checkout, `suite-SCH-051-SCH-051`)

## PASS

Command: `npm test` (REPO.md `commands.unit`), run through run.sh in the scratch checkout, output at `$TMPDIR/scratchpad/suite-SCH-051-SCH-051/unit.log`.

Summary line: `Test Files  47 passed (47)`, `Tests  1638 passed | 63 skipped (1701)`.

Setup: `npm ci` through run.sh (446 packages, 0 vulnerabilities). `commands.codegen` is empty, so none ran. `commands.acceptanceSetup` was not needed: the unit suite does not use Playwright.

The 63 skipped tests were not inspected; they did not fail.

Post-run `git status --porcelain` in the scratch was empty, so the tree stayed clean.

## Environment

- Declared runtime: none. `package.json` has no `engines`, and there is no `.nvmrc`, `.node-version`, `.tool-versions`, or `.python-version`.
- Installed (through run.sh): node v24.22.2, npm 11.19.1.
- environment: ok (no declared version to mismatch).

## Verdict
verdict: PASS
sha: 80b50487a29d8e8e04fd2252597b97bb9229a45d
environment: ok
