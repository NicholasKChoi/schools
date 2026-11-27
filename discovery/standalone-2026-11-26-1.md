# Discovery report: standalone, 2026-11-26 (run 1)

Window: 23a8d51..origin/main (tip f332635, 12 commits). Last watermarks: ci=45546445157, issue=0, alerts=none.

## Checked
- CI: `gh run list -b main --limit 30`: all runs `ci` success, including the 12 newer than the watermark. No failure, no flake. Highest id 45915577016.
- Issues: `discovery.sh uncovered $FACTORY_DIR 0` exited 0 with no output; no uncovered open issues. issue=0.
- Dependencies: Dependabot alerts disabled (HTTP 403), skipped. `npm outdated` not run.
- New debt: no added TODO/FIXME/HACK/XXX lines in `git log -p 23a8d51..origin/main`.
- Lint drift: scratch `discovery-lint` at origin/main (f332635), `npm ci`, `npm run lint` and `npm run typecheck` both passed with no warnings. Scratch removed.

## Items
None.

## Watermarks
ci=45915577016 issue=0 alerts=none
