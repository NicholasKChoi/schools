# SCH-002: Add GitHub Actions CI workflow

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: none
- **Unverified assumptions**: GitHub-hosted `ubuntu-latest` runners provide Node 24 through `actions/setup-node` and `npm ci` resolves from `package-lock.json` without network credentials; `npm run <script> --if-present` exits 0 when the script is absent and non-zero when a present script fails; `next build` completes on a runner with no Vercel environment variables
- **LOC estimate**: 30 (one new workflow YAML file; no application code)
- **Depends on**: none
- **On merge**: REPO.md `## CI behavior`: replace "No GitHub Actions workflows and no required checks" with a note that the `ci` workflow's `ci` job runs lint, type check, build, and tests
- **Source**: BACKLOG.md item "Add GitHub Actions CI"

## Context

The repo has no `.github/workflows/`, so a PR carries only the Vercel check. With `autoMerge.requireChecks: true` no PR could auto-merge, and the babysitter has no CI to watch. This adds a single CI job that runs the same gates the factory runs locally (`REPO.md` `commands.lint`, `commands.build`) and the tests once a test script exists.

## Scope

Change no application behavior; add only `.github/workflows/ci.yml` (name is an example) and nothing else (no `package.json` edit, so it does not collide with the test-runner and typecheck-script tickets).

- Triggers: `pull_request`, and `push` to `main`.
- Workflow `name: ci`; one job with id `ci` and `name: ci` (so the check shows as `ci`, and On merge and any later required-check setting can refer to it) on `ubuntu-latest` with steps, in order: checkout, `actions/setup-node` (Node 24, the version in use locally per `REPO.md`, with npm cache), `npm ci`, `npm run lint`, `npx tsc --noEmit` (spelled directly so it works before any typecheck script exists), `npm run build`, then tests via `npm run test --if-present` so the step is a no-op until a `test` script exists and runs automatically once one lands. State the follow-up in the PR body: none needed for tests; a later switch from `npx tsc --noEmit` to a typecheck script is optional.
- Concurrency group per ref, with `cancel-in-progress` true only for the `pull_request` event, so a push to `main` is never cancelled.
- The test step runs once and exits (SCH-001's `test` script is not a watch mode); this is stated so the step cannot hang CI.
- Least-privilege `permissions: contents: read`.
- Pin third-party actions to a major version tag.
- Docs: the search of `README.md` found no statement about CI, so no doc changes.

**Out of scope:** adding a test runner or a `test`/`typecheck` script (separate tickets); deploy steps (Vercel handles deploys); caching `.next`; branch protection settings; editing `REPO.md` (the `## CI behavior` note is updated by the manager on merge). Owner decisions, not part of this ticket or On merge: setting REPO.md `babysit: true` and `autoMerge.requireChecks: true`, which contradict the owner's current `requireChecks: false`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `.github/workflows/ci.yml` is valid YAML and a valid workflow (checked with `actionlint` if available, else by the workflow actually running on the PR); the PR for this ticket shows the CI job running and green.
- [ ] The workflow triggers on pull requests and on pushes to `main`.
- [ ] The job runs, in order, install from the lockfile, lint, type check, build, and tests; any failing step fails the job, and no step uses `continue-on-error`.
- [ ] The test step runs the repo's `test` script when `package.json` defines one and passes when it does not (the `--if-present` behavior); the workflow does not itself require a `test` script.
- [ ] The workflow and its single job are both named `ci`. (respec 1)
- [ ] The workflow requests only read access to repository contents; a newer push to the same PR cancels the older in-progress run, and a run for a push to `main` is never cancelled by a later one. (respec 1)
- [ ] No file outside `.github/workflows/` changes.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-21

- Underspecified: the job name On merge relied on, cancellation on `main` pushes, and the test step's run-once behavior; On merge also wrongly set `babysit`/`requireChecks`, which are owner decisions.
- Changed: Scope names workflow and job `ci`, cancel-in-progress is PR-only, On merge limited to the `## CI behavior` note, owner-decision settings moved to Out of scope.
- Stands: all other Scope and criteria unchanged; no branch work exists yet.

## Rework 1 - 2026-11-21 (review)

Findings (reports/SCH-002-review-4.md):
- `.github/workflows/ci.yml:27`: `npx tsc --noEmit` fails on a fresh checkout (`TS2304: Cannot find name 'LayoutProps'`, `src/app/layout.tsx:20`) because `.next/types` is gitignored and generated only by dev/build/typegen; the step runs before build.
- `.github/workflows/ci.yml:12-13`: all `main` pushes share one concurrency group, and GitHub cancels an older *pending* run in the group even with `cancel-in-progress` off, so a main-push run can be cancelled.

Required fixes:
- [x] Change the type-check step to `npx next typegen && npx tsc --noEmit`; verify in a fresh clone that it exits 0.
- [x] Set the concurrency group to `ci-${{ github.event_name == 'pull_request' && github.ref || github.run_id }}` so PR runs keep one group per ref and each main push gets its own group (never cancelled).
- [x] Bump `actions/checkout` and `actions/setup-node` to `@v5` (non-blocking note; do it only if v5 exists for both).

Scope and Acceptance correction (rework 1): type check runs `next typegen` first (rework 1); main-push group is unique per run (rework 1).
