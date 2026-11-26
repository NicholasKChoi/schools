# SCH-021 ticket report 9 (re-spec 2, mechanical)

File: tickets/SCH-021-no-answer-counts-as-schooled.md

- Scope "Regression tests" line: dropped "lone no-answer row showing the schooled marker" from the must-fail-at-base list. Added that the lone no-answer view test need not fail at the base, because the view renders the server's `schooled` and the lone rule fails at the base in `match.test.ts` (tagged respec 2).
- Criterion 4 repeats no base-failure clause for the lone view test, so it is unchanged.
- Appended `## Re-spec 2 - 2026-11-24`. The branch at 153df98 stands, with no code change.
- ticket-lint (--graph, --spec origin/main): exit 0, no errors or warnings.
- No diagrams changed. No open questions. No overlap with other tickets.
