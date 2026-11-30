# SCH-067 implementer report

- Ticket: SCH-067, branch `sch-067-keep-screen-awake`, tip `ec6e940bcc19e27b2262fa02d090cd6bea5c225a`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-067-keep-screen-awake` (base `origin/main` a331609)

## Files touched
- `src/lib/client/use-wake-lock.ts`: new `useWakeLock(active)` hook (request, re-request on visible, release on inactive or unmount, release of a late-resolving sentinel, silent on unsupported or rejected).
- `src/lib/client/use-room-state.ts`: `useWakeLock(state.key === key && view?.phase === "answering")` in `useRoomState`. The key check stops a stale snapshot from a previous room or credential holding the lock for one render.
- `src/lib/client/use-wake-lock.test.tsx`: new, 12 tests with a fake `navigator.wakeLock`.
- `src/lib/client/use-room-state.test.tsx`: appended a `screen wake lock` describe (2 tests). No existing test edited.

## Tests
- `npx vitest run src/lib/client`: 138 passed. Full `npm test` before the final test trim: 54 files, 1761 passed, 63 skipped. After it I re-ran only `src/lib/client` and eslint, both clean.
- Invariants encoded: no request while inactive; one request per hold; one new request after a browser release plus visible; none while held or pending; release on deactivate and unmount; a late-resolving sentinel is released; no unhandled rejection or throw on unsupported, rejected request, rejected release; the room hook holds the lock only in `answering` (null view, lobby, ended: none).
- No acceptance spec added or edited.

## Pre-existing tests edited
None.

## Doc claims
- `use-wake-lock.ts` JSDoc: "Keeps the screen on while `active`; where the browser lacks or refuses the lock, nothing happens." True: the `"wakeLock" in navigator` guard and the `catch` in `acquire`.
- Comment: "A browser drops the lock when the tab is hidden, and a released sentinel cannot be reused." Backs the `release` listener that clears `held`. The ticket's Unverified assumptions already list it.
- Comment: "Refused (for example while hidden); the next visibilitychange retries." True: `catch` in `acquire` plus `onVisibilityChange`.
- Comment: "A failed release leaves nothing for the player to act on." Describes the `releaseQuietly` catch.

## Pinned outputs
None.

## Bug regression
- Test: `use-room-state.test.tsx` > `screen wake lock > is held exactly while the phase is answering`.
- Base SHA a33160906c58dfffc7a40d364d3b6a7100b24436, in scratch `regress-067` (removed).
- Command: `npx vitest run src/lib/client/use-room-state.test.tsx`. It failed with `AssertionError: expected "vi.fn()" to be called 1 times, but got 0 times` at `use-room-state.test.tsx:557`, the assertion after the view enters `answering`. 47 other tests passed.

## Mutation checks
Run in the `mutate-067` scratch (branch checked out, test files copied in and committed there, `npm ci` run through run.sh). `tree-record.sh` of the task checkout before and after: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (clean tree, so the status listing was empty). The scratch was removed.

The `mutation-items.sh` run covering these tests printed `at ec6e940bcc19e27b2262fa02d090cd6bea5c225a c3d3daf3b9a0c3e2`. The tests were amended before the scratch was made, and the scratch ran the final test files. Line numbers below are at that tip. Hook file is `use-wake-lock.ts` (F), tests `use-wake-lock.test.tsx` (T), `use-room-state.test.tsx` (RT).

| Item | Break | Failing line |
|---|---|---|
| T:74 not requested while inactive | F: drop `!active \|\|` from the guard | T:74 |
| T:78 one request | F: drop the mount `void acquire()` | T:78 |
| T:79 "screen" | F: `request("system")` | T:79 |
| T:88 no request while hidden | F: visibility test inverted to `!== "visible"` (rejected alternative: request on any visibilitychange) | T:88 |
| T:90 one new request after release + visible | F: drop the `release` listener that clears `held` | T:90 |
| T:98 no second request while held | F: acquire guard `held !== null \|\|` removed | T:98 |
| T:105 no second request while pending | F: acquire guard `\|\| pending` removed | T:105 |
| T:112 one request after rejection | F: `catch` retries at once | T:112 |
| T:114 retry after rejection | F: remove `pending = false` in `finally` | T:114 |
| T:125, T:137 not released while held | F: release right after hold | T:125, T:137 |
| T:128, T:140 release on deactivate, on unmount | F: drop the release in cleanup | T:128, T:140 |
| T:130, T:142 no re-request after stop | F: drop `removeEventListener` | T:130, T:142 |
| T:152, T:160 late sentinel released | F: `if (cancelled)` made `if (false)` | T:152, T:160 |
| T:166 unsupported does not throw | F: drop the `wakeLock` guard and call `navigator.wakeLock.request` synchronously in the effect | T:169 (the `expect(() => ...)` block that starts at T:166) |
| T:177 rejected request swallowed | F: `catch (e) { throw e; }` | T:177 |
| T:187 release called once | F: drop the release in cleanup | T:187 |
| T:188 rejected release swallowed | F: `releaseQuietly` without try/catch | T:188 |
| RT:550 null view holds none | F: active `phase !== "revealed"` | RT:550 |
| RT:553 lobby holds none | F: active when view is non-null and phase `!== "answering"` | RT:553 |
| RT:557 requested in answering | F: active `false` (base behavior) | RT:557 |
| RT:558 "screen" | F: `request("system")` | RT:558 |
| RT:559 not released while answering | F: release right after hold | RT:559 |
| RT:563 released on leaving answering | F: active `view !== null && phase !== "lobby"` | RT:563 |
| RT:569 ended holds none | F: active `phase !== "revealed"` | RT:569 |

Two assertions were deleted because no realistic break failed them: the precondition `expect("wakeLock" in navigator).toBe(false)`, and a `request` count after the revealed phase in the room test.

## Codegen, build, lint
- codegen: not set.
- `npm run build`: passed.
- `npm run lint && npm run typecheck`: zero issues.
- `commands.unit` (`npm test`): passed as above.

## Invariant check
All upheld. Client-only hook, no answer or prompt data read, no payload change, no server change.

## Unverified assumptions added
None beyond the ticket's. The fake `navigator.wakeLock` models `request("screen")` resolving to an EventTarget sentinel with `release()` that fires a `release` event, as the ticket's assumption states.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: ec6e940bcc19e27b2262fa02d090cd6bea5c225a
