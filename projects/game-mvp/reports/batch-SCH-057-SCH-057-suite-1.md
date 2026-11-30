# Suite report: batch SCH-057-SCH-057

Ticket SCH-057 (branch sch-057-chalkboard-tokens), base main.
Scratch checkout: suite-SCH-057-SCH-057 at cab09b6fb36194b3abcdea5baee6c99a9574b6a2.

## Result

PASS. `commands.unit` (`npm test`, which runs `vitest run`) passed on the full suite.

- Test files: 51 passed (51)
- Tests: 1727 passed, 63 skipped (1790 total)
- Duration: 27.56 s

The 63 skipped tests are reported by vitest as skipped, not failed. This report does not classify them.

Log: /tmp/claude-1000/scratchpad/suite-SCH-057-SCH-057/unit.log

## Steps run

1. `checkout.sh scratch` created the scratch at cab09b6fb36194b3abcdea5baee6c99a9574b6a2 (HEAD confirmed).
2. Runtime check through run.sh (see Environment).
3. `npm ci` through run.sh: 446 packages added, 0 vulnerabilities.
4. `commands.acceptanceSetup` not run: the unit suite does not need the Playwright harness.
5. `commands.codegen` is empty, so none was run.
6. `commands.unit` (`npm test`) run in the foreground under `timeout 600`, output teed to the log above.
7. `git status --porcelain` after the run: empty (clean tree).

## Environment

- Node: installed v24.22.2, npm 11.19.1.
- Declared runtime: no `engines` field in `package.json`, no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`. REPO.md's Tooling gaps note says node v24 is on the default PATH.
- Result: no declared version to compare against, so no mismatch. `environment: ok`.

## Verdict

verdict: PASS
sha: cab09b6fb36194b3abcdea5baee6c99a9574b6a2
environment: ok
