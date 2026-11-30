# SCH-065 ticket report 1: Screen Wake Lock

No ticket file written. The item adds new behavior and has no milestone to carry it, so it is not a standalone Chore.

## Why it is not a standalone Chore

- Launch Type is Chore, Milestone `none`. The Chore rule says a Chore changes no behavior the owner sees.
- A Screen Wake Lock changes what a player sees: the phone screen stays on during a round, where today it dims and locks.
- With Milestone `none`, the rule for new behavior says to report it rather than write it, so the owner can plan it in a milestone. A Feature needs a milestone, and a Bug does not fit because today's behavior is not wrong.
- A grep of `src/`, `docs/` and `README.md` at `origin/main` finds no `wakeLock`.

## What I found at origin/main

- `src/lib/client/use-room-state.ts` has `startPoller`. Its `onVisibilityChange` handler stops the poll interval when the page is hidden and requests state and restarts the interval when it is visible again.
  - A wake lock has to be re-requested after the page returns to visible, because the browser releases it when the page is hidden.
  - `useRoomState` is the only consumer of this file's `document` listener. It is called once, in `src/components/room/room-screen.tsx`.
- The room screens (`src/components/room/*`) are tested with `useRoomState` mocked in `room-screen.test.tsx`. `use-room-state.test.tsx` uses `renderHook`. A new hook would be testable by faking `navigator.wakeLock`.
- No INVARIANTS.md entry is adjacent.
- The only external behavior it relies on is `navigator.wakeLock.request("screen")`, which unit tests can only fake. It returns a sentinel with `release()` and a `release` event. The browser releases it on hide. It rejects when unsupported, when the document is not visible, or on low battery.

## Decisions the owner or designer needs to make

- owner: When should the lock be held? Options are (a) the whole time a room screen is mounted, (b) only while a round is in the `answering` phase, or (c) any phase of a started game. The backlog title says "during a round", but the lobby, reveal and summary screens are also read by phones that stay on the table.
- owner: Is a battery cost on every player's phone acceptable for a couple-of-hours evening? The default would be yes.
- designer: Whether the lock belongs inside `use-room-state.ts` or in a separate hook, such as `use-wake-lock.ts`, called from `room-screen.tsx`.
  - Recommendation is a separate hook. It keeps the poller free of a second concern, and the poller's visibility handler needs no change.
  - The hook would take the lock when the phase qualifies and the page is visible, and re-request on `visibilitychange`.
  - It would release on unmount. It would ignore a rejected request and an unsupported `navigator.wakeLock`.

## If the owner folds it into a milestone

This is a Feature of about 40 to 60 business-logic lines in one component (`web-app`), Risk `low` to `standard`, with no dependencies. Suggested criteria:

- The lock is requested when the qualifying screen is visible.
- A hidden-then-visible cycle re-requests the lock. A test fails if the re-request is dropped.
- Unmount releases the lock.
- A rejected request, or no `navigator.wakeLock`, causes no error and no crash.
- A lock-release event while still visible does not leave the page without a lock.

The README line that describes phone behavior, if any, would need a check.

## Overlap

None with open tickets. I did not read SCH-066 (the sibling); it shares no files.

## Verdict
verdict: NEEDS_DESIGN
