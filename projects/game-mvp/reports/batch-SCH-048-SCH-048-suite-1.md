# Suite report: batch SCH-048-SCH-048

Top-of-stack SHA: 2105b973a7b92c246b121f10ed61cde531a6c570
Task branch: sch-048-document-phone-screen-fit (SCH-048), base main.
Scratch checkout: suite-SCH-048-SCH-048 (created at the SHA, clean after the run, removed after this report).

## Environment

- Runtime version check: not applicable. REPO.md, package.json, and the checkout declare no runtime version
  (no `engines` field, no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`).
  Installed toolchain (node v24 per REPO.md Tooling gaps) was not compared against any declared version.
- Dependencies: `npm ci` through run.sh (commands.shellSetup loaded), 446 packages added, 0 vulnerabilities.
- `commands.acceptanceSetup` not run: the unit suite (vitest) does not need it. Acceptance (Playwright) is not part of this gate.
- `commands.codegen` is empty; not run.

## Unit suite

Command: `npm test` (commands.unit), run through run.sh with `timeout 600`.
Log: /tmp/claude-1000/suite-SCH-048-SCH-048/unit.log

Summary line:
```
Test Files  44 passed (44)
Tests  1567 passed | 63 skipped (1630)
```

63 tests are skipped by the suite as committed. This is not a failure; no skip list was checked against the ticket.

## Tree state

`git status --porcelain` after the run: empty. The tree is clean.

## Result

PASS. Command: `npm test`. Summary: 44 of 44 test files passed, 1567 tests passed, 63 skipped. sha: 2105b973a7b92c246b121f10ed61cde531a6c570.

Lint, typecheck, and build were not run; they are not part of commands.unit, and the manager's request asked for the unit verdict only.

## Failures

None.

## Verdict

verdict: PASS
sha: 2105b973a7b92c246b121f10ed61cde531a6c570
environment: ok
