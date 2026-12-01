# SCH-073 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-073-player-name-fish-color.md

Summary: Bug, web-app, Milestone none, Risk standard, ~30 LOC, Depends on none. Player names render in plain ink at five sites (`player-list.tsx` PlayerList, `reveal-view.tsx` Names / RejectedSection / LoneAnswer, `round-view.tsx` ProgressList, `summary-view.tsx` Row); only the fish next to them reads `color`. Scope adds one small shared name component (text color `fishColorVar(color)`, same single element so text queries still match) and uses it at those sites. Color comes from `p.color` or `playerColor(players, id)` (fallback for removed players, matching their fish). Contrast on the chalkboard tokens was computed: `--f1` to `--f5` are at least 5.1:1 against `--paper`, `--paper-2`, and `--bg`, in both default and dark overrides, so no new token is needed. Criteria cover per-site color, color equals the player's own fish, removed-player fallback, "Unknown player" stays default, aria-labels unchanged, and existing text queries.

Diagrams: none (single component, not a control loop).
Open questions: none.
Overlap with open tickets: none (no sibling in flight; no Depends on).
Lint: ticket-lint with --graph and --spec ran clean.
Type: launch Type Bug, written Type Bug.

## Proposed docs item

Title: Document that player names take the player's fish color
Code: `src/components/room/player-list.tsx:PlayerList`, `reveal-view.tsx:Names`, `round-view.tsx:ProgressList`, `summary-view.tsx:Row`, via `src/lib/game/fish-color.ts:fishColorVar` and `playerColor`.
Claim to add: a player's name is shown in the same fish color as that player's fish on every room screen, and a player missing from the room list (removed) gets the id-derived fallback color.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-073-player-name-fish-color.md
risk: standard
questions: 0
