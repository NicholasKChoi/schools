# Suite report: batch-SCH-050-SCH-050

Task SCH-050 (docs-only) on branch `sch-050-document-answer-correction`, base `main`.
Top-of-stack SHA run: `442438a6e7d21ca3160a9dee1132f0c3c314cc2f`.

## Run

- Scratch checkout: `suite-SCH-050-SCH-050` at `442438a6e7d21ca3160a9dee1132f0c3c314cc2f`, with `sch-050-document-answer-correction` listed as the top branch. Created by `checkout.sh scratch`.
- Dependencies: `npm ci` through run.sh (446 packages, 0 vulnerabilities).
- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup`: not run. The unit suite (vitest) does not need it; acceptance is out of scope for this gate.
- `commands.unit` (`npm test`, which runs `vitest run`) run in full, output in `/tmp/claude-1000/scratchpad-SCH-050/suite-SCH-050-SCH-050/unit.log`.
- Unit summary: `Test Files  44 passed (44)`, `Tests  1567 passed | 63 skipped (1630)`, duration 28.12 s.
- Post-run `git status --porcelain` in the scratch checkout: clean. HEAD unchanged.

The 63 skipped tests are reported by vitest as skipped, not failed. They were not investigated, since the verdict is about failures.

## Environment

- Runtime installed: node v24.22.2, npm 11.19.1 (via run.sh, after `commands.shellSetup`).
- Declared runtime: none. The repo has no `engines` field in `package.json`, and no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. REPO.md states "node v24 and npm are on the default PATH", which matches the installed runtime.
- Result: no mismatch.

## PASS

- Command: `npm test` (vitest run), full suite, through run.sh.
- Summary: `Test Files 44 passed (44)`, `Tests 1567 passed | 63 skipped (1630)`.
- Branch SHA: `442438a6e7d21ca3160a9dee1132f0c3c314cc2f`.

## Verdict

verdict: PASS
sha: 442438a6e7d21ca3160a9dee1132f0c3c314cc2f
environment: ok
