# Suite report: SCH-019 (batch SCH-019-SCH-019)

Verdict: PASS

- Branch: sch-019-vitest-drop-tsconfig-paths (base main)
- Tip SHA: 97f1a688e9a6290e6d7f312916292621c069321e
- Scratch checkout: suite-SCH-019-SCH-019 (created with checkout.sh scratch, ref = tip SHA, task branch listed)
- Command run: `npm test` (REPO.md `commands.unit`, run through run.sh)
- Summary line: `Test Files 5 passed (5)`, `Tests 104 passed (104)`
- Log: /tmp/claude-1000/suite-SCH-019-SCH-019/suite-SCH-019-SCH-019.unit.log
- Codegen: not set (`commands.codegen` empty). acceptanceSetup: not set. Not needed.
- `git status --porcelain` after the run: clean (empty). node_modules is ignored.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 (on default PATH, via run.sh).
- Declared version: none. package.json has no `engines`; there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod` in the checkout. REPO.md states node v24 and npm are the expected runtime. No mismatch.
- Install: `npm ci` (434 packages, 0 vulnerabilities; one deprecation warning for eslint@9.39.5, not a failure).

## Failures

None.
