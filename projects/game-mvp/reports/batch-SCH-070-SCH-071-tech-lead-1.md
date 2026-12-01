# Tech-lead report: batch SCH-070-SCH-071

Decision: no blockers, no untested hotspots. Two independent draft PRs opened against main.

## PRs (bottom to top, no stacking)
- SCH-070: https://github.com/NicholasKChoi/schools/pull/64 base main, new, head 4e1809f5dbb8c3ec45a21191526b67f36c6d447b
  - Merge risk: **low** - README text only; a revert fully undoes it.
  - Review focus: No hotspots: a six-line documentation addition with no runtime effect.
- SCH-071: https://github.com/NicholasKChoi/schools/pull/65 base main, new, head bbb76b20d8b31bfa93879c7726f538b66f403d73
  - Merge risk: **low** - purely visual CSS and class composition; a revert fully undoes it, no public surface or critical path touched, unit and browser tests pin the behavior.
  - Review focus: `src/app/globals.css:75-78` - the bob animates standalone `translate`; an unsupporting browser shows no bob (not broken) - pinned by `e2e/look-lobby-round.spec.ts`: the lobby tank's flipped fish stays mirrored with and without motion.

## Reviewed
SCH-070: README.md +6. SCH-071: 6 files, +54/-14 (fish.tsx, globals.css, fish.test.tsx, reveal-view.test.tsx, two e2e specs). Invariants checked: none touched (visual/docs only). No criticalPaths configured.

## Notes
- SCH-071's Unverified assumption (Tailwind `-scale-x-100` sets standalone `scale`; `translate` keyframe composes with it and an inline `transform`) is covered by the new e2e test and listed as preview checks on #65.
- Non-blocking: none.

## Verdict
verdict: OPENED
pr: SCH-070 64 4e1809f5dbb8c3ec45a21191526b67f36c6d447b new
pr: SCH-071 65 bbb76b20d8b31bfa93879c7726f538b66f403d73 new
