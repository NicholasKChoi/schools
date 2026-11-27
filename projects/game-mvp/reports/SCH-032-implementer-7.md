# SCH-032 implementer report 7 (rework 1)

Ticket SCH-032, branch sch-032-host-controls-ui, tip c5e39991ca9833d945dfe538ac1067fa552df587 (was 2fce78b), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-032-host-controls-ui. No origin/<branch> ref existed, so no own-commit check applied.

## Files touched
- src/components/room/host-controls.test.tsx: "HostControls label" table restored: `answering` row back (advance button null, container not empty), a fourth column `rendersNothing` asserts `container.innerHTML === ""` for `ended` and the player viewer in `revealed`. Advance lookup in `answering` uses `named("Start game") ?? named("Next prompt")` because "End game" there is the End control, not the advance button.
- src/components/room/player-list.tsx: `REFRESH_WITHOUT_ERROR` typed `ReadonlySet<ClientErrorCode>` (optional fix).
- src/lib/client/use-room-state.test.tsx: the "drops %s without stopping" table no longer includes `player_removed` (no break can fail it: dropping is decided by sequence number, not by code); it lists `unauthorized` and `room_not_found` as before the ticket. `player_removed` stays in `TERMINAL_FAILURES` for the "stops" and "discards a follow-up" tables.

## Tests
Full `npm test`: 36 files, 1200 passed, 58 skipped, 0 failed. Pre-existing tests edited this pass: the label table rows only (restored toward the original assertions); no scope-rule violation.

## Mutation checks
Run in scratch `mutate-SCH-032` (branch + working changes committed there, provisioned with `npm ci`; no codegen/acceptance setup set). Each break made via /home/choin/git/schools/.claude/code-factory/mutate-run.py, tests run with vitest `-t`, file reset and `git diff --exit-code` after each. Scratch removed. `tree-record.sh` of the task checkout before and after (taken after the last edit, before scratch removal): identical, status ` M host-controls.test.tsx, M player-list.tsx, M use-room-state.test.tsx`, hash 84a7ccc26ee6d5fec08c1477ac46c84cbe7a50c8.

| Item | Break | Failed |
|---|---|---|
| label `ended` row | host-controls.tsx: drop `if (advance === null && end === null) return null` | label > ended (innerHTML check) |
| label `answering` row | host-controls.tsx `advanceFrom`: also accepts phase answering | label > answering |
| buttons in lobby | `advanceFrom` lobby returns null | buttons in lobby |
| buttons in answering | `skipIndex = null` | buttons in answering (and the last-prompt row) |
| buttons in answering, last prompt | `endFrom` answering only when not last prompt | buttons in answering, the last prompt only |
| buttons in ended | `endFrom` also returns for `ended` | buttons in ended |
| sends endGame once from answering | request sends `{phase:"revealed", ...}` instead of `from: end` | that test |
| closes when the phase changes | panel key drops the phase | that test (rejected alternative: key by index only) |
| Cancel row (host-controls and, same code, player-list) | confirm-action.tsx Cancel `setOpen(true)` | "Cancel closes the confirmation and sends nothing" |
| PlayerList Remove, host in lobby | `canRemove` excludes lobby | that row only |
| PlayerList Remove, host answering | excludes answering | that row only |
| PlayerList Remove, host revealed | excludes revealed | that row only |
| cross-row Escape | confirm-action.tsx: `document` keydown listener instead of container onKeyDown | "Escape in one row's confirmation leaves another row's confirmation open" |
| drops an open confirmation | player-list.tsx row `key={i}` instead of `p.playerId` | that test |
| RoundView host-viewer buttons | round-view.tsx: HostControls mount replaced with null | "RoundView host viewer" test |
| RoundView player viewer | host-controls.tsx: host-role guard removed | "has no host controls" |
| LobbyView Remove assertions | `canRemove = false` | "shows a host viewer ..." |
| use-room-state `player_removed` | removed from `TERMINAL_CODES` | "player_removed stops every source of calls..." and "discards a follow-up..." (the "drops without stopping" row was deleted, as no break fails it) |

Every listed item failed on its own check.

## Clean
build, lint (eslint + typecheck), full unit suite: pass. No codegen set. Diff limited to the three files above.

## Doc claims, pinned outputs, unverified assumptions
None added. No Bug ticket, no acceptance spec.

## Required-fixes checklist
- [x] Label table restored (innerHTML check, `answering` row)
- [x] Mutation records for every listed item; the `player_removed` "drops" row deleted
- [x] Optional: `ReadonlySet<ClientErrorCode>`

## Out-of-scope findings
None.

Status: needs_review
