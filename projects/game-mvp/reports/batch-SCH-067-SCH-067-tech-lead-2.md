# Tech-lead gate: SCH-067

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR
- https://github.com/NicholasKChoi/schools/pull/55 base `main`, new, head 3ca1f91e544ce785d11e68f47ea9707c692c7f19

## Merge risk
**low** - client-only hook, no public surface, no `criticalPaths` symbol, a revert undoes it, and unit plus browser tests pin the request, re-request, and release behavior.

## Review focus
No hotspots: the async request/release ordering in `use-wake-lock.ts` is the only subtle part, and unit tests pin each path (late-resolving sentinel after deactivation and after unmount, no second request while held or pending, retry after a rejected request, rejected release).

## Reviewed
Range origin/main merge-base...3ca1f91: 5 files, +371/-0 (production +55: `src/lib/client/use-wake-lock.ts`, `src/lib/client/use-room-state.ts`; the rest tests and `e2e/wake-lock.spec.ts`). Invariants checked: none violated (hook reads phase only, no payload). Stack check: single task on main.

## Notes (non-blocking)
- `useWakeLock` is called after the conditional `setState` in `useRoomState`; this is fine because the call is unconditional.
- iOS home-screen web app support of the Wake Lock API is unconfirmed (ticket assumption); covered by Preview checks.

## Verdict
verdict: OPENED
pr: SCH-067 55 3ca1f91e544ce785d11e68f47ea9707c692c7f19 new
