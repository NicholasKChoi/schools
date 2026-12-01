# Tech-lead report: batch SCH-061-SCH-061

Decision: no blockers, no untested hotspots. Opened the draft PR.

## PR
- https://github.com/NicholasKChoi/schools/pull/61 (base main), new, head 264ee09381cdc88f2e451ded2f8be5f8ffd07a45

### Merge risk
**low** - a client-only restyle of one component from the server's existing grouping; a revert undoes it, no public surface or schema changes, and unit and e2e tests pin the changed behavior.

### Review focus
No hotspots: presentation of already-revealed entries; the riskiest parts (first-school stamp order, stable card keys across the 2 s poll, `motion-safe:` prefixes and stagger) are pinned by reveal-view.test.tsx (reads SCHOOLED on the first school in render order; keeps every card's DOM node across a re-render of an equal view) and e2e/look-reveal.spec.ts.

## Reviewed
`origin/main...sch-061-reveal-schools` (5 commits): src/components/room/reveal-view.tsx (+154/-62), reveal-view.test.tsx (+231/-103), e2e/look-reveal.spec.ts (+208). Dependencies SCH-057/058/059 are integrated. Invariants checked: no sameness comparison on the client (runs come from the server), no new data in payloads, no prompt or answer exposure before reveal; review controls render on first render.

## Notes (non-blocking)
- `EntryRun` classifies a run by its first entry only; it relies on the server never mixing kinds in one run (existing behavior of `groupRuns`/`sameRun`).
- Stack footer lists only #61; SCH-068 and SCH-069 depend on it but have no PRs yet.

## Verdict
verdict: OPENED
pr: SCH-061 61 264ee09381cdc88f2e451ded2f8be5f8ffd07a45 new
