# SCH-056 ticket report 2

No ticket written. The item cannot be a standalone Chore.

## Why

- Launch Type was Chore, Milestone none. Keeping the phone screen awake during a round is new behavior the
  user sees: the screen stops auto-locking while a room is open. A Chore changes no behavior the owner or
  users see. The base has no wake-lock code. A search of `origin/main` for `wakeLock` finds nothing. So
  this is not a Bug (nothing wrong is being corrected) and not a Chore.
- A standalone ticket (Milestone `none`) that adds new behavior has no Type that fits: a Feature needs a
  milestone. The author rules say to report it instead of writing it, so the owner can plan it.
- The discovery report (`discovery/milestone-2026-11-28-1.md`, item 3) itself says "standalone chore
  (feature-sized but a few lines; milestone only if the owner wants it as a named outcome)". That hedge is
  the owner's call, and the author rules do not let a ticket author make it.

## Suggested way forward

Either of these would let the work be written:

- Add it to an existing or new milestone as one small Feature ticket. Component: web-app.
  - A client hook, for example under `src/lib/client/`, requests `navigator.wakeLock.request("screen")`
    while the room page is mounted. It feature-detects first and ignores a rejected request, so unsupported
    browsers degrade silently.
  - It re-requests when `document` becomes visible again, because the browser releases the lock when the
    tab is hidden. `use-room-state.ts` `onVisibilityChange` already handles `visibilitychange` for polling.
    The new hook can use its own listener, or the poll hook can share one.
  - It releases the lock on unmount.
  - Business logic is about 40 to 60 lines, risk low to standard. No `INVARIANTS.md` entry is adjacent
    (`Paths:` cover `src/app/**`, `src/components/**`, `src/**`, and the change adds no answer, prompt, or
    room-state read).
  - Tests: a unit test with a fake `navigator.wakeLock` for the request on mount, the re-request after a
    hidden-to-visible change, the release on unmount, an absent API, and a rejected request.
  - Unverified assumption: real browsers release the sentinel on hide and honor a new request on
    visible. The fake cannot show that.
  - Docs: a README line that phones stay awake, if the README lists features.
- Or the owner states that a user-visible standalone addition is acceptable, and the manager launches it as
  a Feature with Milestone `none`. That departs from the standalone pipeline's rule.

Discovery notes support: the Screen Wake Lock API is Baseline since March 2025. Safari iOS has full
support from 18.4. Home-screen web app support is unconfirmed.

## Verdict
verdict: NEEDS_DESIGN
