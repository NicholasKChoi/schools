# SCH-013 ticket report (New)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-013-game-service-rounds.md

Summary: "Add game service rounds: finalize step, submit answer, advance, end of game". Feature, M1, web-app, risk high, ~250 LOC business logic, Depends on SCH-010, SCH-005 (SCH-006/007/004 transitive via SCH-010). All changes land in `src/lib/game/service.ts` and `service.test.ts` (both new files from SCH-010; read from its ticket Scope, not from a branch). Covers: the finalize step (closeRound -> listAnswers -> getPrompt -> computeReveal -> putReveal NX -> swapRoom, max 3 attempts), `getRoomView` extended with finalize, `submitAnswer` (design ordering, per-error rows, host -> not_in_round, grace window), `advanceRoom` (not_host, finalize before from-compare, stale_state, not_enough_players, start/next/end, game_ended join after end). Criteria include concurrency tests (parallel getRoomView/submit/advance, lost swap, crash midway), late-answer exclusion, ids-only answering view, prompt secrecy, store-failure passthrough, and a rule that SCH-010's "getRoomView is read-only" test changes.

Diagram: one Mermaid flowchart (read/act/record phases of finalize plus advance).

Open question (designer): outcome when all 3 finalize swap attempts lose and the doc is still `answering`. Proposal in ticket: return the view from the latest doc (next request finalizes); alternative `store_unavailable`. Design gives the count only. ticket-lint warns on a non-`none` Open questions; it stands for this reason.

Overlap: SCH-010's `getRoomView` read-only criterion is superseded by this ticket (handled via the existing-tests rule); no code is thrown away. Note `service.ts` is shared with SCH-010, hence the dependency.

Lint: `ticket-lint.py` ran, no errors, one warning (above). No scratch checkout was made. Spec-gate checks 1-15/17 not run (risk high: spec-gate runs).
