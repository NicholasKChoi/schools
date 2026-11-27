# Backlog

- (milestone) Hosts can start a game from a ready-made, editable prompt pack (hand-curated prompts with accepted-answer lists, no AI), instead of authoring every prompt (M1.1). Evidence: Jackbox and Kahoot ship content. Recommended: milestone. Source: discovery milestone 2026-11-21, standard. Report: discovery/milestone-2026-11-21-1.md

- (docs) Document the end-of-game summary layout. Code: src/components/room/summary-view.tsx:SummaryView, TWO_COLUMN_FROM. Claim: the ended screen lists every player by drinks, descending; it uses two columns from 16 players and one below; names wrap inside their column and the drink label stays right-aligned. Source: [follow-up SCH-035] ticket proposal
- [follow-up SCH-035] A Next dev server page loaded as http://127.0.0.1:<port> never hydrates (stays on "Loading room..."); localhost works. Evidence: reports/SCH-035-implementer-5.md. Affects browser checks on commands.preview.
