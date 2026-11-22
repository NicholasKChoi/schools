# SCH-016 spec gate (report 4)

**Verdict: READY**

`ticket-lint.py` ran clean: no errors, no warnings.

The gap from report 2 is closed. `RoomScreen` now lowercases the id once and uses only that value for the pattern check, `loadSession`, `clearSession`, `JoinForm` (so `joinRoom` and `saveSession`), `useRoomState`, the phase components and the room link. This agrees with SCH-012's `applyView`, which is a no-op when `v.roomId` differs from the hook's `roomId`. It also agrees with design/M1.md, where `ROOM_ID_PATTERN` is tested against the lowercased id by both the service and `RoomScreen`. The lowercased-id criterion fails if the raw id reaches any of those calls.

## Checks

1. **Grounded scope.** The three Next doc paths exist at the installed location, and the "Await `params` inside `<Suspense>`" section is present. `next.config.ts` at origin/main has `cacheComponents: true`. Every other file is new, and the ticket says so. The existing tests at the base are only the harness fixture test, which matches the ticket.
2. **Testable criteria.**
   - Each criterion has an observable outcome, and the new ones (room change, terminal error) use observables a test can read: the mocked hook's call count and `loadSession` arguments.
   - The Name rule (21 chars gives `null`, `"   "` gives `null`) matches design/M1.md.
   - The error `message` the form shows exists in SCH-008's `ApiResult`.
   - The import-absence criterion is checked by `npm run build` plus review. SCH-005's server-only boundary test (`src/lib/game/server-only-boundary.test.ts`) also scans `src/` for client importers of `normalize.ts` and `match.ts`, so the "unit tests do not check it" wording is slightly conservative.
3. **Open questions.** None.
4. **Invariants.** The three named invariants are the ones whose `Paths:` match or are adjacent. No criterion contradicts them.
5. **Contracts.**
   - `RoomView`, `Session`, `joinRoom`, `loadSession`, `saveSession`, `clearSession`, `useRoomState` and `RoomStateHook` match design/M1.md and the SCH-008 and SCH-012 tickets.
   - `RevealView` renders in `ended` and does not require phase `revealed`, as the ticket says, and it renders neither `HostControls` nor "Waiting for the host" in `ended` (SCH-014).
   - The UI strings come from the design or SCH-014.
6. **Dependencies and size.** SCH-012 and SCH-014 are listed. SCH-004 and SCH-008 arrive through SCH-014 and SCH-012. The estimate is about 250 lines of UI markup, within the limit.
7. **Diagrams.** The state diagram is present and includes the roomId-change transitions.
8. **Decisions.** The body agrees with the design. The two choices the design left to tickets (how the page gets `roomId`, and the copy mechanism) are resolved in Scope.
9. **On merge.** `none`, in the correct form.
10. **Risk.** `standard` is defensible. No `criticalPaths` are defined. The screen is new, not an existing control loop. The business logic is not over 250 lines once UI is excluded. The invariants are adjacent, not changed.
11. **Docs.** `README.md` does not mention rooms, so no doc becomes untrue.
12. **Input validation.** The join form has 2 fields, so it may be hand-checked, and it reuses `normalizeName`.
13. **Correct as written.** The names and behaviors quoted from the dependencies match their tickets. The hook never calls `clearSession`, the screen does, and the stale view is dropped by the screen.
14. **No throwaway work.** No other open ticket edits the room page or `src/components/room/` files this ticket creates.
15. **Unverified assumptions.** The clipboard secure-context behavior, `localStorage` hydration, `cacheComponents` and `params`, and the lack of a browser harness are all listed.
16. **Untested hotspots.** Does not apply to a `standard` ticket.
17. **Rule exceptions.** The ticket adds none.

## Notes (non-blocking)

- Criterion 88 could say that SCH-005's boundary test also covers `normalize.ts` and `match.ts` importers, so review is not the only check.
- Props for the phase components are left to SCH-014's end state ("read its end state when wiring"). The implementer must read that ticket's branch tip, and this is acceptable because SCH-014 is a listed dependency.
