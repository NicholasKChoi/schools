# SCH-068 docs report

- Ticket: SCH-068
- Branch: sch-068-document-screen-awake
- Tip: c317f0465b5462f3999bb436a3337f3245d9859d
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-068-document-screen-awake

## Docs touched

- `README.md`: new `### Screen stays awake while a round is answered` section between "Phone screen fit" and "Room store". No other text edited.

## Doc claims

- "`useWakeLock` (`src/lib/client/use-wake-lock.ts`) requests a screen wake lock while its `active` argument is true": `use-wake-lock.ts:useWakeLock` (`navigator.wakeLock.request("screen")` in an effect gated on `active`).
- "`useRoomState` ... calls it with whether the room's current phase is `answering`": `use-room-state.ts:196`, `useWakeLock(state.key === key && state.snapshot.view?.phase === "answering")`.
- "Players and the host both use that hook": `src/components/room/room-screen.tsx:106` is the only `useRoomState` caller and takes a `session`; `use-room-state.test.tsx` "is held exactly while the phase is answering" (host) and "is not held for a player in the ended phase" (player).
- "only during `answering`: not in the lobby, after the reveal, or on the ended screen": same line 196, and the two `use-room-state.test.tsx` cases above.
- "A browser drops the lock when the tab is hidden, and a dropped lock cannot be reused. When the tab becomes visible again while the phase is still `answering`, the hook requests a new lock": `useWakeLock` comment and `onVisibilityChange` -> `acquire()`; the effect is torn down when `active` turns false; `use-wake-lock.test.tsx` "requests again once after the browser releases it and the tab is visible".
- "The lock is released when the phase leaves `answering` or the room screen unmounts": effect cleanup calls `releaseQuietly(held)`; tests "releases the held sentinel when active turns false" and "...on unmount".
- "On a browser without the Screen Wake Lock API, or when a request or release is refused, nothing happens and the player sees no message": `"wakeLock" in navigator` guard, `catch` in `acquire`, `releaseQuietly`; the hook renders nothing; tests under "degrading silently".
- "`use-wake-lock.test.tsx` covers the hook ... 'screen wake lock' cases in `use-room-state.test.tsx` ... both tests install a fake `navigator.wakeLock`": `Object.defineProperty(navigator, "wakeLock", ...)` in both files.

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- `commands.lint` (eslint, tsc) does not check Markdown; not run, since no code changed. `commands.codegen` is empty. No links added; every file path named exists in the checkout (verified by reading each).
- Only `README.md` changed; "Phone screen fit" and `## Tone` text untouched.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: c317f0465b5462f3999bb436a3337f3245d9859d
