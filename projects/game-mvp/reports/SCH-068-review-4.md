# SCH-068 review 4

- Ticket: SCH-068 (Docs, risk low)
- Branch: sch-068-document-screen-awake
- Tip reviewed: c317f0465b5462f3999bb436a3337f3245d9859d
- Base: origin/main

## Blocking findings

None.

## Acceptance criteria

- [pass] README names `useWakeLock` (`src/lib/client/use-wake-lock.ts`) and its call from `useRoomState`. The call is at `use-room-state.ts:196`: `useWakeLock(state.key === key && state.snapshot.view?.phase === "answering")`. `room-screen.tsx` is the only caller and serves players and the host.
- [pass] The visibility re-request and the release are documented. `onVisibilityChange` calls `acquire()` when the tab is visible. The effect cleanup, which runs when `active` turns false or on unmount, releases the held sentinel.
- [pass] The silent degradation is documented. The `"wakeLock" in navigator` guard, the `catch` in `acquire`, and `releaseQuietly` all swallow failures, and the hook renders nothing.
- [pass] Every named file and symbol exists, including the `use-wake-lock.test.tsx` file and the "screen wake lock" describe at `use-room-state.test.tsx:530`. The diff is 20 added lines and no deletions. The new section sits right after "Phone screen fit" and does not edit that section or the Tone section.
- [pass] Only `README.md` changed (`git diff --stat`). No code, test, or config file changed.
- [pass] No INVARIANTS.md regressions. The change is docs only and the invariants' `src/**` paths are untouched.

## Docs check

I read every changed sentence against the code at the tip. The code makes each one true. The README mentions no browser versions or support percentages. Nothing in the README contradicts the new section.

## Invariants touched

None by the diff. One server-side matching function, Room password gates the room, and Prompts stay hidden until played all hold because no code changed.

## Linter

I did not run `commands.lint`. `commands.lint` (eslint, tsc) does not check Markdown, and no code changed.

## Bot

I did not run the review bot, since the diff has only Markdown changes. This is not a bot finding, and no bot findings exist to reconcile.

## Non-blocking notes

None.

## Coverage

I reviewed `README.md` and, to check the claims, `use-wake-lock.ts`, `use-wake-lock.test.tsx` (test names), and `use-room-state.ts:196`. I ran no UI inspection because there is no UI change. I ran no mutation check because there are no tests in the diff.

## Verdict
verdict: APPROVE
tip: c317f0465b5462f3999bb436a3337f3245d9859d
