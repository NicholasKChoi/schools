# SCH-026 spec gate (2)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-026-remove-player-server.md
Read at origin/main after `git fetch`. ticket-lint with --graph and --spec: exit 0, no errors or warnings. No scratch checkout made.

## Verdict: NEEDS_SPEC

Items 1, 3-9, 10, 12-15, 17 pass. Gaps are under items 2, 11 and 16.

## Gaps

1. **Item 16 (untested hotspot, high risk) - order "finalizeRound before the guards and the swap" has no failing test.** `removePlayer` must run `finalizeRound` first, per the design pattern. No criterion fails if it is skipped. Skipping it is visible: a removal while the round is due (all other players answered, or deadline plus grace passed) would drop the id from `round.playerIds` before the reveal is computed. The removed player's no-answer entry would then be missing from the reveal. With finalize first, the reveal is stored with the entry and "the current reveal is not changed" holds. Fix: add a criterion. A removal issued while the round is already due leaves the player in the stored reveal (as a no-answer entry) and the phase `revealed`, and `removedPlayerIds` holds the id. The criterion names a case that fails if finalize runs after the swap or not at all.

2. **Item 16 - removal racing with advance is not pinned.** The criterion "a guard that becomes true between attempts" covers `ended` and already-removed only. It does not cover the phase or round changing between attempts. Example: advance from `revealed` wins the swap first, so the retry re-reads an `answering` doc with the next round. The removed id must then be dropped from that new round's `round.playerIds`. The reverse order, where removal lands first and advance builds the round from the fresh doc's `removedPlayerIds`, must give the same end state. Fix: add a criterion for both orders. It uses a store wrapper that lets the other call's swap land between attempts, as the existing service tests do. It asserts the id is in `removedPlayerIds` and in neither the new round's `playerIds` nor its view.

3. **Item 2 - the effect on the removed player's own answer is not stated (mechanical).** Scope drops the id from `round.playerIds`, and `storeReveal` builds the reveal only from players in `round.playerIds`. So an answer the removed player already submitted never reaches the reveal and cannot school anyone. Nothing in the criteria says so, and an implementer could keep the answer counted. Fix: add a criterion for the `answering` case Scope already states. A player who answered, then was removed, appears in neither the reveal nor the round's `answeredPlayerIds`. Another player who typed the same answer is not schooled by it.

4. **Item 11 - code comments made untrue (mechanical).** `src/lib/game/types.ts` is in Scope only to add the field, but two comments there go stale:
   - `RoundState.playerIds` reads "Players at round start, join order; never the host". After this change it loses the removed id during `answering`.
   - `RoomView.players` reads "Join order (joinedAt, then playerId); never contains the host". After this change it also excludes removed players.
   Fix: add both comment updates to the `types.ts` bullet. The state-dir CONTEXT.md lines 13-15, 39 and 48-50 (endpoint and service lists) are covered by On merge.

## Notes (non-blocking)

- The criterion "throws `stale_state` after `SWAP_ATTEMPTS` tries" quotes a current constant. Better as "the same number of attempts as advance". The existing test at service.test.ts around line 944 counts swaps.
- In `revealed`, the view's `round.playerIds` and `answeredPlayerIds` still contain the removed id (the round is left untouched by design), while `players` excludes them. The UI ticket must not look names up through `round.playerIds`.
- Until the UI ticket lands, `use-room-state.ts` may not treat `player_removed` as terminal, so a removed phone keeps polling and getting 403. Already out of scope.
- Unverified assumptions could add that the Redis store round-trips the optional `removedPlayerIds` field through `swapRoom` unchanged. It stores the doc as JSON, so low risk.

## Checked and fine

- Scope files and functions exist at origin/main: `authenticate`, `advancedDoc`, `finalizeRound`, `buildRoomView`, `startRound`, the advance route, client `request`, and `PLAYER_ID_PATTERN` in limits.ts.
- Names and contracts match design/M2.md (Types, Requests, HTTP API, Behavior rules).
- The existing test that pins the code set is `errors.test.ts` `designStatus` (Scope covers it). `api.test.ts` `VIEW_KEYS` is unaffected because the view shape does not change.
- Client `ErrorBodySchema` derives from `ERROR_STATUS`, as the ticket says.
- Risk `high` is right: concurrency, swap-guarded state machine, and the auth invariant.
- Size ~200 lines.
- Diagram present.
- On merge is well formed.
- Open questions: none.
- No rule exceptions added.
- The input schema has 1 field and uses zod.
