# SCH-012 spec gate, report 8

**Verdict: READY**

ticket-lint printed no errors or warnings. The gap from report 6 is closed. The Ordering criterion now builds every case as poll pending, then `applyView`, then the poll settling. That case can be constructed under the one-in-flight rule. It covers a success, a transient failure, and a dropped `unauthorized` and `room_not_found`, which a stop-before-compare implementation would get wrong. Scope states that `applyView` is the only overtaking path, and that the sequence comparison comes before the stop rule.

## Checks

- Grounded scope: `use-room-state.ts` is new. At origin/main there is no `src/lib`; SCH-004 and SCH-008 supply `api.ts`, `session.ts`, and the game modules, and Depends-on names SCH-008. `vitest.config.mts` uses jsdom. `@testing-library/react` is in package.json.
- Contracts: `useRoomState` and `RoomStateHook` match design/M1.md line 404. The Polling table (lines 557-572) agrees with Scope: cadence, overlap, `refresh()`, ordering, `applyView`, deadline, and failure rows. Re-spec 3 matches the design's ordering row ("GET 1 is dropped when it settles").
- Existing tests: the only existing tests at the base are `src/components/harness-fixture.test.tsx` (Vitest smoke) and nothing under `src/lib`. None depends on this change.
- Hotspots (high risk): the ordering/overtaking rule, the terminal-stop-after-compare order, the reset ignoring old settles (in-flight marker, follow-up), the discarded follow-up on a terminal settle, the deadline once-per-pair rule, and the import rule each have a named criterion with a fail condition. None rests on reading alone.
- Invariants, Risk (high), `On merge: none`, diagrams, no trust-boundary input, size (about 180 lines), Unverified assumptions, and docs: fine.
- Exception clause (item 17): the hook does not call `clearSession`. The ticket names the design's caller table (room screen, SCH-016) as the owner of it.

## Notes (non-blocking)

- Design Polling row 571 still reads "stop polling; `clearSession`; show join form". Consider rewording it to say the room screen clears the session.
- The ticket's additions beyond the design table are consistent with it: the `(round.index, round.deadline)` key, the overdue call firing at once, the hidden-drop counting as spent, the visibility-in-flight follow-up, and the credential-change reset. Consider adding them to the design table.
- A dropped (lower-numbered) settle still starts a marked follow-up. This is stated only through the `applyView` side-effect criterion and Scope's `applyView` sentence, and the per-call paragraph reads slightly ambiguously. The criterion is testable as written.
