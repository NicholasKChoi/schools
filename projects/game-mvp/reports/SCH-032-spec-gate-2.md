# SCH-032 spec gate (round 2)

Verdict: NEEDS_SPEC (two mechanical gaps, no owner gaps)

Checked at origin/main plus the end state the SCH-026, SCH-029 and SCH-030 tickets describe. None of those has a branch yet, so I read their tickets. `ticket-lint.py` printed no errors or warnings. `code-repo.sh` printed `/home/choin/git/schools`.

## Gaps

1. **Docs / Existing tests (item 2) - mechanical.** The ticket lists `reveal-view.test.tsx` under "Names found unaffected", but the "RevealView role" table depends on the change.
   - Why it fails: the table reads `screen.queryByRole("button")?.textContent`. The revealed-host row uses `round.index` 1 of `promptCount` 5, which is a non-last reveal. After this ticket that row has two buttons (advance and End-early), so `queryByRole("button")` throws on multiple matches.
   - Why an implementer would guess: the ticket says its assertions are kept except that "a non-last reveal now also shows the End-early button". That does not say how the lookup changes.
   - Fix: move `reveal-view.test.tsx` from "found unaffected" to the examples that depend on the change. State that the revealed-host row looks up the advance button by name, so the "Next prompt" expectation stays. The player and ended rows keep their assertions. SCH-028 (draft, not a dependency of SCH-032) also edits that same row (its Scope line 44). Neither ticket orders itself against the other, so SCH-032 must make the edit itself.
   - The same Scope rule needs one more named example. The `player-list.test.tsx` "renders players in the order given" and "renders an empty list" tests read `li.textContent` through `rowNames`. `makeRoomView` defaults to a host viewer, so every row would now also contain the Remove button text. The rule must say these tests pin a player viewer, or read the name element, in setup. "Needs the new props" alone does not cover it.

2. **Request handling in `PlayerList` (items 2 and 13) - mechanical.** The late-result rule for the Remove request is missing.
   - What is missing: for `HostControls` the ticket requires the `useMounted` guard, and an ok that settles after unmount calls `refresh()` instead of `applyView`. The `PlayerList` bullet and its criterion say only "on success `applyView`".
   - Why it is a real case: `PlayerList` is a separate component from `HostControls`. A host can press End, or the phase can change to `ended`, while a Remove is in flight. `PhaseView` then unmounts the list, and the ok or error settles on an unmounted component.
   - Fix: add one sentence to Scope saying `PlayerList` follows the same late-result rule as `HostControls`. After unmount a failure is dropped and an ok calls `refresh()`. Add the matching case to the `PlayerList` criterion, with a test that fails if `applyView` is called after unmount.

## Notes (non-blocking)

- The TASK-GRAPH `component` cell for SCH-032 is empty, but the ticket says `web-app` and `web-app` is the only component in PROJECT.md. The lint did not flag it. The manager should fill the cell so the graph matches the ticket. It matters only if caps or ordering key on component.
- The design's UI table says "a pending request disables both" for the player list placement. The ticket gives `HostControls` and `PlayerList` independent pending state, so a Remove and an End can be in flight together. The server's `stale_state` and `refresh()` handling covers the race. Say so in the ticket if that is the intent, so review does not reopen it.
- The `@/lib/client/api` mock factories in the existing tests list only `advanceRoom` (`host-controls`, `reveal-view`, `lobby-view`) or `joinRoom`, `advanceRoom`, `submitAnswer` (`room-screen`). New tests that reach Skip, End or Remove must add `skipPrompt`, `endGame` and `removePlayer` there. The Scope rule "pins the old setting in its setup" is enough, but the implementer should know.
- The ticket does not say where the Escape handler attaches (the confirm container's `onKeyDown`, or a document listener). The criterion is testable by firing Escape on the focused Confirm button. A document listener would leak across rows, so the per-row container is safer.
- Check results:
  - Names quoted from current code exist at the base: `useMounted`, `SERVER_CHANGED`, `TERMINAL_CODES`, `AdvanceButton`, `RoomGate`, `ActiveRoom`.
  - `ClientErrorCode` does derive from `ERROR_STATUS`.
  - The End-early rule, the labels "Skip prompt", "End game" and "Remove", and the notice wording left to the implementer all match design/M2.md (Defaults, Left to tickets).
  - Risk `standard` is right. This is UI only, with no new contract and under 250 lines of business logic.
  - `On merge: none` is right. No new command, harness or CONTEXT name is added.
  - No doc becomes untrue (README, AGENTS, docs and CONTEXT.md searched).
  - Items 12, 14, 15, 16 and 17 are not triggered. SCH-028 and SCH-031 do not touch the files SCH-032 rewrites, apart from the shared `reveal-view.test.tsx` row in gap 1.
