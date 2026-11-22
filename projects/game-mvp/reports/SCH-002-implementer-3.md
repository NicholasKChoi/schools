# SCH-002 implementer report 3

- Ticket SCH-002, branch sch-002-github-actions-ci, tip de67c3111859d536fa41bd18674621363c6a1d1f
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-002-github-actions-ci (created fresh from origin/main; no pre-call record or own-commit check applies)

## Files touched
- `.github/workflows/ci.yml` (new, 29 lines): workflow and job both named `ci`; triggers `pull_request` and `push` to `main`; `permissions: contents: read`; concurrency group `ci-${{ github.ref }}` with `cancel-in-progress: ${{ github.event_name == 'pull_request' }}`; steps checkout@v4, setup-node@v4 (node 24, npm cache), `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm run test --if-present`. No `continue-on-error`. Diff vs origin/main is only this file.

## Tests
No unit tests: the change is a workflow YAML with no code a unit test can run. No acceptance spec written. Mutation checks: not applicable (no tests).
- YAML parsed with python yaml: job name `ci`, triggers as expected.
- `actionlint` is not installed; the first criterion's validity check falls to the workflow running on the PR.

## Local run of the workflow's commands (task checkout)
- `npm ci` (with `--cache $TMPDIR/npmcache`, because the sandbox makes `~/.npm` read-only): ok
- `npm run lint`: 0
- `npx tsc --noEmit`: 0
- `npm run build`: 0 (needs network to fonts.googleapis.com for next/font; in the sandbox it fails until that host is allowed. On a GitHub runner this has network access.)
- `npm run test --if-present`: exit 0, no-op (no `test` script).
- codegen: none set. `commands.unit` empty.

## Doc claims
None added (no comments or docs).

## Pinned outputs / Bug / existing tests edited
None.

## Invariant check
No INVARIANTS.md paths touched.

## Unverified assumptions added
None beyond the ticket's list. Note: `npm run build` depends on fetching Google Fonts (layout.tsx next/font); runners have network, but a font fetch outage would fail CI.

## Out-of-scope findings
- `src/app/layout.tsx` uses `next/font/google` (Geist), so the build needs network access to fonts.googleapis.com.

## Status
needs_review
