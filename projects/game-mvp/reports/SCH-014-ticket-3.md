# SCH-014 ticket report (3) - re-spec 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-014-round-countdown-reveal-views.md

## Summary

SCH-014 "Add the round, countdown, reveal views and host controls" (web-app, M1, risk `high`, ~250 LOC, depends on SCH-012 and SCH-008) re-specced to fold in both blocking gaps of `reports/SCH-014-spec-gate-2.md`, plus the notes that change what the implementer does.

- Gap 1 (time-up lifecycle): Scope now says `Countdown` shows 0 and tells its parent once per deadline, also when it mounts already at or past the deadline, and re-arms when its `deadline` prop changes. Scope also says `RoundView` keys its per-round state on `round.index`, so a new index clears the time-up lock, typed text, in-flight flag and inline error. This covers a client whose poll skipped `revealed`. The "rerender with a view in another phase" clause is gone. The Time's up test now covers a mount past the deadline and a same-instance rerender with index+1 and a later deadline, where the input must be enabled and empty and "Time's up" gone. The Countdown test adds two cases: a past deadline on mount, and re-arming on a later deadline.
- Gap 2 (Enter path): the answer input sits in a native `<form>` whose submit handler shares the button's disabled condition (empty after trim, in flight, time up). Tests send Enter as `fireEvent.submit` on the form, because jsdom's keyDown does not submit. A new "(respec 1) Enter guard test" criterion checks that submitting while pending, with whitespace only, or after time is up sends no `submitAnswer` call.
- Notes folded in:
  - The import-ban criterion no longer says "checked by review against the diff". It now relies on the typecheck and tests, and on the `RevealView` comparison test.
  - The `not_enough_players` no-refresh and `round_closed` refresh choices now state their reasons.
  - `HostControls` stays disabled after a successful advance until a new `view` prop arrives, and the request test asserts this.
  - Scope tells tests to call `cleanup` in `afterEach` and use plain DOM assertions. I checked at origin/main: there is no vitest `globals` setting and jest-dom is not installed.

Criteria changed are tagged `(respec 1)`, and a `## Re-spec 1 - 2026-11-22` section is appended. No branch work exists (`draft`/`needs_spec`, no branch).

## Diagrams

None (single component, outside the core control loop; template sentence kept).

## Lint

`ticket-lint.py --graph --spec origin/main` printed no errors or warnings (exit 0). The ticket is `high` risk, so I did not run the spec-gate self-check; spec-gate runs on it.

## Open questions

none

## Overlap

None new. SCH-016 consumes these components and is unaffected: it still mounts `RoundView` for `answering` only.
