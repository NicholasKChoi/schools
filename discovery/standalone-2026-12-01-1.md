# Discovery: standalone, 2026-12-01

Window: bfb34f8..origin/main (846ae2c).

Checked:
- CI on main: latest runs after the ci watermark (46380702330); all success (latest id 46717411657). No failure, no flake.
- Issues: `discovery.sh uncovered ... 0` exited 0 and printed none; `gh issue list` open is empty.
- Dependencies: Dependabot alerts disabled (HTTP 403), skipped; no outdated check without an alert source.
- New debt: no TODO/FIXME/HACK/XXX lines added in the window.
- Lint drift: `npm run lint && npm run typecheck` on origin/main in scratch discovery-lint: clean. Scratch removed.

Items: none.

Watermarks: ci=46717411657 issue=0 alerts=none
