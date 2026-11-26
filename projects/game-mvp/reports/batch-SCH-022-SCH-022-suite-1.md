# Suite report: batch SCH-022-SCH-022

Verdict: PASS

- Top-of-stack branch: sch-022-reveal-group-sections-with-answer-heading
- Top-of-stack SHA: 67652377104c587dfd49ac9806a8a07adf6455c0 (verified as HEAD of the scratch checkout)
- Base: main
- Scratch checkout: suite-SCH-022-SCH-022 (created with checkout.sh scratch, removed at end of run)

## Commands run

- `npm ci` (through run.sh): installed 436 packages, 0 vulnerabilities.
- `commands.acceptanceSetup`: empty, not run.
- `commands.codegen`: empty, not run.
- `commands.unit` (`npm test`, which runs `vitest run`), run in full through run.sh with a 600 s timeout.
  Log: `${TMPDIR:-/tmp}/suite-SCH-022-SCH-022/suite-SCH-022-SCH-022.unit.log`
  - Summary: Test Files 31 passed (31); Tests 756 passed, 58 skipped (814 total). Exit 0.
- `git status --porcelain` after the run: empty (clean tree).

## Skipped tests

The 58 skipped tests are not failures. The only explicit skip in `src` is
`describe.skipIf(!testUrl || !testToken)` in `src/lib/store/redis.test.ts:210`, which gates the
Redis-backed store tests on Redis env vars. The skip count was not broken down per file, so the exact
share of that gate was not verified; the skip is environmental (no Redis configured in this run).

## Environment

- Runtime: Node v24.22.2, npm 11.19.1.
- Declared versions: none. `package.json` has no `engines`; there is no `.nvmrc`, `.node-version`,
  `.python-version`, `.tool-versions`, or `go.mod`. REPO.md states node v24 is on the default PATH.
  No mismatch to report.
- `commands.shellSetup` is empty; run.sh needed no setup.
- Note: `@types/node` is pinned to `^20` in devDependencies. It affects type definitions only, not
  the runtime, and was not treated as a mismatch.

## Failures

None.
