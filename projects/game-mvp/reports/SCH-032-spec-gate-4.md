# SCH-032 spec gate (round 4)

Verdict: READY

Checked at origin/main plus the end state of SCH-026, SCH-029 and SCH-030. None of them has a branch, so I read their tickets. `ticket-lint.py` printed no errors or warnings. `code-repo.sh` printed `/home/choin/git/schools`. Both gaps from `SCH-032-spec-gate-2.md` are closed:
- The `reveal-view.test.tsx` and `player-list.test.tsx` `rowNames` dependencies are now in the Scope rule.
- `PlayerList` has the late-result rule and a matching criterion.

## Check results

- **Grounded scope (1)**: `HostControls`, `AdvanceButton`, `useMounted`, `SERVER_CHANGED`, `TERMINAL_CODES`, `RoomGate`, `ActiveRoom`, `PhaseView` and `RoundPanel` exist at origin/main as described. `RevealView` and `LobbyView` already mount `HostControls`. `RoundView` does not mount it yet, as the ticket says.
- **Existing tests (2)**:
  - Searched the unit tests for `ByRole("button")` and the `PlayerList` and `HostControls` callers.
  - Every dependent test is covered by the Scope rule or its named examples. These are `host-controls.test.tsx` (the unnamed `button()` helper), `reveal-view.test.tsx` line 121, `player-list.test.tsx` and `room-screen.test.tsx` (`ended` expects no buttons).
  - `lobby-view.test.tsx` `rowNames` reads `firstChild`, so it is unaffected. The host test there still finds Start game by name.
  - No criterion pins a stale number or list. The wording describes behavior.
- **Open questions (3)**: none. Design questions 3 and 4 are settled.
- **Invariants (4)**: listed. No criterion contradicts them.
- **Contracts (5)**: the names match the SCH-026 and SCH-029 tickets.
  - `removePlayer(roomId, session, req)`, `skipPrompt`, `endGame` and the `player_removed` and `player_not_found` codes all match.
  - `ClientErrorCode` derives from `ERROR_STATUS`.
  - The `EndRequest` `from` shape matches.
- **Size, risk, On merge, Diagrams, Decisions (6-10)**:
  - The estimate is 250 lines of UI logic.
  - Risk `standard` is right. There are no `criticalPaths`, and this is UI only.
  - `On merge: none` is right.
  - The no-diagram note holds.
  - The behavior matches the design M2.md rows for remove, removed player's client, Defaults and Destructive actions.
- **Docs (11)**: no doc becomes untrue.
- **Input validation (12)**: not triggered. The ticket adds no trust-boundary input.
- **Correct as written (13)**: the quoted behaviors (existing advance-button late-result handling, `stale_state` refresh) match the code.
- **Throwaway work (14)**: no overlap. SCH-028 edits the same `reveal-view.test.tsx` row, and the ticket takes that edit on itself.
- **Items 15-17**: not triggered. The ticket is `standard` risk, has no external service and adds no rule exceptions.

## Notes (non-blocking)

- The TASK-GRAPH `status` is `needs_spec` and should be moved to `spec_ready` by the manager.
- On a submit that fails with `player_removed`, the ticket says "refresh(); the form's other error handling is unchanged". Adding it to `SERVER_CHANGED` also shows the inline error, as `round_closed` does. That is acceptable, because the next poll replaces the screen. The criterion only requires that `refresh()` is called.
- `host-controls.test.tsx` has other describes ("errors", "late results") that use the unnamed `button()` helper. The Scope rule's "not a closed list" wording covers them. The implementer should update that helper to find the advance button by name.
