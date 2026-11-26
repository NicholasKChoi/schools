# SCH-029 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-029-skip-prompt-and-end-game-early-server.md

Summary: "Skip the prompt and end the game early (server)", Feature, M2 (M2.4), web-app, risk high, ~250 LOC, Depends on SCH-027 (which pulls SCH-025 and SCH-026). Covers `RoundState.discarded`, `SkipRequestSchema`, `EndRequestSchema`, pure `skipRound` and `endEarly`, service `skipPrompt` and `endGameEarly` (close-then-swap order, `stale_state` when finalize revealed first, drinks locked once on end from revealed, review kept), the discarded-round view (design question 2 as settled: round kept, `answeredPlayerIds` [], `myAnswer` null, reveal null, neither answers nor reveal read, `roundAnswers` relaxed only for that case), two routes, and client `skipPrompt` / `endGame`. Criteria cover concurrency, the finalize race, removed players, pre-change docs, no answer leaks, and api tests.

Diagrams: a flowchart (read/act/record for both operations) and a state diagram.

Open questions: none.

Overlap: none with open tickets. It uses SCH-027's end state (`lockDrinks`, `applyReview` in `buildView`, `startRound` resetting `review`) and SCH-026's removed-player filter. The ticket leaves `startRound`'s accepted transitions unchanged because an existing rules test pins that it rejects an index from `answering`, so `skipRound` builds its own round.

Notes for the manager:
- The close-then-swap order has a known edge: if a skip loses all swap attempts after `closeRound`, the round stays `answering` but closed, until its deadline plus grace lets `finalizeRound` reveal it. The design chose this order, so the ticket does not change it.
- Lint: `ticket-lint.py` with `--graph` and `--spec` printed no errors or warnings. SCH-029 has no TASK-GRAPH row yet.
- No scratch checkout was made, so there is nothing to remove.
- The ticket is `high` risk, so the item 1-15/17 self-check does not apply (spec-gate runs it).
