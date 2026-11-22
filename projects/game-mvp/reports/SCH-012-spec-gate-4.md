# SCH-012 spec gate, report 4

**Verdict: NEEDS_SPEC**

ticket-lint printed no errors or warnings. The re-spec closed the gaps from report 2. Two untested ordering hotspots remain (item 16, risk high). Both are tests missing from the criteria; Scope already states the behavior.

## Gaps

1. **Acceptance criteria, Lifecycle test (item 16)** - A reset must not leak the old call's settle into the new call's one-in-flight state. Scope says a `roomId` or credential change cancels the pending follow-up and ignores every in-flight response started before the change. The Lifecycle criterion only checks that the old response does not become `view`. It does not check that:
   - the old call's late settle leaves the in-flight marker of the new call alone;
   - the old settle starts no follow-up;
   - a follow-up marked before the change is cancelled.
   A naive implementation that clears `inFlight` in the old call's `finally` passes every listed test. It then lets the next tick start a second concurrent call and breaks the one-in-flight invariant. An old follow-up flag could also fire a stray call against the new room. A wrong call is cheap to make but breaks the Polling ordering the ticket exists to protect. Proposed fix: add to the Lifecycle criterion:
   - after a `roomId` or credential change with the old call still pending and a `refresh()` follow-up marked, the new call starts at once;
   - the old call's settle starts no call;
   - a tick while the new call is pending starts no concurrent call (call count stays at one new call);
   - the marked follow-up from before the change never runs.

2. **Scope, Failure handling, plus the Failure test (item 16 / ambiguity)** - The terminal case with a pending follow-up is not covered. The design says a marked follow-up starts when the in-flight call settles "success or failure". The ticket says a terminal code (`unauthorized`, `room_not_found`) stops polling, and the deadline call is covered. Neither the Scope nor the Failure test says what happens to a `refresh()` follow-up already marked when the in-flight call settles with a terminal code. An implementer could start the follow-up before checking the stop, which sends a request with a credential known to be rejected. Proposed fix: state in Scope that a pending follow-up is discarded when polling stops. Add to the Failure test: a call in flight with a follow-up marked settles with `unauthorized` (and `room_not_found`), and no further call starts.

## Notes (non-blocking)

- The `refresh()` criterion says the next interval tick "still comes at its original time" while hidden, but there are no ticks while hidden. Make the interval-schedule assertion in the visible case and the "starts a call at once" assertion in the hidden case.
- "Existing tests: the search found none" is correct today (only the harness fixture test exists, confirmed at `origin/main`). `@testing-library/react`, the jsdom environment, and the `@/` alias are present in `vitest.config.mts` and `package.json` at the base.
- `REPO.md` says there are no GitHub Actions workflows, but `origin/main` now carries `.github/workflows/ci.yml` (`babysit: false`, `requireChecks: false`). This is a factory config matter for the owner, not for this ticket.
- Contracts: `useRoomState` and `RoomStateHook` match design/M1.md Client contracts. The Polling rules match the design table. The additions (`(round.index, round.deadline)` key, overdue firing at once, hidden drop, visibility-in-flight follow-up) refine the design and do not contradict it. Consider adding them to the design Polling table when convenient.
- `fetchRoomState` never rejecting (SCH-008) is relied on. If it rejected, the in-flight marker would stick. A `try/finally` is cheap protection but optional.
- Invariants, Risk (high), the `On merge: none` field, the diagrams, the `schemaLibrary` rule (no input validation here), the size estimate (about 180), and the dependency (SCH-008, with SCH-004 reached transitively) are all fine.
