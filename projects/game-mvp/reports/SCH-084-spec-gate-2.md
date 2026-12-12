# SCH-084 spec gate (report 2)

Read at origin/main after `git fetch`. ticket-lint reported no errors and no warnings.

## Checks
- Grounded scope: `RevealView` in `src/components/room/reveal-view.tsx`, `RoundPanel`/`inRound` in `round-view.tsx`, the "RoundView mid-round joiner" test, and the `RevealView role` table all exist as described. The `<p>Waiting for the host</p>` line and the missing `round.playerIds` check are as the ticket states.
- Testable criteria: every criterion is observable by a unit test. No search criteria, no pinned counts. Existing tests that depend on the change: none found. The `RevealView role` rows, `room-rejoin.test.tsx` and `room-screen.test.tsx` all put the viewer in `round.playerIds`, and the new note is a separate element so the "Waiting for the host" assertions still hold. No e2e spec asserts on a late joiner in reveal.
- Invariants, contracts, dependencies, size (15 LOC), diagrams, decisions, On merge (`none`), risk (standard: no critical path or strong-model trigger), docs (README/docs/e2e grep finds no statement of the late-join rule for the reveal), input validation (none), rule exceptions (none added), unverified assumptions (none needed): all pass.
- `RoomView.round` is non-null outside the lobby, so reading `view.round.playerIds` in `revealed` is safe. The component already null-guards via `view.round?.`, and the implementer should keep that guard.

## Notes
- The `Docs:` line holds a stray backticked phrase ("Document the late-join rule for players who join during the reveal"), while Scope says no doc becomes untrue. It is harmless, but the author may want to clean it.
- The new test needs a viewer who is in `view.players` but not in `round.playerIds`. The local `makeView` derives both from `entries`, so the implementer must override `round.playerIds` or add an entry-less player.
- A removed player is dropped from `round.playerIds` (`rules.ts`). The ticket's rule would show them the note if a stale view reached them. This is an edge case, and removal presumably ejects them anyway.

## Verdict
verdict: READY
