# SCH-035 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-035-end-summary-column-gutter.md

Summary: Bug, web-app, standalone, Risk standard, about 10 lines of business logic, no dependencies. Root cause: `gap-1` on the multi-column `ul` in `SummaryView` (`src/components/room/summary-view.tsx`) sets `column-gap` to 4 px, and the right-aligned `ml-auto` drink count then sits next to the next column's name. A second defect the reviews predicted is that the name span keeps its min-content width, so a 20-character name at 375 px (about 165 px per column) spills into the next column. Scope: wider gutter readable as a computed style, a name that wraps inside its column (not truncated), a drink label that never wraps, and 30 players kept on one screen at 375x667 and 390x844. Criteria: a gutter test and a long-name test, each failing at the base; existing tests unchanged; a real-browser preview check recorded in the implementer's report. The exact gutter width is left to the implementer.

Diagrams: none (single component).
Open questions: none. Overlap with other tickets: none found.
Lint: ticket-lint with --spec printed no errors or warnings.
No scratch checkout was created.

## Proposed docs item

Title: Document the end-of-game summary layout
Code: `src/components/room/summary-view.tsx:SummaryView`, `TWO_COLUMN_FROM`
Claim to add: the ended screen lists every player by drinks, descending; it uses two columns from 16 players and one below; names wrap inside their column and the drink label stays right-aligned.
