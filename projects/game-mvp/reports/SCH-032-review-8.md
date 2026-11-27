# SCH-032 review 8

Verdict: **REQUEST CHANGES**

Branch `sch-032-host-controls-ui`, tip `c5e39991ca9833d945dfe538ac1067fa552df587`, base `origin/main`. This was a full review, not delta mode, because this gate bounced the previous tip (`2fce78b`).
Scratch: `worktrees/review-sch-032-host-controls-ui`. I ran `npm ci`, then `npm run lint` and `npm run typecheck`: both clean. I ran vitest on `src/components/room` and `src/lib/client`: 14 files, 320 tests passed.

Rework 1 landed:
- The label table again checks `container.innerHTML === ""` for `ended` and for the player viewer in `revealed`.
- The `answering` row is back, with no advance button and a non-empty render.
- `REFRESH_WITHOUT_ERROR` is typed `ReadonlySet<ClientErrorCode>`.
- The `player_removed` row is removed from the "drops %s without stopping" table. Its rows now match the base exactly.
- `SCH-032-implementer-7.md` records a failing break for every item that review 6 listed.

Re-reading the whole branch, I found more test items with no failing break in either implementer report. Review 6 missed them. They are blocking under the same record rule. The list below covers every gap I found across all tests the branch adds or changes, so after this round nothing else is outstanding. The production code is unchanged since review 6, and I still find no defect in it.

## Blocking findings

1. Several test files - test - These test items have no failing break in the Mutation checks of `SCH-032-implementer-5.md` or `-7.md`. Each break below is a working wrong implementation that fails the named item on its own assertion. Run each one in the `mutate-SCH-032` scratch, confirm it fails that item, and record it. If an item does not fail, strengthen it.
   - `src/components/room/player-list.test.tsx` "%s: refreshes without an error unless it is store_unavailable", `stale_state` row. Implementer 5 records the narrowed-set break only for the `game_ended` and `player_not_found` rows. Break: drop `"stale_state"` from `REFRESH_WITHOUT_ERROR` (`player-list.tsx:12`). The row should then fail on `refresh` called 0 times instead of 1.
   - `src/components/room/player-list.test.tsx` "%s settling after unmount", `a failure` row. The recorded "no mounted guard" break does not fail this row. Without the guard, `setError` on an unmounted list shows nothing and `refresh` is not called, so the row still passes. Break: in the unmounted branch of `remove` (`player-list.tsx:33-35`), call `refresh()` unconditionally instead of only for an ok or a refresh code. The row should then fail on `refresh` called 1 time instead of 0.
   - `src/components/room/host-controls.test.tsx` "a %s on Skip refreshes only for stale_state and shows an error only otherwise", `store_unavailable` row. None of the recorded HostControls breaks ("late ok no refresh", "stale shows error", "stays disabled after failure", "ok refreshes instead of applies") targets the non-stale path. Break: at `host-controls.tsx:94-95`, replace the if/else with `refresh(); setError(result.error.message);`, so every failure refreshes. The row should then fail on `refresh` called 1 time instead of 0.
   - `src/components/room/room-screen.test.tsx` "shows above the join form on player_removed only, and clears after joining again", claimed case "above the join form". Break: in `room-screen.tsx` (join case, lines 71-75), move the `{gate.removed && <p …>}` block below `<JoinForm …/>`. The test should then fail on the `DOCUMENT_POSITION_FOLLOWING` assertion.
   - The same test, claimed case "clears after joining again". The recorded "notice shown on any terminal / always" break fails earlier assertions, not this one. A join moves the gate to `active`, so a flag inside the `join` gate can never leak. The realistic wrong implementation keeps the flag outside the gate. Break: in `RoomGate`, keep `removed` in its own `useState`, set it in `onTerminal`, and never clear it on join. Render the notice above the `switch` output for every gate kind. The test should then fail on the final `expect(notice()).toBeNull()` after the join.

## Spec gaps

None.

## Acceptance criteria

1. In `answering` the host sees Skip and End. Skip sends once with `round.index`, asks for no confirmation, and applies the returned view. A player sees neither button. **pass** ("buttons in %s" rows; "skips once with the round index and no confirmation").
2. End in `answering` asks for confirmation first. Confirm has focus. Escape and Cancel send nothing and bring End back. Confirm sends `{ phase: "answering", roundIndex }`. The confirmation closes when the round changes. **pass** (record complete in implementer 7).
3. On a non-last reveal the host sees advance plus "End game early", and End-early sends `from` revealed. The last reveal shows only advance. Players see neither, and nobody sees Skip or End-early in lobby or ended. **pass** (`endFrom` uses `round.index < promptCount - 1`; rows with index 3 and 4 at `promptCount` 5).
4. While a request is pending, every control is disabled and a second click sends nothing. The controls re-enable after a failure. `stale_state` refreshes silently, and another failure shows an alert without a refresh. Code and tests: **pass**. The record has a gap for the Skip `store_unavailable` row (finding 1).
5. Late results are handled like the advance button's. **pass**.
6. PlayerList shows Remove per row for the host and none in ended or for a player. Covered: the confirm flow, the right id, buttons disabled while pending, the refresh codes, an alert otherwise, and the unmount rule. Code and tests: **pass**. The record has gaps for the `stale_state` row and the unmount-failure row (finding 1).
7. An open confirmation for a player who leaves the list is dropped, not inherited by the next row. **pass** (rows keyed by `playerId`; the `key={i}` break is recorded).
8. `player_removed` leads to the join state with the notice and `clearSession`. The test first asserts the opposite state. The notice is absent on `unauthorized` and on a first load, and gone after a rejoin. Code and tests: **pass**. The record has gaps for "above the join form" and "clears after joining again" (finding 1).
9. `use-room-state` treats `player_removed` as terminal. **pass** ("stops every source of calls" and "discards a follow-up" rows fail when the code is removed from `TERMINAL_CODES`).
10. A submit that fails with `player_removed` calls `refresh()`, and the other submit cases are unchanged. **pass**.
11. No id, token or password is rendered, nothing compares answers, and the requests carry only view-derived fields. **pass**.
12. Pre-existing tests keep their assertions apart from the Scope rule's edits. **pass**. The `ended` and player-viewer label rows check the empty render again. The `answering` row has a new expected value, which the rule allows for changed behavior. `player-list`, `room-screen` phases and `round-view` pin a player viewer in setup, or add assertions only. The `use-room-state` "drops" rows equal the base set.
13. No INVARIANTS.md regressions. **pass** (below).

## Invariants touched

- No answer shown before the reveal (`src/components/**`): holds. The new controls render names, drinks and buttons only, and `ProgressList` is unchanged.
- One server-side matching function: holds. No client comparison was added.
- Room password gates the room: no `route.ts`, `actions.ts` or `src/lib/**` server change. Requests go through the existing `api.ts` with the session.
- Prompts stay hidden until played: holds. The payload is unchanged.

spec-checklist:
- Names match design/M2.md and the ticket's Scope (`skipPrompt`, `endGame`, `removePlayer`, `player_removed`, `player_not_found`, `EndRequest["from"]`).
- There are no dead enum values or invented constants.
- Nothing out of scope is present: no Skip confirmation, no End-early on the last reveal, and no server or `api.ts` edits.

## Bot reconciliation

`REPO.md` has no `reviewBot` block. Skipped.

## Non-blocking notes

- `host-controls.test.tsx:117`: `expect(container.innerHTML === "").toBe(rendersNothing)` runs on every row. On the `lobby` and both `revealed` rows, the label check one line above already proves a button exists, so this check cannot fail on its own there. Checking it only when `label === null` would say the same with no dead rows.
- These are carried from review 6 and are still open, none required:
  - `PhaseView` reuses one `PlayerList` instance from answering into revealed, so an open confirmation or alert carries across.
  - Focus drops to `body` after Confirm, Cancel or Escape.
  - The `!tooFewPlayers &&` in the advance `onClick` duplicates its `disabled` check.

## UI inspection

Did not run, because Playwright is not installed in the task checkout's or the scratch's `node_modules`. The production UI is unchanged since review 6. Judging from the code: the controls row is `flex flex-wrap gap-2`, and player rows are `flex items-center gap-2` with Remove pushed right. I can confirm no visible defect from the code. Phone layout fit is out of scope (M2.6).

## Coverage

- Reviewed in full against `origin/main`:
  - production files: `confirm-action.tsx`, `host-controls.tsx`, `player-list.tsx`, `round-view.tsx`, `room-screen.tsx`, `lobby-view.tsx`, `use-room-state.ts`;
  - test files: `host-controls.test.tsx`, `player-list.test.tsx`, `round-view.test.tsx`, `lobby-view.test.tsx`, `reveal-view.test.tsx`, `room-screen.test.tsx`, `use-room-state.test.tsx`.
- Rework delta `2fce78b..c5e3999`: three files, all checked against the Required fixes.
- Lint and typecheck are clean. No LSP tool was available.
- Review checklist:
  - Every diff: no Next.js API use changed. The changed `"use client"` files import only React, the client api, client hooks and types. No new request-data reads.
  - App UI: `src/app/**` is not touched.
  - Shared code: `src/components/**` is touched; `next.config.ts` is unchanged.
- LESSONS.md has no entries, and `exemplars` is empty. Style sources (AGENTS.md, the eslint config, tsconfig) were applied; the `@/*` alias is used throughout.
