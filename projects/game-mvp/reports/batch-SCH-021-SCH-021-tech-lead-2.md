# Tech-lead report: batch SCH-021-SCH-021

Decision: no blockers, no untested hotspots. Draft PR opened.

PR: https://github.com/NicholasKChoi/schools/pull/20 (base main), new, head 153df98d7e37a392b444cb722e8d2098a378ce0d.
The remote branch already existed at that tip from the interrupted run (push.sh: Everything up-to-date); no PR existed, so it was created.

## Merge risk
**low** - small change in the reveal computation and its view, backward-compatible with the `RevealEntry` shape, a revert fully undoes it, and tests pin the changed behavior.

## Review focus
No hotspots: the rule is a one-line condition in `computeReveal` pinned by table rows for a lone and several no-answer players and by the ordering test; the view change is a pure run-grouping helper pinned by a rendered-group test.

## Reviewed
origin/main...153df98 (2 commits), 6 files, +53/-12 (about +10/-4 non-test). match.ts, reveal-view.tsx, types.ts, plus tests. No invariant violations, no irreversibility, no security surface. Stack check passed (single task on main).

## Notes
- Stored reveals in open rooms keep `schooled: false` for no-answer entries (ticket accepts this; rooms live 1 day).
- design/M1.md update is in the ticket's On merge for the manager.
