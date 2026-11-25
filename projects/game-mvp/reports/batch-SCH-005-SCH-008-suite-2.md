# Suite report: batch SCH-005-SCH-008 (suite-2)

Four independent task branches, each run at its own SHA in a scratch checkout. Command for every run: `commands.unit` (`npm test`, which runs `vitest run`). No `commands.codegen` or `commands.acceptanceSetup` is set, so neither ran. `commands.lint` (`npm run lint && npm run typecheck`) and `commands.build` were not run: the suite protocol names only `commands.unit`, and the verdict comes from it.

## Verdicts

| Branch | SHA | Verdict | Summary line | Tree after run |
|--------|-----|---------|--------------|----------------|
| sch-005-answer-matching | cd422cdfaee342abebd1a0c053712ae361f0305b | PASS | Test Files 8 passed (8), Tests 158 passed (158) | clean |
| sch-006-roomstore-memory-store | 3ca396329dc70f0a24711b35b3507be4ceac565e | PASS | Test Files 6 passed (6), Tests 160 passed (160) | clean |
| sch-007-room-rules-auth-helpers | 9aeabcc487c867332a1478050bb8c51782dbe633 | PASS | Test Files 7 passed (7), Tests 188 passed (188) | clean |
| sch-008-client-api-session-storage | 3fab6c460db142695b7b26e1bef51baf0c202a7a | PASS | Test Files 7 passed (7), Tests 156 passed (156) | clean |

No failures, so no classification was needed. No BLOCKER.

## Per-branch detail

- **sch-005-answer-matching** (cd422cdf): `npm test` passed. Log: `$TMPDIR/suite-SCH-005-SCH-008-a.unit.log`.
- **sch-006-roomstore-memory-store** (3ca39632): `npm test` passed. Log: `$TMPDIR/suite-SCH-005-SCH-008-b.unit.log`.
- **sch-007-room-rules-auth-helpers** (9aeabcc4): `npm test` passed. Log: `$TMPDIR/suite-SCH-005-SCH-008-c.unit.log`.
- **sch-008-client-api-session-storage** (3fab6c46): `npm test` passed. Log: `$TMPDIR/suite-SCH-005-SCH-008-d.unit.log`.

Each scratch was created with `checkout.sh scratch`, confirmed at the requested SHA with `git rev-parse HEAD`, and installed with `npm ci` (437 packages, 0 vulnerabilities). Each was then removed with `checkout.sh remove`, which succeeded for all four. The scratch names were reused across runs.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 (checked through `run.sh`).
- Declared runtime: none. `package.json` has no `engines` field, and there is no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`. REPO.md also states node v24 and npm are the expected default. No mismatch.
- Warnings during install were npm deprecation notices only (tsconfck@3.1.6, eslint@9.39.5). They did not affect the run.
- Vitest printed a notice that `vite-tsconfig-paths` is redundant with native `resolve.tsconfigPaths`. It is not a failure.

## Out of scope

None found.
