# SCH-068 review 3

Type Docs, tip c317f0465b5462f3999bb436a3337f3245d9859d. Diff: README.md only, 20 lines added, none edited or removed.
(The scratch checkout was not used. I read the task checkout, since local `main` was absent there and `HEAD~1` is the base.)

## Blocking findings

None.

## Docs check (each sentence against the code at the tip)

- `useWakeLock` in `src/lib/client/use-wake-lock.ts` requests a screen lock while `active` is true: true. The effect returns early unless `active` and `"wakeLock" in navigator`, then calls `navigator.wakeLock.request("screen")`.
- `useRoomState` calls it with whether the phase is `answering`: true. `use-room-state.ts:196` is `useWakeLock(state.key === key && state.snapshot.view?.phase === "answering")`.
- "Players and the host both use that hook": true. `room-screen.tsx:106` is the only non-test caller and serves both roles. It is held only during `answering`, so not in the lobby, after the reveal, or when ended.
- The browser drops the lock on hide, and the hook requests a new one on visible: true. The `release` listener clears `held`, and `visibilitychange` to visible calls `acquire()`. Cleanup removes the listener when the phase leaves `answering`, so "while the phase is still answering" holds.
- Released on phase change or unmount: true. The effect cleanup calls `releaseQuietly(held)`.
- No API, or a refused request or release, means nothing happens and no message: true. The `in navigator` guard, the `catch` in `acquire`, and `releaseQuietly` cover it, and the hook renders nothing.
- Test files named exist. `use-wake-lock.test.tsx` has a "degrading silently" group. `use-room-state.test.tsx:530` has `describe("screen wake lock")`. Both install a fake `navigator.wakeLock`. The README says "the 'screen wake lock' cases", which matches.
- No browser versions or support percentages are mentioned. The section sits beside "Phone screen fit" (the diff only adds lines), and the Tone section is untouched.

## Acceptance criteria

1. Section names `useWakeLock` and its call from `useRoomState`, and states `answering` only, for players and host: pass.
2. Visible re-request, and release on leaving `answering` or unmount: pass.
3. No API or refused request means nothing happens and no message: pass.
4. Named files and symbols exist; section placement; no edits to other sections: pass.
5. No code, test, or config change: pass (README.md only).
6. No INVARIANTS.md regressions: pass. No code changed, so none can regress.

## Invariants

The three ticket-listed invariants cover `src/**`, which the diff does not touch. All hold.

## Bot, lint

No reviewBot run, because the diff is Markdown only. Lint is not applicable to a README-only change.

## Non-blocking notes

None.

## Coverage

README.md diff, `use-wake-lock.ts`, `use-room-state.ts:196`, `room-screen.tsx:106`, and the test describe and it names. Not run: tests, since this is a Docs ticket.

verdict: APPROVE
tip: c317f0465b5462f3999bb436a3337f3245d9859d
