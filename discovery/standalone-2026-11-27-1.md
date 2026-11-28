# Discovery: standalone, 2026-11-27

Window: f3326351..origin/main (8f6681c1). Items: none.

## Checked
- CI on main: last 30 runs (`gh run list`), all `ci` runs success, including newest id 46080346944. No failure, no flake.
- Issues: `discovery.sh uncovered ... 0` exited 0 and printed no numbers. No uncovered open issue.
- Dependencies: Dependabot alerts disabled (HTTP 403), skipped. No outdated-major check run (no signal needed).
- New debt: no added TODO/FIXME/HACK/XXX lines in non-markdown diffs since last SHA (4 commits).
- Lint drift: scratch `discovery-lint` at origin/main. `npm run lint` exit 0. `npm run typecheck` reported only missing-module errors (vitest, @vitejs/plugin-react) and the implicit-any errors that follow from them; `npm ci` did not install dependencies in the sandbox (no network), so this is a provisioning failure, not drift. Not reported as an item. Scratch removed.

## Watermarks
ci=46080346944 issue=0 alerts=none
