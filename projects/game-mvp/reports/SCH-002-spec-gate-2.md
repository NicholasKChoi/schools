# SCH-002 spec gate (run 2)

**Verdict: READY**

ticket-lint: no errors or warnings. Base read at origin/main (fetched).

## Checks
- Grounded scope: the only new file is `.github/workflows/ci.yml` (none exists at base). package.json at base has `lint` (`eslint`) and `build` scripts, no `test` or `typecheck`, which matches the ticket's `--if-present` and direct `npx tsc --noEmit` choices. package-lock.json exists, so `npm ci` works. README.md has no CI mention, so "no doc changes" holds.
- Criteria are observable: YAML contents (triggers, step order, no `continue-on-error`, permissions, concurrency) plus the PR's CI run. There are no search-over-code criteria and no pinned counts. No existing tests exist, so none can be affected.
- Open questions: none. Invariants: none touched, since the change is CI config only. Contracts: none introduced. Dependencies: none. Size is about 30 lines.
- Risk `standard` is fine. It triggers no strongModelTriggers and no criticalPaths, so item 16 does not apply. No rule exceptions are added.
- Unverified assumptions list the runner, npm and `next build` behaviors the workflow relies on.
- On merge is well formed (`; `-separated items). The REPO.md edits it names (`babysit`, `autoMerge.requireChecks`, `## CI behavior`) are the ones the change makes untrue.
- No throwaway overlap with SCH-001 (adds a test runner) or SCH-003 (adds a typecheck script). The ticket says the switch from `npx tsc --noEmit` to a script is optional.

## Notes (non-blocking)
- The ticket gives no job name, and the file name is "an example". On merge needs the job name as the required-check name. The manager should read it from the merged file. Naming it in Scope (e.g. job id `ci`) would avoid a guess.
- "Cancels superseded runs" is verified only for PRs. Make `cancel-in-progress` conditional on the `pull_request` event so pushes to `main` are not cancelled. The criterion already says "same PR", so this is consistent.
- When SCH-001 adds a `test` script, it should run once, not in watch mode. Vitest detects `CI=true`, so this is likely fine, but SCH-001 should confirm it.
- `commands.lint` in REPO.md already bundles `tsc --noEmit`, and the workflow mirrors it. If SCH-003 lands first, switching the step is optional, as the ticket says.
