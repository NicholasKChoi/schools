# SCH-030 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-030-drink-tally-ui-and-end-summary.md

Summary: Feature, M2.3, web-app, risk standard, ~120 LOC, Depends on SCH-027. PlayerList shows `PlayerView.drinks` outside the lobby (lobby stays name-only). New `SummaryView` sorts players by drinks descending, ties in join order, one column up to 15 players and two from 16. `PhaseView` mounts PlayerList below RoundView/RevealView; ended shows "Game over", the summary, RevealView only when `reveal` is non-null, then the link home.

Diagrams: none (single-component UI change).
Open questions: none.
Overlap: none. SCH-028 edits reveal-view.tsx only; the later host-controls ticket edits player-list.tsx after this one.

Judgment calls:
- Drinks are hidden in the lobby, where every count is 0. This keeps the lobby tests valid.
- The column count is read from computed style. The ticket suggests an inline `columnCount` style as an example, because jsdom has no Tailwind stylesheet.
- Existing tests are listed as a rule with examples. Name text in answering/revealed may become ambiguous in room-screen tests now that PlayerList also renders names.

ticket-lint with `--spec` against origin/main: no errors or warnings.
