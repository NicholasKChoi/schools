# SCH-032 review 6

Verdict: **REQUEST CHANGES**

Branch `sch-032-host-controls-ui`, tip `2fce78b5a374bf9611411f64272c1a08bd4932b1`, base `origin/main`. Full review, not delta mode.
Scratch: `worktrees/review-sch-032-host-controls-ui` (`npm ci`, then lint, typecheck and vitest on `src/components/room` and `src/lib/client`: 14 files, 320 tests passed).

The production code matches the ticket and I found no correctness defect in it. Both blocking findings are in the tests: one pre-existing assertion was weakened without a rule allowing it, and several new test items have no failing break in the implementer's mutation record.

## Blocking findings

1. `src/components/room/host-controls.test.tsx:110-113` - contract - The "HostControls label" table's null rows used to assert `expect(container.innerHTML).toBe("")`. They now assert only `expect(button()).toBeNull()`, where `button()` matches just the three advance labels. The `ended` row and the `player viewer in revealed` row are not changed behavior: both still render nothing at the tip, so the old assertion still passes for them. The Scope rule says "any other test keeps its assertions". The weaker check passes even if those cases start rendering anything other than an advance button, such as an alert, the "Waiting for at least" text, or an empty wrapper. The `answering` row was deleted, not given a new expected value. Its advance button is still absent, so `button()` null still holds there. - Direction: keep `container.innerHTML === ""` for the `ended` and `player viewer in revealed` rows, for example with a fourth column `emptyHtml: boolean` checked when the label is null. Restore the `answering` row, asserting only `button()` null (`emptyHtml` false), so that row still says answering has no advance button.

2. Several test files - test - These items of the checked unit have no failing break in the Mutation checks of `SCH-032-implementer-5.md`, the only implementer report. Each is a blocking gap under the record rule. Run each break in the `mutate-SCH-032` scratch, confirm it fails on the named item's own assertion (not a TypeError from a missing button or another row), and record it:
   - `host-controls.test.tsx` "HostControls label" `ended` row (changed assertion). Break: `advanceFrom` returns `{ phase: "revealed", roundIndex }` for `ended` as well.
   - `host-controls.test.tsx` "buttons in %s" rows `lobby`, `answering`, `answering, the last prompt` and `ended`. The record names only the revealed rows and "player rows". Breaks: for `answering, the last prompt`, make `endFrom` / `skipIndex` return null when `round.index === promptCount - 1`. For `answering`, drop Skip (`skipIndex` always null). For `ended`, have `endFrom` accept `ended`. For `lobby`, have `endFrom` return a value in the lobby, or drop the advance button.
   - `host-controls.test.tsx` "sends endGame once from answering on Confirm". The recorded "End `from` fixed to answering" break passes this test. Break: send `roundIndex: view.round.index + 1`, or `phase: "revealed"`, for answering.
   - `host-controls.test.tsx` "closes the confirmation when the phase changes". Break: key `ControlPanel` on `view.round?.index` only. `ConfirmAction` keeps its position in the children array, so the confirmation stays open from answering 2 to revealed 2.
   - `host-controls.test.tsx` "Cancel closes the confirmation and sends nothing". The "Cancel confirming" break is recorded only against PlayerList's named test. Record that it fails this row too.
   - `player-list.test.tsx` "%s: Remove buttons per row" rows `host in the lobby`, `host answering` and `host revealed`. Break: `canRemove` limited to one phase, for example `view.phase === "revealed"`, for the other two. For revealed, drop Remove entirely.
   - `player-list.test.tsx` "Escape in one row's confirmation leaves another row's confirmation open". The report says this was not mutated. A working alternative exists: replace the span's `onKeyDown` in `confirm-action.tsx:34-37` with a `useEffect` that adds a `document` `keydown` listener while open and closes on Escape. Both open rows then close.
   - `player-list.test.tsx` "drops an open confirmation when the player leaves the list, and the next row does not inherit it". Break: `key={i}` (the map index) instead of `key={p.playerId}` at `player-list.tsx:48`. Bob's row then inherits Ann's open state.
   - `round-view.test.tsx` "RoundView host viewer" added `["Skip prompt", "End game"]` assertion. Break: delete the `<HostControls …/>` mount at `round-view.tsx:75`.
   - `round-view.test.tsx` "RoundView player viewer has no host controls". "drop host check -> player rows" does not say this test failed. Record it explicitly.
   - `lobby-view.test.tsx` "LobbyView roles" host test, added `Remove Ann` / `Remove Bob` assertions. Break: `canRemove` excludes `lobby`.
   - `use-room-state.test.tsx` "drops %s without stopping" `player_removed` row. The record says "two use-room-state tests", but three tests use `TERMINAL_FAILURES`. Removing `player_removed` from `TERMINAL_CODES` does not fail this row, because a non-terminal code is dropped the same way after `applyView`. Break: at `use-room-state.ts:78`, let a terminal failure bypass the sequence drop: `if (seq > appliedSeq || (!result.ok && TERMINAL_CODES.has(result.error.code)))`. If no break fails this row, delete the row.

## Spec gaps

None.

## Acceptance criteria

1. Skip / End visible to the host in answering; Skip sends once with `round.index`, no confirmation, applies the view; no buttons for a player: **pass** ("buttons in %s" answering and player rows; "skips once with the round index and no confirmation"). The mutation record is incomplete for some rows (finding 2).
2. End in answering confirms first; focus on Confirm; Escape and Cancel send nothing; Confirm sends `{ phase: "answering", roundIndex }`; closes on round change: **pass** on code and tests. The "sends endGame once from answering" break is missing (finding 2).
3. Revealed non-last shows advance plus "End game early" with `from` revealed; the last prompt shows only advance; none for players, lobby or ended: **pass** (`endFrom` uses `round.index < promptCount - 1`; table rows for indexes 3 and 4 with `promptCount` 5).
4. Pending disables all controls; a second click sends nothing; re-enabled after a non-stale failure; `stale_state` refreshes silently; another failure alerts without refresh: **pass** ("%s pending disables every control" over Skip, End and advance; the Skip stale/store table; the End stale test).
5. Late results: **pass** (`send` keeps the `mounted` guard; key on phase and round index; "drops a failure and refreshes an ok that settle after the round changed").
6. PlayerList Remove per row for the host in lobby, answering and revealed; none in ended or for a player; confirm flow; right id; disabled while pending; refresh set; alert otherwise; unmount rule (respec 1): **pass** on code and tests. Some row breaks are missing (finding 2).
7. An open confirmation for a vanished player closes and is not inherited: **pass** on code (rows keyed by `playerId`). The break is missing (finding 2).
8. `player_removed` goes to the join state with the notice above the form and `clearSession`; first asserts the opposite; absent on `unauthorized` and on first load; gone after rejoining: **pass** ("RoomScreen removed notice").
9. `use-room-state` treats `player_removed` as terminal: **pass** (`TERMINAL_CODES`; the "%s stops every source of calls" row).
10. A submit `player_removed` calls `refresh()`; other submit cases unchanged: **pass** (`SERVER_CHANGED` gains it; `round-view.tsx:114` now uses the set, which matches the old `round_closed` check because `already_answered` returns earlier; table row added).
11. New controls render no id, token or password; no answer comparison; requests carry only `roundIndex`, `from` and a view `playerId`: **pass** (read: `aria-label` uses the name only).
12. Pre-existing tests keep their assertions apart from the Scope rule's edits: **fail** (finding 1).
13. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- No answer shown before the reveal: holds. HostControls and PlayerList render names, drinks and buttons only; `ProgressList` is unchanged.
- One server-side matching function: holds. No client comparison was added.
- Room password gates the room: holds. No server or route change; client calls go through the existing `api.ts` with the session.
- Prompts stay hidden until played: holds. The payload is unchanged.

spec-checklist: names match design/M2.md (`skipPrompt`, `endGame`, `removePlayer`, `player_removed`, `player_not_found`). Nothing out of scope is implemented: no Skip confirmation, no End-early on the last reveal, no server or `api.ts` edits. No invented constants. Game-rules items hold as above.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

- `player-list.tsx:12`: `REFRESH_WITHOUT_ERROR = new Set([...])` infers `Set<string>`. The sibling sets, `round-view.tsx:21` (`SERVER_CHANGED`) and `use-room-state.ts:31` (`TERMINAL_CODES`), are typed `ReadonlySet<ClientErrorCode>`, so a misspelled code there fails typecheck. Suggest the same annotation.
- `room-screen.tsx:146-157`: `PhaseView` renders `div > [RoundView|RevealView, PlayerList]` in both answering and revealed, so React keeps the same `PlayerList` instance across that phase change. An open Remove confirmation, a pending state or an error alert carries from answering into the reveal. The ticket does not require resetting it. A `key={props.view.phase}` on the list would reset it if that is wanted.
- `confirm-action.tsx`: after Confirm, Cancel or Escape the focused button unmounts, so focus drops to `body`. The implementer report says the same. Returning focus to the trigger would help keyboard users.
- `host-controls.tsx:104`: `!tooFewPlayers &&` in `onClick` duplicates `disabled={busy || tooFewPlayers}`. This is harmless; the guard was carried from the old `advance()`.
- On a successful send, `ControlPanel` leaves `busy` true and relies on the applied view changing the phase or index, which remounts the panel. This is the same as the pre-existing advance path.

## UI inspection

Did not run: Playwright is not installed in the task checkout's `node_modules`, and the repo has no acceptance harness. Judged from the code instead:
- The host controls row is `flex flex-wrap gap-2`, and the inline Confirm/Cancel pair is one flex item.
- PlayerList rows are `flex items-center gap-2`. Remove sits right (`ml-auto` when no drinks column), and the confirm pair is small `text-sm` buttons.
- With long names the row could get crowded at 375 px. Phone layout fit is out of scope here (M2.6).

I cannot confirm any visible defect from the code.

## Coverage

- Reviewed in full: `confirm-action.tsx` (new), `host-controls.tsx`, `player-list.tsx`, `round-view.tsx`, `room-screen.tsx`, `lobby-view.tsx` and `use-room-state.ts`, plus all seven changed test files. I also checked the `reveal-view.test.tsx` "RevealView role" table: it already looks up "Next prompt" by name, so a mock-only edit is correct there.
- Lint (`npm run lint && npm run typecheck`): clean.
- No LSP tool was available.
- Review checklist:
  - Every diff: no Next.js API changes in the diff. All changed client files import only React, client api modules, hooks and types (no server-only code). No new request-data reads.
  - App UI (`src/app/**`): not touched.
  - Shared code: `src/components/**` touched; `next.config.ts` not changed.
- LESSONS.md has no entries. `exemplars` is empty. AGENTS.md was read; the `@/*` alias is used throughout.
