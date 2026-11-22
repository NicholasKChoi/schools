# SCH-012 spec gate (report 2)

**Verdict: NEEDS_SPEC**

ticket-lint printed no errors or warnings. I checked the design Polling table, Contracts, and Caller tables, the SCH-004/008/014/016 tickets, and `origin/main` (`vitest.config.mts`, `package.json`). `use-room-state.ts` is new and the dependency modules are not yet integrated, so the scope names are grounded in the dependency tickets. Items 1, 3-9, 12, 14, 15 and 17 pass. Risk `high` is right: it is concurrency and order-of-operations logic, and its invariants entry is sound.

## Gaps

1. **Acceptance criteria (module-imports bullet, item 2 / 16)** - The criterion "imports no `server-only`, no `node:`, nothing under `src/lib/store/`" is "checked by review against the diff". That is a read-the-code or search criterion over code. It also claims "the typecheck and tests pass without the `server-only` alias". SCH-004 adds that alias to `vitest.config.mts` (`server-only` mapped to an empty stub), so tests pass either way and the claim cannot fail. An implementer would guess what proves it. Proposed fix: drop the "without the alias" clause and the review-by-reading wording. Either rely on the typecheck plus the Scope sentence, or add a test over observable behavior. Because the shared-code and client rule in REPO.md needs a real check, one option is a test that `vi.doMock`s the `server-only` module to throw and imports the hook.

2. **Untested hotspots (item 16, high risk)** - Several ordering behaviors are required by Scope and the design but no criterion has a test that fails when they break:
   - `applyView` "does not touch the interval, the in-flight call, or a pending `refresh()` follow-up". The design says the follow-up still runs and, numbered later, applies. A test must show: with a call in flight and a follow-up marked, `applyView` neither cancels nor duplicates the call or the follow-up, and the interval tick time is unchanged.
   - A dropped (lower-numbered) response must not touch `clockOffsetMs` or the deadline schedule. The design says so explicitly. Scope says only "`view`, `error`, or the polling state". Criterion 66 checks `view` and `error` only. Add that wording to Scope, and a test that a late older success leaves `clockOffsetMs` and the pending deadline call unchanged.
   - A response from the old credential (a token or role change, not only a `roomId` change) is ignored. The Lifecycle criterion tests only that a different token restarts polling. A late old-credential view could show the wrong `viewer`. Add that case.
   - `applyView` sets `error` to `null`. Add this to the ordering test.

3. **Scope - credential change (item 1 / ambiguity)** - "A changed credential ... restarts polling the same way" does not say what resets. It is unclear whether `view`, `error`, and `clockOffsetMs` reset to `null`, `null` and `0` as on a `roomId` change, or are kept. It is also unclear whether a hook in the Stopped state (after `unauthorized`) resumes on a new credential. The diagram's Stopped state has only an unmount exit. The implementer must guess; the old viewer's view could stay on screen. Proposed fix: state that a credential change resets everything exactly as a `roomId` change does, including clearing the stopped state, and add it to the Lifecycle criterion. Alternatively state that the stopped state persists and that the caller remounts. SCH-016 does remount, since it mounts the hook only while a session exists.

4. **Scope - round deadline edges (item 2 / ambiguity)** - "A given round's deadline triggers at most one extra call" does not define the key. Possible keys are `round.index`, or `round.index` plus `round.deadline`. Criterion 67 requires that a later deadline reschedules. Two things are also unspecified:
   - The delay when the converted time is already past on application. Presumably it is one immediate call, subject to the one-in-flight rule.
   - Whether a deadline call suppressed while hidden counts as spent.
   Proposed fix: key the "at most once" rule on `(round.index, round.deadline)`, fire an overdue schedule at once, and say a hidden-suppressed call is dropped, as the visibility call covers it. Add a test row for the overdue case.

## Notes (non-blocking)

- Mount while `document.visibilityState` is `"hidden"`: the cadence rule says "one call right away on mount" but does not say whether that holds while hidden. Say so explicitly.
- The visibility-return call while a call is already in flight is not covered by "a tick is skipped". State whether it is skipped or marks a follow-up. Also state whether the interval re-anchors at the visibility-return call.
- The design Polling row for `unauthorized` or `room_not_found` says "stop polling; `clearSession`; show join form". The ticket correctly assigns `clearSession` to `RoomScreen`, per the design's caller table. A one-line pointer in the ticket would help, since the design row reads as if the hook calls it. The "never call `clearSession`" test needs the test to mock `@/lib/client/session` to be observable.
- `fetchRoomState` is documented as never rejecting. If it rejected, the in-flight flag would stick. This is acceptable given the SCH-008 contract. Optionally add a `try/finally` so the flag clears.
