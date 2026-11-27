# SCH-032 implementer report 5

Status: needs_review

- Ticket: SCH-032, branch `sch-032-host-controls-ui`, tip `2fce78b5a374bf9611411f64272c1a08bd4932b1` (one commit on origin/main 3039a3d)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-032-host-controls-ui`

## Files touched
- `src/components/room/confirm-action.tsx` (new): `ConfirmAction`, button that swaps for focused Confirm and Cancel; Escape handled on its own container.
- `src/components/room/host-controls.tsx`: `HostControls` now renders advance, Skip prompt, End game (answering) / End game early (non-last reveal); one shared pending/error/late-result `send`.
- `src/components/room/player-list.tsx`: per-row Remove with confirmation, `removePlayer`, error/refresh handling, `useMounted` late-result rule; new props.
- `src/components/room/round-view.tsx`: mounts `HostControls`; `player_removed` in `SERVER_CHANGED` and the mounted submit path now refreshes for every `SERVER_CHANGED` code.
- `src/components/room/lobby-view.tsx`, `room-screen.tsx`: pass props to `PlayerList`; `TerminalCode` gains `player_removed`; join gate carries `removed` and shows a notice above `JoinForm`.
- `src/lib/client/use-room-state.ts`: `player_removed` in `TERMINAL_CODES`.
- Tests: `host-controls`, `player-list`, `room-screen`, `round-view`, `lobby-view`, `reveal-view` (mock only), `use-room-state` test files.

## Tests
`npm test`: 1200 passed, 58 skipped (pre-existing skips). Invariants encoded: no request before Confirm; Escape/Cancel send nothing; right ids/indexes sent; all host buttons disabled while pending; stale_state refreshes silently; late failure dropped, late ok refreshes; Remove only for host outside ended; confirmation dropped with its player; notice only after `player_removed`; `player_removed` terminal in the hook; submit `player_removed` refreshes. No acceptance spec added or edited (no harness).

## Pre-existing tests edited
- `host-controls.test.tsx` "HostControls label": `button()` now finds the advance button by name; the "answering" row removed from the null-label table (answering now has Skip/End, covered by the new "buttons in %s" table); null rows assert no advance button instead of empty HTML (ended and player rows also covered by "buttons in %s" empty lists). Rule: changed behavior gets the new expected value.
- `host-controls.test.tsx` mock gains `skipPrompt`, `endGame`; `pending` takes a mock.
- `player-list.test.tsx`: renders through a helper that passes the new props; the old tests pin a player viewer (so no Remove text). Assertions unchanged.
- `room-screen.test.tsx`: terminal table gains `player_removed`; "shows one player list with drinks" pins a player viewer not in the list (assertion unchanged); mock gains the three calls.
- `round-view.test.tsx`: mock gains calls; the "host viewer" test adds a button-names assertion; `player_removed` row added to submit-result table.
- `lobby-view.test.tsx`: host viewer test gains Remove-button assertions; mock gains `removePlayer`.
- `reveal-view.test.tsx`: mock only. The "RevealView role" table passes unchanged (it already looks up Next prompt by name and tests for any button), so no edit needed.
- `use-room-state.test.tsx`: `TERMINAL_FAILURES` gains `["player_removed", 403]`.

## Doc claims
- `confirm-action.tsx:ConfirmAction` comment "A button that swaps for Confirm and Cancel; Escape inside the pair closes it, so it cannot leak across instances." true: `onKeyDown` on its own span.
- `subject` comment "Names what the action applies to, so each trigger in a list reads differently to a screen reader." true: used in `aria-label`.
- No README/AGENTS changes.

## Mutation checks
Ran in `mutate-SCH-032` scratch (branch checkout, `npm ci` only; no codegen/acceptanceSetup configured). Task checkout was clean at tip, so `tree-record.sh` before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing. Each break reset with `git checkout --` and `git diff --exit-code` clean. All failed on the named test:
- skip `roundIndex+1` -> "skips once with the round index"; Skip offered in revealed -> buttons-in-revealed rows; End-early on last (`<=`) -> "buttons in revealed, the last prompt"; drop host check -> player rows; key ignoring round index (rejected alternative: confirmation closing by phase only) -> late-result and "closes when round index changes"; End `from` fixed to answering -> non-last reveal End test; no Escape handler -> Escape row; no autofocus -> focus test; no confirmation (opens and fires) -> ask-first tests; Confirm left open -> player-list Confirm tests.
- HostControls: late ok no refresh; stale shows error; stays disabled after failure; ok refreshes instead of applies: each failed the related tests.
- PlayerList: wrong id (first player), no applyView, no mounted guard, Remove for players, Remove in ended, narrowed refresh set (`game_ended`, `player_not_found` rows), list stays disabled, failure refreshes instead of error, Cancel confirming: each failed its named test.
- round-view `player_removed` out of `SERVER_CHANGED` -> "player_removed result"; hook terminal set without it -> two use-room-state tests; notice shown on any terminal / always; terminal check dropping `player_removed` -> room-screen tests.
- The `if (busy) return` guard I first wrote in `HostControls` send and `PlayerList` remove survived every break (disabled buttons already block a second click), so I deleted both guards. The pre-existing `tooFewPlayers` early return in the advance onClick is kept, not newly checked.
- Not separately mutated: the cross-row Escape test (Escape handler is per instance, no document listener exists to substitute), the two earliest-run mutations were against the commit before the guard deletion (no effect on the broken lines).

## Build, lint, codegen
`npm run lint && npm run typecheck`: clean. `npm run build`: succeeded. `npm test`: 1200 passed. No codegen configured. `git status` clean after commit; no tool-made side changes.

## Invariant check
No answer shown before reveal: controls render no answers (RoundView progress unchanged). One matching function: none added. Room password gates: no server changes; requests carry only `roundIndex`, `from`, `playerId` from the view. Prompts hidden: unchanged.

## Notes
- Wording chosen: Skip "Skip prompt", answering End "End game", revealed End "End game early", notice "The host removed you from this room. You can join again with a new name." (`role="status"`).
- Confirmation closes on Confirm click (not only on phase change), so a failed End/Remove shows the button again with the error.
- After Cancel/Escape focus is not moved back to the trigger.
- Unverified assumptions added: none.
- Out-of-scope findings: none.
