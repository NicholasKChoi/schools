# SCH-037 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-037-remove-player-never-lands-on-a-due-round.md

Summary: Bug, web-app, Milestone none, priority low, risk high (concurrency and order of operations). About 15 lines of business logic in `removePlayer` (`src/lib/game/service.ts`). No dependencies. `removePlayer` runs `finalizeRound` once, and `finalizeRound` gives up silently after `SWAP_ATTEMPTS` lost swaps. The removal then lands on a round that is already due, and the id is dropped from `round.playerIds` before `storeReveal` runs, so the reveal omits the no-answer entry. The same happens when the round becomes due between retry attempts. The criteria cover: a regression test that fails at the base (all swaps lost, due round, gives `stale_state` with no removal written); the later reveal keeping the entry; the round that becomes due between attempts; the not-due path unchanged; existing tests unchanged.

Diagram: a state diagram of the removePlayer path (finalize, revealed or still due, removed or stale_state).

Open questions: none.

Overlap: none. The same finalize-once pattern in `advanceRoom`, `reviewRound`, `skipPrompt`, and `endGameEarly` was checked and left out of scope, because none of them drops a player from a round.

Lint: `ticket-lint.py --graph ... --spec` printed no errors or warnings. The self-check is not required (risk is high).

## Proposed docs item

Title: `Document that a removal never changes a round that is already due`.
Code: `src/lib/game/service.ts:removePlayer` and `finalizeRound`.
Claim: removing a player never changes a round that is already due; the removed player keeps their no-answer entry in that round's reveal. The README has no removal section, and design/M2.md (line 253) is a state-dir file, not a doc in the code repo.
