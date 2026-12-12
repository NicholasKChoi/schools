# SCH-084 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-084-reveal-late-joiner-note.md

Summary: Bug, web-app, standalone, standard risk (adjacent invariants by path, no code in a core loop), about 15 LOC, no dependencies. Cause: the "play from the next round" note lives only in `RoundPanel` (`round-view.tsx`, answering phase, guarded by `!inRound`). `RevealView` (`reveal-view.tsx`) shows "Waiting for the host" to every non-host and never checks `round.playerIds`. Tests missed it because `makeView` in `reveal-view.test.tsx` puts every viewer in the round. Scope adds the note in `RevealView` for a player outside `round.playerIds` in phase `revealed` only. It is not shown in `ended`, since joining is closed there, and the host never sees it. Criteria cover the base-failing case, the "Waiting for the host" line kept, and three negatives: a player in the round, the host, and the ended phase.

Diagrams: none (single-component, no diagram required).
Open questions: none. Overlap with open tickets: none (no sibling rows).
Lint: ticket-lint with --graph and --spec exits 0 after one fix, a state-dir design path in Scope that lint could not find at origin/main. No scratch checkout was made.

## Proposed docs item

Title: Document the late-join rule for players who join during the reveal
Code: `src/components/room/reveal-view.tsx:RevealView`, `src/components/room/round-view.tsx:RoundPanel`, `src/lib/game/service.ts:joinRoom`
Claim to add: a player may join in any phase except ended. A player who joins after a round starts is not in that round's `playerIds`, sees the prompt or reveal but cannot answer, and plays from the next round. No code-repo doc covers this today. Only the M1 design in the state dir does, for the answering phase.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-084-reveal-late-joiner-note.md
risk: standard
questions: 0
