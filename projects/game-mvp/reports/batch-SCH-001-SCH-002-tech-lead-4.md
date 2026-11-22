# Tech-lead report: batch-SCH-001-SCH-002 (tech-lead-4)

## Decision

**OPEN** - no blockers, no untested hotspots. I opened two draft PRs. Both are new, both are standalone, and both base on `main`.

| Task | PR | Base | Kind | Head SHA pushed |
|------|----|------|------|-----------------|
| SCH-001 | https://github.com/NicholasKChoi/schools/pull/1 (draft) | main | new | 7e1a131b3027e69037b4206a2c0bd6b8d43d2319 |
| SCH-002 | https://github.com/NicholasKChoi/schools/pull/2 (draft) | main | new | 7709d7cd296f49cb5435834b8489ab37ebb52215 |

Titles (set by pr.sh): `chore: Add a Vitest unit test runner with an npm test script`, `chore: Add GitHub Actions CI workflow`.

### PR #1 (SCH-001), base main, new, 7e1a131b3027e69037b4206a2c0bd6b8d43d2319

## Merge risk
**medium** - it changes the build configuration surface (`package.json` scripts and dev dependencies, which the Vercel build also installs, plus a new root `vitest.config.mts`); it is backward-compatible, the lockfile only adds packages (no existing resolved version changes), and a revert fully undoes it.

## Review focus
No hotspots: tooling only, with no application logic. The smoke test pins the config: it fails when the alias plugin or the `jsdom` environment is removed, or when the fixture text changes.

### PR #2 (SCH-002), base main, new, 7709d7cd296f49cb5435834b8489ab37ebb52215

## Merge risk
**medium** - it adds CI configuration (a new check, `ci`, on every PR and `main` push); it changes no application code, uses `pull_request` with read-only repository permissions, and a revert fully undoes it.

## Review focus
No hotspots: a single declarative workflow with no application logic. The workflow's own run on this PR exercises every step, and a broken step shows as a failed `ci` check rather than reaching production.

## What I reviewed

- Scratch: `tech-lead-SCH-001-SCH-002` at the top branch, with both branches fetched. Stack check: both branches fork directly from `origin/main` (d3731c5). Each diff holds only its own task.
- SCH-001: `origin/main...sch-001-vitest-test-runner`, 1 commit (7e1a131). Files: README.md, package.json, package-lock.json, vitest.config.mts, src/components/harness-fixture.tsx, src/components/harness-fixture.test.tsx. Reviewable +24/-2 LoC. Excluded: the lockfile (+5,249 total diff lines) and the 8-line test.
- Lockfile check, comparing old and new package-lock.json: lockfileVersion is 3 in both. 109 packages are added, 0 removed, and 0 changed in version or any other field. Only the root devDependencies entry differs. `next`, `react`, and `react-dom` are unchanged (16.4.6, 19.3.0, 19.3.0).
- SCH-002: `origin/main...sch-002-github-actions-ci`, 2 commits (de67c31, 7709d7c). One file, `.github/workflows/ci.yml`, +29/-0.
- Flags checked: invariants (none touched: no answer, prompt, room, or matching code), irreversibility (none), concurrency (none in the app; the workflow concurrency only affects CI runs), and security. The workflow uses `pull_request`, not `pull_request_target`, has `permissions: contents: read`, and holds no secrets. I also checked for open questions answered unilaterally (none), contract breaks (none), and blast radius (it matches the commit messages; `criticalPaths` is empty).

## Non-blocking notes

- How the two PRs interact: once both merge, the `ci` job's `npm run test --if-present` step runs `vitest run` on every PR. On PR #2 alone, that step does nothing. PR #1 has no CI run of its own until PR #2 merges.
- SCH-001 pins `vitest` to `^4` because 5.x needs `@types/node` 22 or newer, and the repo is on `^20`. Vitest 4 warns that `vite-tsconfig-paths` is redundant (Vite resolves tsconfig paths natively). Both are candidates for a later cleanup.
- The implementer did not check the SCH-001 assumption that Vitest exits non-zero with zero test files. It does not matter while the smoke test exists.
- Already known: REPO.md `commands.lint` (`npm run lint && npx tsc --noEmit`) fails on a clean checkout without `next typegen`. It is already in BACKLOG.md. CI runs typegen first.
- The PR bodies put the Claude Code attribution line just above the `<!-- cf-stack -->` marker, so the stack footer stays the last section.

## Manager actions

- Record PR #1 for SCH-001 (head 7e1a131) and PR #2 for SCH-002 (head 7709d7c), both drafts on `main`.
- PR #2's own `ci` run is its acceptance evidence. The ticket requires the run to be green.
