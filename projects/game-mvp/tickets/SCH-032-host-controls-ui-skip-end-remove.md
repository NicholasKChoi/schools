# SCH-032: Add the host's Skip, End game and Remove controls and the removed-player notice

- **Type**: Feature
- **Component**: web-app
- **Milestone**: M2
- **Priority**: medium
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 250 (`host-controls.tsx` Skip and End with the confirmation, `player-list.tsx` Remove with the confirmation, `round-view.tsx` mount and `player_removed` refresh, `use-room-state.ts` terminal code, `room-screen.tsx` gate notice and `PlayerList` props; UI logic only, tests excluded). One unit: the three controls share one request, pending and confirmation pattern.
- **Depends on**: SCH-026, SCH-029, SCH-030
- **On merge**: none
- **Source**: M2 criterion M2.4; design/M2.md (UI table rows "Answering", "End-early button", "Player list", "Gate", Behavior rules "remove", "removed player's client", Defaults "Destructive actions"); plans/M2.md outline G, design questions 3 and 4 settled as proposed

## Context

The server can now skip a prompt, end the game early and remove a player (SCH-026, SCH-029), but the host has no button for any of them, and a removed player's phone would sit on an error. This ticket adds the host's controls (Skip prompt and End game while answering, End beside Next on a non-last reveal, Remove per player), a confirmation for each destructive action, and the terminal handling that sends a removed player back to the join form with a notice. The client sends only prompt indexes, phases and player ids from the view; it decides nothing about answers.

## Scope

Names from SCH-026, SCH-029 and SCH-030 (none integrated yet) are their end state, used exactly: client `removePlayer(roomId, session, { playerId })`, `skipPrompt(roomId, session, { roundIndex })` and `endGame(roomId, session, { from })` in `src/lib/client/api.ts`, each returning `ApiResult<RoomView>` (`from` is `{ phase: "answering" | "revealed", roundIndex }`, the `EndRequest` shape from `src/lib/game/schemas.ts`); the `player_removed` and `player_not_found` codes, which `ClientErrorCode` accepts because it derives from `ERROR_STATUS`; `RoomView.players` already excludes removed players; `PlayerList` showing each player's drinks and mounted by `PhaseView` below the phase view in `answering` and `revealed` (not `ended`, which shows `SummaryView`); in `ended` a discarded last round has `reveal` null. This ticket does not edit the server, `api.ts`, or the summary.

- `src/components/room/host-controls.tsx` (`HostControls`):
  - Today it renders only the advance button, for `lobby` and `revealed`, and renders nothing in `answering`. For a host viewer it now also renders:
    - in `answering`: "Skip prompt" (sends `skipPrompt` with `roundIndex` = `view.round.index`, no confirmation) and "End game" (sends `endGame` with `from` = `{ phase: "answering", roundIndex }`, after the confirmation below). Both show on the last prompt too.
    - in `revealed`: an End-early button next to the existing advance button, labelled so it reads differently from Next (wording left to the implementer; not "End game" if the advance button reads "End game"), sending `endGame` with `from` = `{ phase: "revealed", roundIndex }`, after the confirmation. It is not rendered when the reveal is the last prompt's (`round.index` is `promptCount - 1`), where the advance button already reads "End game" and ends the game. (Design question 4, as proposed.)
    - nothing extra in `lobby` and `ended`.
  - A player viewer sees none of Skip, End or the advance button, as today.
  - Confirmation for End: an inline confirm step, not a native `confirm()` (the design lets the ticket choose; inline is testable in jsdom). Pressing the End button swaps it for a Confirm button and a Cancel button; Confirm takes focus when it appears; Escape and Cancel close the confirmation and send nothing; Confirm sends the request. The confirmation closes when the phase or round index changes.
  - Request handling follows the existing advance button (`advanceRoom` call, `useMounted` guard, `applyView` on success). While any host-control request is in flight (the advance button, Skip, End or Confirm) all of those buttons are disabled and a second request cannot start. `stale_state` calls `refresh()` and shows no error; any other error shows the message inline (`role="alert"`) and re-enables the buttons. A result that settles after the phase or round changed, or after unmount, is handled as the existing late-result tests require (a failure is dropped, an ok refreshes instead of applying).
- `src/components/room/round-view.tsx`: `RoundView` mounts `HostControls` (it returns null for a player), below the progress list, so the host gets Skip and End in `answering`. A submit that fails with `player_removed` calls `refresh()` (add it to `SERVER_CHANGED`), so the next poll returns the terminal code instead of leaving the removed player on an inline error; the form's other error handling is unchanged.
- `src/components/room/player-list.tsx` (`PlayerList`): takes the props it needs to send a request (`roomId`, `session`, `applyView`, `refresh`, as `HostControls` takes them). For a host viewer, in every phase except `ended`, each row has a "Remove" button whose accessible name includes the player's name. Pressing it swaps that row's button for Confirm and Cancel (Confirm takes focus; Escape and Cancel restore Remove and send nothing); Confirm sends `removePlayer` with that row's `playerId`. A player viewer, and any viewer in `ended`, sees no Remove. In flight, every Remove and Confirm button is disabled. On success `applyView`; `stale_state`, `game_ended` and `player_not_found` call `refresh()` with no inline error; any other error shows inline with `role="alert"`. An open confirmation for a player who is no longer in `view.players` is dropped. `PlayerList` keeps showing the view's order, drinks and the "you" mark (SCH-030). `PlayerList` follows the same late-result rule as `HostControls` (`useMounted` guard): after unmount a failure is dropped and an ok calls `refresh()` instead of `applyView` (the phase can reach `ended`, or the host can press End, while a Remove is in flight and `PhaseView` unmounts the list). `PlayerList` and `HostControls` keep independent pending state: a Remove and an End can be in flight together by intent, and the server's `stale_state` with `refresh()` covers the race. Escape is handled per confirmation (on the row's or the control's own container, for example `onKeyDown`), not by a document listener, so it cannot leak across rows.
- `src/components/room/lobby-view.tsx` and `src/components/room/room-screen.tsx` `PhaseView`: pass the request props to every `PlayerList` they render (the lobby keeps its own list, and the list in `answering` and `revealed` that SCH-030 mounts).
- `src/lib/client/use-room-state.ts`: `player_removed` joins the terminal codes (`TERMINAL_CODES`), so polling stops and the hook reports it, like `unauthorized`.
- `src/components/room/room-screen.tsx` (`RoomGate`, `ActiveRoom`): `TerminalCode` gains `player_removed`. On it `ActiveRoom` calls `clearSession(roomId)` (as for the other terminal codes) and the gate goes to the join state with a removed flag; the join state then shows a "removed from this room" notice above the `JoinForm` (wording left to the implementer). The notice does not show on a plain `unauthorized`, on first load with no session, or after the player joins again. A removed player can rejoin under a new name through the form; the same name gets the server's `name_taken`, which `JoinForm` already shows.
- Existing tests that depend on the change (rule, not a closed list): a test of the changed behavior gets the new expected value; any other test keeps its assertions and, where its setup now renders more buttons, pins the old setting in its setup. Examples the search found: the `host-controls.test.tsx` "HostControls label" and "request" tables (a host in `answering` or `revealed` now also gets the new buttons, so lookups by role must name the advance button); `room-screen.test.tsx` "RoomScreen terminal errors" table (gains `player_removed`) and the phase tests, which assert there are no buttons in `ended` and must keep that; `round-view.test.tsx` "host viewer" (host now has buttons; the no-form assertions stay); `lobby-view.test.tsx` "host viewer" (Remove buttons now exist for a host); `player-list.test.tsx` (renders `PlayerList` with only a view and so needs the new props; `makeRoomView` defaults to a host viewer, so the tests that read row text through `rowNames` ("renders players in the order given", "renders an empty list") now see Remove text and must pin a player viewer or read the name element in setup); `reveal-view.test.tsx` (the "RevealView role" table reads `queryByRole("button")`, and the revealed-host row, a non-last reveal, now has two buttons, so that row looks up the advance button by name and keeps its "Next prompt" expectation; the player and ended rows keep their assertions; SCH-028 also edits this row and does not order itself against this ticket, so this ticket makes the edit); `use-room-state.test.tsx` terminal-code table (gains `player_removed`). Tests that mock `@/lib/client/api` (`host-controls`, `reveal-view`, `lobby-view`, `room-screen`, `player-list` tests) add `skipPrompt`, `endGame` and `removePlayer` to the mock factory when they reach those calls.
- Docs and comments: `README.md` and `AGENTS.md` do not describe the screens or the host's controls (searched); the `HostControls` and `TERMINAL_CODES` comments, if any, stay true. No doc becomes untrue.

**Out of scope:** any server, route, schema or `api.ts` change; the summary and drink tally (SCH-030); the reveal review controls (SCH-028); an End-early control on the last prompt's reveal; a confirmation for Skip; undoing a removal; the removed notice for the host; layout fit on a phone (M2.6).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A host in `answering` sees "Skip prompt" and "End game"; pressing Skip sends `skipPrompt` once with the current `round.index` and no confirmation, and on success the returned view is applied. A player viewer in the same phase sees neither button. A test fails if a player sees either, or if Skip asks for a confirmation.
- [ ] End game in `answering` asks for a confirmation first: pressing it sends nothing and shows Confirm and Cancel, Confirm has focus, Escape and Cancel send nothing and bring the End button back, and Confirm sends `endGame` once with `from` `{ phase: "answering", roundIndex }`. A test fails if `endGame` is called before Confirm, or if the confirmation stays open after Escape or after the round index changes.
- [ ] On a `revealed` reveal that is not the last prompt's, the host sees the advance button and an End-early button, and End-early goes through the same confirmation and sends `from` `{ phase: "revealed", roundIndex }`; on the last prompt's reveal only the advance button shows (a test with `round.index` = `promptCount - 1` and one with a smaller index fails if the End-early button is on the wrong one). A player sees neither in `revealed`, and nobody sees Skip or End-early in `lobby` or `ended`.
- [ ] While a Skip, End confirm or advance request is pending, every one of those buttons is disabled and a second click sends nothing (the test checks the buttons enabled first, then pending, then re-enabled after a non-`stale_state` failure). `stale_state` on any of them calls `refresh()` and shows no error; another failure (for example `network_error`) shows its message in an alert and sends no `refresh()`.
- [ ] A late result is handled like the advance button's: a failure that settles after the round index changed or after unmount shows nothing, and an ok that settles then calls `refresh()` instead of `applyView`.
- [ ] For a host in `lobby`, `answering` and `revealed`, every row of `PlayerList` has a Remove button named for that player; in `ended` and for a player viewer there is none. Pressing Remove sends nothing and swaps that row's button for Confirm (focused) and Cancel; Escape and Cancel restore it with no request; Confirm sends `removePlayer` once with that row's `playerId` (a test with two rows fails if the wrong id is sent). While the request is pending all Remove and Confirm buttons are disabled; success applies the view; `stale_state`, `game_ended` and `player_not_found` call `refresh()` with no alert; another failure shows an alert and no `refresh()`. (respec 1) A Remove that settles after the list unmounted: a failure shows nothing, and an ok calls `refresh()` and not `applyView` (a test fails if `applyView` is called after unmount).
- [ ] An open Remove confirmation for a player who disappears from `view.players` (a re-render with that player removed) closes, and a later row with the same position does not inherit it (a test fails if the next player's row shows Confirm).
- [ ] `player_removed` from polling (the hook returning it) ends in the join state: `clearSession` runs for the room, no active room view renders, and the removed notice appears above the join form. The test first asserts the opposite state (an active view for the same session shows no notice and no form). With `unauthorized` instead, the join form shows without the notice, and with a first load with no session the form shows without the notice. After a successful join following the notice, the notice is gone.
- [ ] `use-room-state` treats `player_removed` as terminal: after a poll returns it, polling stops and `error` is `player_removed`; a test fails if a later interval fires another fetch.
- [ ] A player's answer submit that fails with `player_removed` calls `refresh()` (the next poll then takes the terminal path); a test fails if it only shows the inline error. The other submit error cases keep their behavior.
- [ ] The new controls render no player id, token or password text, and none computes or compares answers; the requests carry only `roundIndex`, `from` and a `playerId` taken from the view.
- [ ] Pre-existing tests keep their assertions apart from the edits the Scope rule lists, including "no buttons" in `ended`.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-26

- Underspecified: `PlayerList` late-result rule, two existing-test dependencies (`reveal-view.test.tsx`, `player-list.test.tsx` row text), api mock additions, independent pending state and Escape placement.
- Changed: Scope and the Remove criterion (tagged respec 1).
- Branch work: none exists yet.

## Rework 1 - 2026-11-26 (review)

Review report: reports/SCH-032-review-6.md (tip 2fce78b5a374bf9611411f64272c1a08bd4932b1). No production-code defect; both findings are in tests.

### Findings

1. `src/components/room/host-controls.test.tsx:110-113`: the "HostControls label" table's null rows (`ended`, player viewer in `revealed`) used to assert nothing renders (`container.innerHTML === ""`); they now only assert no advance button. The `answering` row was deleted instead of kept. No scope rule allows weakening these.
2. Mutation record in `reports/SCH-032-implementer-5.md` is incomplete: new or changed test items with no recorded failing break: HostControls (label `ended` row; "buttons in %s" rows for lobby, answering, answering on the last prompt, ended; "sends endGame once from answering"; "closes the confirmation when the phase changes"; the Cancel row); PlayerList (Remove rows for a host in lobby, answering, revealed; the cross-row Escape test, break = a `document` keydown listener; "drops an open confirmation", break = keying rows by index); RoundView (host-viewer button assertion; player-viewer test); LobbyView (Remove assertions); use-room-state (`player_removed` row of "drops %s without stopping": removing the code from the terminal set does not fail it).

### Required fixes

- [ ] Restore the `container.innerHTML === ""` check for the `ended` and player-viewer-in-`revealed` rows of the label table (for example an extra table column), and restore the `answering` row with the advance-button-is-null check (rework 1)
- [ ] For each test item listed in finding 2, run a concrete break in a scratch checkout and record in the implementer report that it fails that test; where a test does not fail any break, strengthen it; for the `use-room-state` `player_removed` "drops without stopping" row, either record a break that fails it or delete the row
- [ ] Optional, non-blocking: type the refresh-code set at `player-list.tsx:12` as `ReadonlySet<ClientErrorCode>` like its neighbors

## Rework 2 - 2026-11-26 (review)

Review report: reports/SCH-032-review-8.md (tip c5e39991ca9833d945dfe538ac1067fa552df587). Rework 1 landed in full; no production-code defect. Five more test items lack a failing break in the implementer reports.

### Findings

1. `src/components/room/player-list.test.tsx`, refresh-codes table, `stale_state` row: break = drop `stale_state` from `REFRESH_WITHOUT_ERROR` (`player-list.tsx:12`).
2. `player-list.test.tsx`, "settling after unmount" table, failure row: the recorded "no mounted guard" break does not fail it; break = call `refresh()` unconditionally in the unmounted branch (`player-list.tsx:33`).
3. `src/components/room/host-controls.test.tsx`, "a %s on Skip" table, `store_unavailable` row: break = refresh on every failure (`host-controls.tsx:94-95`).
4. `src/components/room/room-screen.test.tsx`, removed-notice test, case "above the join form": break = render the notice below `JoinForm` (`room-screen.tsx:71-76`).
5. Same test, case "clears after joining again": break = keep `removed` in its own state never cleared on join, notice rendered outside the gate switch.

### Required fixes

- [ ] For each of findings 1 to 5, run the named break in the `mutate-SCH-032` scratch and record in the implementer report that it fails that test on its own assertion; where it does not fail, strengthen the test until it does (rework 2)
- [ ] Optional, non-blocking: in the label table of `host-controls.test.tsx` (line ~117), check `innerHTML === ""` only when the expected label is null
