# SCH-026 spec gate (4)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-026-remove-player-server.md
Read at origin/main after `git fetch`. ticket-lint with --graph and --spec: exit 0, no errors or warnings. No scratch checkout made.

## Verdict: NEEDS_SPEC

One mechanical gap (item 2). All three gaps from gate 2 are closed by Re-spec 1. Items 1, 3-17 otherwise pass.

## Gaps

1. **Item 2 - an existing test pins the code count and its title (mechanical).** `src/lib/game/errors.test.ts` has `it("covers exactly the 16 codes of the design", ...)` with `expect(codes).toHaveLength(16)`. Adding two codes makes it fail. Scope and the last criterion only say the "error-code table" gains the two codes, and also say every other assertion stays. An implementer could leave the literal 16 and the title, or guess. Fix: in Scope's existing-tests bullet and the "Pre-existing tests keep their assertions" criterion, state the rule that the count assertion and the test title follow the code table (the new total is the table's size), alongside the `designStatus` table gaining `player_removed: 403` and `player_not_found: 404`. State it as a rule, not as "18".

## Notes (non-blocking)

- `api.test.ts` has a `Route` union, a `roomHandlers` map, and route tables (`routeBodies`, `validBodies`). The new endpoint's tests need `remove` added there. These tables do not pin completeness, so no existing assertion breaks. Scope's "no existing test pins the endpoint list" claim is correct.
- Existing UI `ProgressList` (`round-view.tsx`) maps `round.playerIds` to names with an "Unknown player" fallback, so the `revealed`-phase caveat in Scope does not crash today. The UI ticket (SCH-032) still must not rely on `round.playerIds` for names.
- Until SCH-032 lands, `use-room-state.ts` TERMINAL_CODES does not include `player_removed`, so a removed phone keeps polling with 403. Already out of scope.

## Checked and fine

- Item 1: `authenticate`, `advancedDoc`, `finalizeRound`, `advanceRoom`, `buildView`, `storeReveal`, `roundIsDue`, `SWAP_ATTEMPTS`, `ERROR_STATUS`, client `ErrorBodySchema` (derived from `ERROR_STATUS`) exist as described at origin/main.
- Item 2: the criteria are observable. The empty-round close holds (`shouldCloseRound` with 0 >= 0). The `players` count and `view.players` consumers (`host-controls.tsx` lobby count, `lobby-view.tsx`) read the filtered view, so lobby start gating is consistent client-side.
- Item 5: names and codes match design/M2.md (Types, Requests, HTTP API, Behavior rules rows for remove, removed requests, rejoin, MAX_PLAYERS).
- Item 6: ~200 LOC, no dependency, Milestone M2.
- Item 7: diagram present for the swap-guarded transition.
- Item 9: On merge is well formed.
- Item 10: `high` is right (auth path and swap-guarded transition; `criticalPaths` is empty).
- Item 11: types.ts comments are in Scope; no README or AGENTS.md statement goes stale; CONTEXT.md is covered by On merge.
- Item 12: 1 field, zod.
- Item 14: SCH-027 and SCH-029 do not rewrite the removal code; no overlap.
- Item 15: the swap and `listPlayers` assumptions and the Redis JSON round-trip are listed.
- Item 16: each hotspot has a failing-test criterion: finalize-first, the race with advance in both orders, the auth order (removed check after token verify), the guard order (`game_ended` before `player_not_found`), the no-swap repeat, the swap-loss `stale_state`, and the removed answer not schooling.
- Item 17: no rule exceptions added.
