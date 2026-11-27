# SCH-035 spec gate 2

Verdict: READY

ticket-lint (graph + spec at origin/main): no errors, no warnings.

## Checks
- Grounded scope: summary-view.tsx and summary-view.test.tsx exist at origin/main. The code matches the Cause text (`className="gap-1"`, `style={{ columnCount }}`, `li` with `flex gap-2 break-inside-avoid`, name span with no shrink styling, `ml-auto` on the drink label). `NAME_MAX_LEN = 20` is in src/lib/game/limits.ts. `TWO_COLUMN_FROM = 16` is correct.
- Testable criteria: each is observable through computed or inline style, which jsdom can read. The gutter, name-shrink and label-nowrap tests would all fail at the base, where the elements carry no inline styles. No stale pinned numbers or code searches. Other tests that touch the component: room-screen.test.tsx finds the list by role and name "Drinks per player" and checks its order and presence only, so it is unaffected. No acceptance or e2e test references the summary.
- Open questions: none. Invariants: path-adjacent only, correctly listed. Contracts, dependencies and size: fine (about 10 LOC, no dependencies). On merge: `none`. Risk standard: correct, since there is no critical path or strong-model trigger. Docs: none stale. Input validation: not applicable. Unverified assumptions: browser multicol and wrapping are listed, and the real-browser check criterion covers them. Items 14 and 17: not applicable.

## Notes (non-blocking)
- Scope says "Keep the existing row spacing between rows", but `gap-1` in a multicol container gives no row gap, so today there is none. The implementer should keep rows as they are and add no row gap.
- Criterion 3 names the "you" marker as never wrapping or shrinking, but its test only mentions the label element. The implementer should apply the same no-wrap and no-shrink style to the marker and assert it in the same test.
- The Tailwind classes are not loaded in jsdom, so the gutter, name shrink (`min-width: 0` and a wrapping property) and label nowrap and no-shrink must be inline styles for the tests to read them. Scope already says to do this for the gutter.
