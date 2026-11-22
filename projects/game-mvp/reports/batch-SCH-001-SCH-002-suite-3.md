# Suite report: batch-SCH-001-SCH-002 (suite-3)

**Verdict: PASS** for the CI-parity steps on `sch-002-github-actions-ci`. Unit tests are not applicable (no test runner on main).

- Branch: `sch-002-github-actions-ci`
- Tip SHA tested: `7709d7cd296f49cb5435834b8489ab37ebb52215` (standalone, forks from main; diff adds only `.github/workflows/ci.yml`)
- Scratch: `suite-SCH-001-SCH-002-b` at `/home/choin/git/schools/.claude/code-factory/worktrees/suite-SCH-001-SCH-002-b` (removed after this report)

## Steps run (in the scratch, through run.sh)

1. `npm ci`: PASS. 359 packages added, 0 vulnerabilities.
2. `npm run lint` (eslint): PASS, no output.
3. `npx next typegen && npx tsc --noEmit` (the CI order): PASS. Types generated, no tsc errors.
4. `npm run build` (next build, Turbopack, Next.js 16.4.6): PASS. Routes `/` and `/_not-found` prerendered.
5. `npm run test --if-present`: no `test` script in `package.json`, so this CI step is a no-op. Not run separately.
6. Workflow YAML: parses with PyYAML (`safe_load`). One job `ci`, 7 steps.
7. `git status --porcelain --untracked-files=all` after the run: clean, no output. No codegen dirt.

Unit: `commands.unit` is empty in REPO.md, so no unit suite ran and no `suite-*.unit.log` was written. `commands.build` and `commands.lint` were run instead, as instructed.

## Findings (none blocking)

- **REPO.md `commands.lint` does not match CI, and fails on a clean checkout.** `npm run lint && npx tsc --noEmit` fails with `src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'`. The name comes from generated route types, so `npx next typegen` must run first. The CI workflow does run typegen before tsc, so CI is correct. The gap is in REPO.md's command, and it would affect any local lint run on a fresh clone. Classification: spec-gap in REPO.md (manager or owner to decide whether to add `next typegen` to `commands.lint`). Not a defect in the branch.
- **Network dependency in build.** The first `npm run build` failed because the sandbox denied `fonts.googleapis.com:443`, and `next/font/google` needs it. A rerun with `fonts.googleapis.com` and `fonts.gstatic.com` allowed passed. The CI runner has open network, so this is environmental and does not affect the branch.
- **Not verified:** the action versions (`actions/checkout@v5`, `actions/setup-node@v5`) were not checked against the registry. The workflow was not run on GitHub.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 (through run.sh, no `commands.shellSetup`).
- Declared version: none. `package.json` has no `engines`, and there is no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`. The workflow pins `node-version: 24`, which matches the installed node. No mismatch.
- `npm ci` failed first with EROFS because the default `~/.npm` cache is read-only in this sandbox. It passed with `npm_config_cache` set to a dir under `$TMPDIR`.
- No processes were started, so none needed stopping.
