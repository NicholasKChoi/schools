# SCH-014 ticket report (5) - re-spec 2

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-014-round-countdown-reveal-views.md

## Summary

"Add the round, countdown, reveal views and host controls" (web-app, Feature, M1, risk `high`), LOC estimate now 280 (was 250), depends on SCH-012 and SCH-008. Re-spec 2 fixes the blocking gap in spec-gate report 4. A new Scope rule, "Late results", covers `RoundView` and `HostControls`. A request is current while the component is mounted and still renders the round (`round.index`) or state (`phase`, `round?.index ?? null`) it started from. A stale result changes no state and never goes to `applyView`, because SCH-012 numbers an `applyView` view when it is called, so an old view would replace a newer one. It calls `refresh()` only when server state changed or may have: `ok`, `already_answered`, or `round_closed` for a submit, and `ok` or `stale_state` for an advance. Any other stale result is dropped. `HostControls` now ties its in-flight flag and error to the rendered `(phase, round index)` pair. After a success it stays disabled until a view with a different pair arrives, not just any new `view` prop.

Changes from the non-blocking notes:
- Countdown: the value is computed at each tick. The countdown reports 0 at the first tick at or after the deadline: never before it, and less than one tick interval after it. The criterion checks just before the deadline and one interval after it, so implementations with aligned and unaligned ticks both pass.
- `RoundView` name clash: `round-view.tsx` does not import SCH-004's `RoundView` wire type under that name.

New criterion `(respec 2)` "Late result test", in `round-view.test.tsx` and `host-controls.test.tsx`. It covers three cases: a submit or advance that settles after a rerender to round i+1 with a non-refresh failure (no error text, no `applyView`/`refresh`); the same with `ok` (no `applyView`, one `refresh()`); and a submit settling `ok` after unmount (no `applyView`). It fails under the rejected alternative, which handles every settled call against whatever is rendered now. The Countdown and `HostControls` request criteria are retagged `(respec 2)`. A `## Re-spec 2 - 2026-11-22` section was appended.

Cause of the gap: re-spec 1 keyed per-round state on `round.index` but never followed a pending request across that key change. I wrote the ticket without checking SCH-012's call-time numbering of `applyView`.

## Diagrams

None. The ticket still says no diagram is required: these are new components and no existing control loop changes.

## Lint

`ticket-lint.py --graph ... --spec ... origin/main`: exit 0, no errors or warnings. The ticket is risk `high`, so I skipped the spec-gate self-check; spec-gate runs on it.

## Open questions

none

## Overlap

None new. SCH-016 consumes these components. Branch work: none (the task is `draft` with no branch).
