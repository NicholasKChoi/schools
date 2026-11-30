# SCH-063 ticket author (report 3, re-spec 1)

Ticket: `/home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-063-report-card.md`

## Summary

SCH-063, "Turn the ended screen into a report card with a fish tally and the class superlatives" (web-app, M5, ~150 business-logic lines, Risk standard), re-specced for both gaps in `reports/SCH-063-spec-gate-2.md`. Its criteria still cover `FishTally`, `superlatives`, `SummaryView` rank and rows, the cap and column switch at 16, ended-screen order and region, the e2e fit, long names, and reduced motion. Diagrams: none; it changes one component and no core control loop, as before.

## Changes

- **Gap 1 (row height against fit)**: I checked this against `origin/main`. `src/app/r/[roomId]/page.tsx` `main` has `py-8 gap-6`. The `ended` branch of `PhaseView` uses `gap-4` and a `text-3xl` h2. `design/M5.md` Defaults ("at 30 players the card fits one 375x667 screen") and Decisions ("compact two-column rows") set the fit rule but no row height. The mockup's `.rc-row` (`padding: 6px 0`, name and count grid, tally on its own line, `.superl` inline at 17px) comes to about 45 px. I removed the "about 38 px or less" number from Scope item 3. Item 3 now states the fit rule: at 30 players with both labels and the "you" pill present, the card ends at or above 667 px from scroll 0 under the existing page padding.
  - The levers it names all sit inside the card: tighter gaps between the card's children, a smaller heading, the count on the name line, less row padding, a smaller row text size or line height in two-column mode, and putting a superlative label on its row's tally line.
  - It also states what is not a lever: the room page's `main` padding and gap, which other room screens share, and clipping names.
  - I found one more cause the gate did not name. In a column about 160 px wide, a 10-character name, "Most schooled", and "13 drinks" do not fit on one line, so a labeled row would wrap. That is why label placement is a lever, and why item 3's label wording now allows the tally line.
  - Criterion 10 now also asserts that the slash, a `+N`, both labels, and the pill are on screen before it measures.
- **Gap 2 [mechanical]**: Criterion 10 now needs a player at 7 or more drinks for `+N`, since the two-column cap is 6. It keeps a player at 5 or more for the slash, one at 0, and a tie. I tagged it `(respec 1)`.
- **Depends on**: I changed it to `SCH-058, SCH-059, SCH-060` to match the TASK-GRAPH row. SCH-057 comes in through SCH-059 and SCH-060, which both depend on it. The Scope preamble still describes SCH-057's end state and now says why that is safe.
- I appended `## Re-spec 1 - 2026-11-29`. The ticket had no earlier history headings.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/schools origin/main` found no errors. The `sibling-overlap` warnings with SCH-061 and SCH-062 are still there. They are the ones spec-gate-2 already judged parallel-safe:
- SCH-063 edits only the `ended` branch, and SCH-061 and SCH-062 edit other branches of `PhaseView`.
- SCH-063 reads `PlayerView.color`, `fish.tsx`, and `e2e/helpers.ts`. SCH-058, SCH-059, and SCH-057 own them, and those land first.
- `README.md` is named only to say there are no doc changes.
- The only shared edit is `room-screen.test.tsx`, which risks a textual conflict but no semantic one.

No self-check is needed: the Risk is standard, so spec-gate runs it.

## Open questions

none

## Overlap

None beyond the sibling-overlap notes above.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-063-report-card.md
risk: standard
questions: 0
