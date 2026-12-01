# SCH-073 spec-gate report 2

Checked at origin/main. The ticket-lint run printed no errors or warnings. Every file and symbol the scope names exists: `player-list.tsx`, `reveal-view.tsx` (Names, RejectedSection and LoneAnswer at lines 92, 130 and 202), `round-view.tsx` ProgressList, `summary-view.tsx` Row, and `fishColorVar`, `playerColor` and `fallbackFishColor` in `fish-color.ts`.

Items 1 to 17 hold:
- Criteria are observable and testable. Colors are asserted through computed or inline style, and the fallback and "Unknown player" cases are named.
- A search for other places that render `.name` found nothing beyond the listed sites. The other hits are aria-labels, the confirm `subject`, pack names and the join-form error, all covered by the exclusions or out of scope.
- No open questions, no dependencies, and no new input at a trust boundary.
- No docs go stale: the README has no section on name styling.
- Risk `standard` is right. No invariant is touched beyond the adjacent ones the ticket lists.

## Notes

- The summary test at `summary-view.test.tsx` lines 70 to 80 reads `getComputedStyle(screen.getByText(name))` and expects `minWidth` 0px, `overflowWrap` anywhere, and a name span that can shrink. The shared name component must therefore pass the site's `className` and `style` through to its single element. The implementer will meet this at once because the ticket requires the tests to pass unchanged, but a one-line mention in Scope would save a round trip.
- Criterion 2 says "the `Fish` svg color for the same player". `round-view.tsx` draws its fish at line 190, outside the progress list. The reveal draws `FishSchool` and `Fish` at lines 120, 155 and 198. The test can compare against `playerColor`'s `fishColorVar`, or against the fish svgs on the same screen.
- The aria-label criterion is a regression guard that already holds at the base. That is acceptable for a guard.

## Verdict
verdict: READY
