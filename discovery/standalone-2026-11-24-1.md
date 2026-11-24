# Discovery report: standalone, 2026-11-24 (run 1)

Window: d3731c5..origin/main (93a2e02: PR #3 typecheck script, PR #4 game foundations). Last watermarks: ci=none, issue=0, alerts=none.

## Checked
- CI: `gh run list -b main` returned 3 runs (93a2e02, 6728b92, ebfea87), all `ci` success. No failure, no flake. ci watermark = 45086842088 (highest id).
- Issues: `discovery.sh uncovered $FACTORY_DIR 0` exited 0 with no output; `gh issue list --state open` returns `[]`. No issue to consider. issue=0.
- Dependencies: Dependabot alerts disabled (HTTP 403), skipped. `npm outdated` not run; package.json pins next 16.4.6, react 19.3.0, zod ^4.6.7, nothing visibly a major behind.
- New debt: no added TODO/FIXME/HACK/XXX lines in `git log -p d3731c5..origin/main`.
- Lint drift: ran REPO.md `commands.lint` in scratch checkout `discovery-lint` at origin/main (removed afterwards). `npm run lint` (eslint) passed with no warnings. `npx tsc --noEmit` failed: `src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'.` Cause: `LayoutProps` is a Next-generated global type that only exists after `next typegen`. CI and the new `npm run typecheck` script both run `next typegen && tsc --noEmit`, so the repo is fine; the factory's `commands.lint` is stale. Not a code-repo item (see Notes).

## Items
None.

## Notes (not items)
- REPO.md `commands.lint` is `npm run lint && npx tsc --noEmit`, which fails on any clean checkout (missing generated types). The manager should change it to `npm run lint && npm run typecheck` (the script added by PR #3). This is factory config, not repo work; left for the manager. Any agent running `commands.lint` on a fresh checkout will see a false failure until fixed.
- Existing BACKLOG follow-up (vitest/tsc/eslint exclude `.claude/**`) is already filed; skipped.

## Watermarks
ci=45086842088 issue=0 alerts=none
