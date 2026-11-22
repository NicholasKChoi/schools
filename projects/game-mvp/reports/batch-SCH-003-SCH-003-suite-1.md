# Suite report: batch SCH-003-SCH-003

Verdict: PASS

- Scratch checkout: `suite-SCH-003-SCH-003` at 164495d144b8b7d8b1fe4609bacf9c72d6bb192b (branch sch-003-typecheck-script, base origin/main).
- Unit command: `npm test` (commands.unit, run through run.sh). Log: `/tmp/claude-1000/suite-SCH-003-SCH-003/suite-SCH-003-SCH-003.unit.log`.
- Summary line: `Test Files  1 passed (1)`, `Tests  1 passed (1)`, exit 0.
- Supplemental: `npm run typecheck` (`next typegen && tsc --noEmit`) exited 0, "Types generated successfully".
- Not run: commands.lint and commands.build (not required; unit is set). commands.codegen and commands.acceptanceSetup are empty.
- `git status --porcelain` after the runs: clean (no output).
- Install: `npm ci` in the scratch, 437 packages, 0 vulnerabilities.

Environment:
- Installed: node v24.22.2, npm 11.19.1.
- Declared: none. REPO.md sets `shellSetup` empty and says node v24 and npm are on the default PATH. package.json has no `engines`, and there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. No mismatch.
- npm ci warnings (deprecated tsconfck@3.1.6, eslint@9.39.5) are not failures.

Failures: none.
