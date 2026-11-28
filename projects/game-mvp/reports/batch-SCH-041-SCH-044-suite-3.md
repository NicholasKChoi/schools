# CI-parity suite: batch SCH-041..SCH-044

Verdict: PASS

Branch: sch-044-draft-answers-form, top-of-stack SHA 3a2e5c5204a22c5cfa0f8df45ab3ca8bae1b6e84
Stack: sch-041-submit-time-correction <- sch-042-reveal-merge-suggestions <- sch-043-draft-answers-server <- sch-044-draft-answers-form (base main)
Scratch checkout: suite-SCH-041-SCH-044 (removed after the run)

## Commands

| Step | Command | Result |
|------|---------|--------|
| Install | `npm ci` (npm_config_cache redirected to a writable dir, see Environment) | exit 0, 446 packages |
| Unit | `npm test` (vitest run) | exit 0. Test Files 44 passed (44). Tests 1551 passed, 63 skipped (1614). Log: /tmp/claude-1000/suite-SCH-041-SCH-044/suite-SCH-041-SCH-044.unit.log |
| Lint + typecheck | `npm run lint && npm run typecheck` | exit 0. eslint clean; `next typegen && tsc --noEmit` passed. Log: /tmp/claude-1000/suite-SCH-041-SCH-044/suite-SCH-041-SCH-044.lint.log |

No codegen command is set (`commands.codegen` is empty), so none was run. `commands.acceptanceSetup` was not run because the unit suite does not need it. `commands.build` was not part of the CI-parity set named in REPO.md (lint and unit) and was not run.

## Skipped tests (environmental, not failures)

The 63 skips are env-gated, with no test Redis configured:
- `src/lib/store/redis.test.ts:210` and `src/lib/store/draft-store.test.ts:226` (`describe.skipIf(!testUrl || !testToken)`).
- Other skipped suites in the same run are of the same kind. No unconditional `.skip` or `.todo` was found in `src/` or `e2e/`.

`e2e/draft-answers.spec.ts:29` has a `test.skip` gated on `ANTHROPIC_API_KEY`. The e2e suite is not part of the unit verdict.

## Conflict-resolution check

`src/lib/game/server-only-boundary.test.ts` contains 3 `SERVER_ONLY_MODULES` references after the rebase. The file is in the unit run and passed.

## Working tree

`git status --porcelain` was empty after the unit and lint runs. The install did not dirty the tree, and no codegen ran.

## Failures

None.

## Environment

- Runtime: node v24.22.2, npm 11.19.1. This matches the REPO.md note (node v24 on the default PATH). The repo declares no `engines` field, no `.nvmrc`, no `.node-version`, and no `.tool-versions`. There is no version mismatch to report.
- `commands.shellSetup` is empty, so `run.sh` loaded nothing extra.
- `npm ci` failed on the default npm cache (`/home/choin/.npm/_cacache`) with EROFS, because the sandbox makes that path read-only. The install passed after setting `npm_config_cache=/tmp/claude-1000/npm-cache-suite-SCH-041-SCH-044`. This is a sandbox constraint on the suite runner, not a repo problem. Future runs need the same workaround, or the cache path added to the sandbox write allowlist.
- The npm warning `eslint@9.39.5` is deprecated. It is not a failure.
