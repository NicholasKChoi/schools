# SCH-002 implementer report 5 (rework 1)

- Ticket SCH-002, branch sch-002-github-actions-ci, tip 7709d7cd296f49cb5435834b8489ab37ebb52215 (parent de67c31), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-002-github-actions-ci
- checkout.sh task reused the checkout (tip unchanged); no origin/<branch> ref existed, so the own-commit check was skipped.

## Files touched
- .github/workflows/ci.yml: the three Required fixes below. The only file differing from main.
- Ticket checklist boxes ticked (internal).

## Required fixes
- Type-check step is now `npx next typegen && npx tsc --noEmit`. Verified in a fresh scratch clone of the committed branch (no .next, after `npm ci`): old `npx tsc --noEmit` exited 2 (`TS2304 Cannot find name 'LayoutProps'`, src/app/layout.tsx:20); new command exited 0.
- Concurrency group is `ci-${{ github.event_name == 'pull_request' && github.ref || github.run_id }}`; cancel-in-progress unchanged (PR only). Each main push gets its own group, so it is never cancelled.
- actions/checkout and actions/setup-node bumped to @v5 (tags v5 confirmed to exist for both via gh api).

## Tests / mutation
No unit tests; YAML only, no unit or acceptance spec added. Parsed the YAML with python yaml: valid, steps in order. actionlint is not installed, so the workflow's validity on GitHub rests on the PR run.
Build and lint were not rerun: no application code changed, and the fresh-clone run exercised install, typegen and tsc.

## Doc claims
None added (no comments in the file).

## Unverified assumptions
Ticket's field unchanged; additionally relied on: `github.run_id` yields a distinct concurrency group per run, and `&&`/`||` expression evaluates to ref for PRs (ref is non-empty). Not faked; verified only on GitHub.

## Out-of-scope findings
REPO.md `commands.lint` is `npm run lint && npx tsc --noEmit`, which has the same fresh-checkout failure (needs `next typegen`) in a clean checkout; worth a follow-up.

## Status
needs_review
