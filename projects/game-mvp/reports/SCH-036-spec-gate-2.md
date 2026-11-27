# SCH-036 spec gate 2

Verdict: READY

Lint: no errors or warnings (rc 0). Base origin/main = 9a0bb4c, matches the ticket.

Gate 1 gaps, both closed:
1. Criterion 1 now names the viewer's "you" marker staying on one line.
2. Criterion 1 states the rule (one column up to 15 players, two from 16) and no longer quotes the constant name.

Re-checked against the code at origin/main: summary-view.tsx sorts by drinks descending (stable), uses two columns at 16 or more, wraps names with overflowWrap anywhere (no ellipsis), keeps the "you" span and drink label nowrap, and the label is ml-auto with a columnGap set. The Ended row exists at design/M2.md line 277. No stale doc elsewhere, no open questions, no code change, so no hotspot, validation, or exception-clause concerns. Risk standard and On merge none are fine.

Notes:
- Keep the existing "non-removed" wording for the player set in the row.
- The "30 players fit" sentence stays a target, as Scope says.
