# SCH-002 review 6

- Branch sch-002-github-actions-ci, tip 7709d7cd296f49cb5435834b8489ab37ebb52215, base origin/main (not stacked).
- Full review (this gate bounced review 4, so it runs in full), with the rework 1 delta (de67c31..7709d7c) checked against each Required fix.
- Scratch: worktrees/review-sch-002-github-actions-ci, a fresh clone at the tip with no `.next`. I ran `npm ci` there with a scratch-local npm cache because the sandbox makes `~/.npm` read-only. The scratch is removed after this report.

## Verdict: APPROVE

## Blocking findings

None.

## Required fixes from review 4 (rework 1)

1. Type-check step: `.github/workflows/ci.yml:27` is `npx next typegen && npx tsc --noEmit`. **Landed.** In the fresh scratch, bare `npx tsc --noEmit` still fails (`src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'`, exit 2), so the failure this step must avoid is still reproducible. The new command exits 0. It matches the documented CI usage at `node_modules/next/dist/docs/01-app/03-api-reference/06-cli/next.md:178-187`. Step order stays install, lint, type check, build, tests.
2. Concurrency: `.github/workflows/ci.yml:12` is `group: ci-${{ github.event_name == 'pull_request' && github.ref || github.run_id }}`, and line 13 is unchanged. **Landed.**
   - A PR run's group is its PR ref, so `refs/pull/N/merge` is always non-empty and the `&&`/`||` expression never falls through to `run_id`. A newer PR push cancels the older run.
   - Each push to `main` gets its own group by `run_id`, so no later run can replace or cancel it. A re-run keeps the same `run_id` but only reuses its own group.
3. `actions/checkout@v5` and `actions/setup-node@v5`: **Landed.** `gh api` confirms that tag `v5` exists in both repos, and both `action.yml` files at v5 declare `using: node24`.

The delta touches nothing else (`git diff de67c31..HEAD` changes only those three hunks).

## Spec gaps

None.

## Acceptance criteria

1. Valid YAML and workflow; the PR shows the CI job running and green: **pass locally, GitHub run unverified**.
   - The YAML parses (python yaml). `actionlint` is not installed.
   - In the fresh scratch I ran every step command in workflow order, and each exited 0: `npm ci`, `npm run lint`, `npx next typegen && npx tsc --noEmit`, `npm run build`, and `npm run test --if-present`.
   - `npm run build` needs Google Fonts access for `next/font/google`. The sandboxed first attempt failed on fonts.googleapis.com. The rerun with that host allowed passed. GitHub-hosted runners have open egress.
   - The run on the PR is unverified because the branch is not pushed yet. Tech-lead should confirm the `ci` check is green on the PR.
2. Triggers on pull requests and on pushes to `main`: **pass** (lines 3-6).
3. Steps in order (install from lockfile, lint, type check, build, tests); any failing step fails the job; no `continue-on-error`: **pass** (lines 25-29, no `continue-on-error`). Each step runs under the default `bash -e`, so a failing `next typegen` stops the `&&` chain and fails the step.
4. The test step runs `test` when it exists and passes when it does not: **pass**. `npm run test --if-present` exited 0 in the scratch, where `package.json` has no `test` script.
5. The workflow and its single job are both named `ci`: **pass** (lines 1, 16-17).
6. Read-only contents permission; a newer PR push cancels the older run; a `main` push run is never cancelled: **pass** (lines 8-9, 12-13; see Required fix 2).
7. No file outside `.github/workflows/` changes: **pass**. `git diff --name-only origin/main...HEAD` lists only `.github/workflows/ci.yml`.
8. No INVARIANTS.md regressions: **pass** (see below).

Rework-tagged scope: type check runs `next typegen` first (pass); the main-push group is unique per run (pass).

Chore check: no behavior the owner sees changes, and no test assertion changes (the repo has no tests). Pass.

## Invariants touched

None. All four invariants guard `src/**` paths. The diff touches only `.github/workflows/ci.yml`, and a CI workflow cannot affect what the app renders or computes.

## Spec checklist

- Contracts: CONTEXT.md Key surfaces is empty. The workflow and job name `ci` matches the ticket and its On merge note. Pass.
- Scope: nothing out of scope is implemented. There are no deploy steps, no `.next` cache, and no edits to `package.json` or `REPO.md`. Pass.
- Open questions: none is answered with an invented constant. Node 24 is the version the ticket names. Pass.
- Naming: pass.
- Game rules items: their paths are not touched.

## Linter

`commands.lint` (`npm run lint && npx tsc --noEmit`) in the fresh scratch:
- `npm run lint` exits 0.
- `npx tsc --noEmit` exits 2 with TS2304 `LayoutProps` until types are generated. That error is in code `main` already has, not in this diff, so it is not a finding against this diff (see Out-of-scope findings).
- With `next typegen` run first, as the workflow now does, the type check exits 0.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this step was skipped.

## UI inspection

Not run, because the diff changes no UI.

## Non-blocking notes

- `npm run build` depends on reaching Google Fonts (`next/font/google` in `src/app/layout.tsx`), so a fonts outage would turn CI red. This is acceptable and outside this ticket.

## Out-of-scope findings (for the manager)

- REPO.md `commands.lint` (`npm run lint && npx tsc --noEmit`) still fails in any fresh checkout that has no `.next/types`: TS2304 `LayoutProps` at `src/app/layout.tsx:20`, reproduced again in this scratch. Suggest changing it to `npm run lint && npx next typegen && npx tsc --noEmit`. Review 4 and implementer report 5 raised this as well.
- Sandboxed agents cannot use the default npm cache (`EROFS` on `~/.npm/_cacache`), and `next build` needs fonts.googleapis.com. Gates that run `npm ci` or the build in a scratch need `--cache <scratch dir>` and that host allowed.

## Coverage

- Reviewed `.github/workflows/ci.yml` (the whole diff and the rework delta) against the ticket, `package.json`, the Next.js `typegen` CLI docs, and the v5 `action.yml` of both actions.
- REPO.md Review checklist: the `### Every diff` items do not apply, since the diff uses no Next.js API and adds no `"use client"` files. The paths of the `App UI` and `Shared code` sections are not touched.
- LESSONS.md has no entries, `exemplars` is empty, and the repo root has no REVIEW.md.
- No LSP use, because the diff has no code symbols.
- Not verified: the workflow running on GitHub (the branch is not pushed) and `actionlint` validation (not installed).
