# Tech-lead report: batch SCH-063-SCH-062

Decision: no blockers, no untested hotspots. Both draft PRs opened.

## PRs (bottom to top)

1. https://github.com/NicholasKChoi/schools/pull/57 - base main - new - head 1be48244d5bb6e4675b3e7b7ac96d3f375684ead

## Merge risk
**low** - client-only presentation change; a revert undoes it, no API, schema, or config surface, and unit tests plus an e2e spec pin the labels, tally, and layout.

## Review focus
No hotspots: pure rendering over data already in the view; the superlative rule and tally grouping have table tests that fail if the counts or ties change.

2. https://github.com/NicholasKChoi/schools/pull/58 - base sch-063-report-card - new - head d16a99e97d2eec43a639d40ead98e0974d12e8d0

## Merge risk
**low** - client-only rendering; a revert undoes it, no API, schema, or config surface, and unit tests plus an e2e spec pin the copy, slots, and countdown states.

## Review focus
No hotspots: the one stateful piece (tank slot assignment) is a guarded set-state-during-render that only fires for newly seen players, and has tests for stable spots after a leave.

## Reviewed
Range origin/main..d16a99e (6 commits, 22 files, about +1228/-71 including tests and e2e; about 327 source LoC). Stack check passed: sch-063-report-card is an ancestor of sch-062-lobby-tank-water-line and each diff holds only its task. Invariants (no answer before reveal, matching, password, prompts hidden) are untouched: the round screen shows only who answered and the viewer's own answer; the report card reads names, drinks, color.

## Non-blocking notes
- The round progress text changed from "answered"/"waiting" to "locked in"/"thinking"; the e2e specs in the stack were updated for it, and no other consumer was found.
- Hubless stack footer lists only #57 and #58; SCH-064 (depends on SCH-063) has no PR yet.

## Verdict
verdict: OPENED
pr: SCH-063 57 1be48244d5bb6e4675b3e7b7ac96d3f375684ead new
pr: SCH-062 58 d16a99e97d2eec43a639d40ead98e0974d12e8d0 new
