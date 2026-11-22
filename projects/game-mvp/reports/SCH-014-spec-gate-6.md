# SCH-014 spec-gate report (6)

Ticket: tickets/SCH-014-round-countdown-reveal-views.md (re-spec 2 applied). Base origin/main (fetched). SCH-012 and SCH-008 have no branch, so their contracts were read from their ticket files. ticket-lint: exit 0, no errors or warnings. No scratch checkout created.

## Verdict: READY

## Gaps

None.

## Checks

- Late results rule closes report 4's gap. SCH-012 says `applyView` is numbered at call time (SCH-012 Scope "Ordering", design Polling table), so the rule's "never `applyView` a stale result" is correct. It also says `refresh()` after unmount is a no-op, which matches the ticket's parenthetical. The Late result criterion fails the rejected alternative (handling every settled call against whatever is rendered now) for both `RoundView` and `HostControls`, which covers the order-of-operations hotspot.
- Countdown tick alignment is now stated (value computed per tick; 0 reported at the first tick at or after the deadline, within one interval). The criterion checks just before the deadline and one interval after it, so it holds for both aligned and unaligned implementations.
- The `RoundView` component and wire-type name clash is addressed in Scope.
- Contracts match design/M1.md and the dependency tickets:
  - `RoomStateHook` has five members, including `clockOffsetMs`.
  - `ApiResult` and the `submitAnswer` / `advanceRoom` signatures match SCH-008.
  - The error codes and their meanings match the design Errors table.
  - The quoted labels match design Layouts ("Prompt i+1 of N", "Time's up", "Your answer: <text>", "Waiting for the host", "Next prompt", "End game", "Start game").
- SCH-016 consumes these components and its description agrees (the `RevealView` ended-phase reuse, `HostControls` in lobby, props passed through). There is no overlap and no throwaway work.
- Origin/main has only `src/components/harness-fixture.test.tsx`, which does not depend on this change. `src/components/room/` does not exist, so all files are new.
- Risk `high` is correct. `On merge: none` is correct. There is no trust-boundary input. No new rule-exception clauses against rules stated elsewhere (the Late results "any other stale result is dropped" is a self-contained rule). No doc becomes untrue. A diagram is not triggered. No open questions.

## Notes (non-blocking)

- Stale-result rows are not individually tested. The Late result criterion exercises a stale `ok` (refresh, no `applyView`) and a stale non-refresh failure (nothing), for both components. It does not exercise stale `already_answered` or `round_closed` (submit, should call `refresh()`), or stale `stale_state` (advance, should call `refresh()`). Consider adding them as rows. An implementer following the Scope text would still get them right.
- Late result test for a stale `ok`: the same-instance rerender sets up a current-vs-stale check. A table over the result code (`ok`, `already_answered`, `round_closed`, `stale_state`, `store_unavailable`) in each file would cover all rows cheaply.
- `round_closed` (refresh plus message) and `not_enough_players` (no refresh) remain ticket-author choices; both are justified in the text.
