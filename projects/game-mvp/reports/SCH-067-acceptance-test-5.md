# SCH-067 acceptance-test report 5

Branch sch-067-keep-screen-awake, input tip ec6e940, new tip 3ca1f91e544ce785d11e68f47ea9707c692c7f19.
Harness: Playwright chromium 375x667, ran (`npx playwright install chromium` via run.sh, then the dev server booted by the config).

## Tests written

`e2e/wake-lock.spec.ts` (committed 3ca1f91), one browser test, with `navigator.wakeLock` replaced by a recording fake through `addInitScript`:
- Lobby (joined through the UI): no lock requested (criterion 5, lobby and null view hold none).
- Host starts the round by API: exactly one `"screen"` request, nothing released (criteria 1 and 5).
- `visibilitychange` while the lock is held: no second request (criterion 2).
- The browser drops the lock (sentinel `release` event), then `visibilitychange`: one new request (criterion 2).
- Host ends the round by API: both sentinels are released through the real hook, `useRoomState`, polling and room page (criteria 3 and 5).

The implementer's jsdom tests for criteria 3 (pending release) and 4 (unsupported, rejections) are not duplicated here; the pending-request and rejection paths cannot be driven through a real boundary.

## Results

- `e2e/wake-lock.spec.ts`: 1 passed. `e2e/room-page.spec.ts` (touched component): passed.
- `npm run lint && npm run typecheck`: clean.

## Mutation checks

Run in scratch `mutate-SCH-067` (branch tip plus the spec committed there). Provisioning in the scratch: `npm ci`, `npx playwright install chromium`, both through run.sh. Each break was reset with `git checkout -- <file>` and `git diff --exit-code` before the next.

- `src/lib/client/use-room-state.ts` (the `useWakeLock(... phase === "answering")` call), changed to hold the lock whenever a view exists. Failed the "no request in lobby" assertion: expected 0, received 1.
- `src/lib/client/use-wake-lock.ts` (`acquire` guard `held !== null || pending`), changed to `pending` only. Failed the "visibilitychange while held makes no second request" assertion: expected 1, received 2.
- `use-wake-lock.ts` (cleanup `if (held !== null) void releaseQuietly(held)`), removed. Failed the "released when the round ends" assertion: expected 2, received 1.
- `use-wake-lock.ts` (`document.addEventListener("visibilitychange", ...)`), removed. Failed the re-request assertion: expected 2, received 1.
- `use-wake-lock.ts` (`request("screen")`), changed to a different type. Failed `requests[0]` toBe "screen".
- `use-wake-lock.ts` (`held = sentinel`), changed to release at once. Failed the "nothing released at start" assertion: expected 0, received 1.
- A trailing `requestCount === 2` assertion after the end was found to have no break that fails it, so it was deleted.
- Choice stated by the tests: the phase alone decides, with no role check. No role-based alternative was substituted: the test uses a player and the criterion states the host gets it too, and only the player path is driven. The host path is covered by the implementer's unit tests, not here.

tree-record.sh on the task checkout before the scratch: `?? e2e/wake-lock.spec.ts`, hash 9d123e10bdc74ee6c3b529f5237c4ab0bc060944. After removing the scratch and committing the spec: empty listing, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f. The two differ by design, because the spec was committed and one assertion line was deleted in between. No tracked file other than the new spec changed (the scratch never touched the task checkout).

## Failures

None.

## Criteria not expressible in this harness

- Criterion 3's pending-request release and criterion 4 (no `wakeLock`, rejecting `request` or `release`): a real boundary cannot make the fake reject or resolve late without stubbing inside the page, which the jsdom tests already do. Left to the implementer's unit tests.
- Criterion 6 (`npm test`, build): not an acceptance-harness criterion.

## Verdict
verdict: PASS
tip: 3ca1f91e544ce785d11e68f47ea9707c692c7f19
