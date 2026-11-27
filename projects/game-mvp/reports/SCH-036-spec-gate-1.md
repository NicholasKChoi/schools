# SCH-036 spec gate 1

Verdict: NEEDS_SPEC (two mechanical gaps)

Lint: ticket-lint printed no errors or warnings. Base origin/main = 9a0bb4c, which matches the ticket.

## Checked and fine
- Grounded scope: summary-view.tsx, TWO_COLUMN_FROM, drinkLabel in player-list.tsx, and the Ended row (design/M2.md line 277) all exist. Code matches the ticket's claims: sort is stable on drinks descending, 2 columns at >=16, name uses overflowWrap anywhere with no ellipsis, the "you" span and drink label are nowrap with flexShrink 0, the label is ml-auto, columnGap is set.
- Docs search: summary-view appears in no other markdown doc; no stale doc found.
- No open questions, no unverified assumptions, no code change, so no hotspots, no input validation, no exception clauses, no throwaway overlap.
- Risk standard is acceptable for a docs-only ticket (the ticket's reasoning is stated). On merge `none` is correct.

## Gaps
1. Testable criteria - mechanical - Acceptance criterion 1 omits the viewer's "you" marker, though Context and Scope list it as a missing claim (one line, full size). An implementer could skip it and still pass. Fix: add to criterion 1 that the viewer's own "you" marker stays on one line.
2. Testable criteria - mechanical - Criterion 1 says "the one-column and two-column rule matching `TWO_COLUMN_FROM`", which quotes a current constant name instead of stating behavior. Fix: state the behavior in the criterion: one column up to 15 players, two columns from 16, the same as the row's existing "above 15" rule. Keep the constant name out of the criterion. Whether the doc row names the constant is the implementer's choice.

## Notes
- The current row says "every non-removed player"; the ticket's "every player in the view" is consistent, since RoomView.players never contains removed players (types.ts line 144). Keep the "non-removed" wording.
- Criterion 2 "does not contradict SummaryView" is reviewer-checkable by reading; fine for a docs ticket.
