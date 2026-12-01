# SCH-074 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-074-document-player-name-fish-color.md

Summary: Docs ticket, component web-app, Milestone none, Risk low, 0 business-logic LOC, no dependencies. Adds one README section (after "Fish motion props") saying player names take the player's fish color via `src/components/room/player-name.tsx:PlayerName` and `src/lib/game/fish-color.ts:fishColorVar`. It covers the lobby `PlayerList`, the reveal (`Names`, `RejectedSection`, `LoneAnswer`), the progress list `ProgressList`, and the summary `Row`. It also states that a removed player's reveal entry gets `fallbackFishColor` through `playerColor`, and that `Unknown player` and accessible labels stay uncolored. Four criteria: the claims are true against the code, the removed-player and placeholder claims are present, code is named by symbol, and the change is docs-only with lint and tests passing.

Backlog item correction: the item named `fishColorVar` as the direct source at each site. At origin/main the sites go through `PlayerName` (which calls `fishColorVar`) and `playerColor` (which falls back to `fallbackFishColor`). The ticket uses those names.

Docs search: `git grep -i "color|colour|fish"` over README.md and AGENTS.md found no existing statement about name styling, so no doc becomes untrue.

Self-check (items 1-15, 17): all ok or n/a. Items 2, 11 and 17 are met by the docs search above. Test-related items are n/a for a docs-only change. Lint ran clean with `--graph --spec`. Invariants lists four entries because their `Paths:` match the named code; lint required it.

Diagrams: none. Open questions: 0. Overlap with other tickets: none (SCH-072 also edits README.md but is integrated).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-074-document-player-name-fish-color.md
risk: low
questions: 0
