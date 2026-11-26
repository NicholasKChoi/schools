# Tech-lead report: SCH-030 (batch SCH-030-SCH-030)

Decision: no blockers, no untested hotspots. Opened stacked draft.

PR (new): https://github.com/NicholasKChoi/schools/pull/30, base main, head ce04137e912862094afcea80884170ba7e728e75

## Merge risk
**low** - UI-only change in `src/components/room`, no public surface or `criticalPaths` symbol, a revert fully undoes it, and tests pin the ordering, threshold, and ended-screen layout.

## Review focus
No hotspots: presentational rendering of server-provided counts; the sort order, column threshold, null-reveal path, and source of the displayed count are each pinned by tests that fail on the rejected alternative.

## Reviewed
Range 4267149..ce04137 (3 commits), 6 files, +225/-5 total; production +44/-2 (player-list.tsx, room-screen.tsx, summary-view.tsx). Invariants checked: no answers shown before reveal, no client matching, no prompt data, no password/id rendering.

## Notes
- PR footer lists only #30: SCH-027 is integrated and SCH-032 has no PR yet.
- RevealView returns null on null reveal (reveal-view.tsx:154), so the ended screen needs no extra guard.
