# SCH-052 acceptance-test 7

Branch `sch-052-confirm-action-question-and-focus`. Reviewed tip 568d69a; my commit is on top of it. Harness: Playwright (chromium, 375x667), `npx playwright install chromium` run, dev server on port 3100 booted by playwright.config.ts. Nothing is left running (port 3100 is free).

## Tests written

New file `e2e/confirm-action-focus.spec.ts`, one commit, `e5105d9`. The diff adds no acceptance spec of its own. The ticket's only browser-visible callers are End game and Remove, so the tests drive those through the real room page. The host session is seeded in localStorage. Rooms and players are created through the API with `startRound`.

- Cancel and Escape on the open End game confirmation (2 rows). Confirm holds focus while open, then focus returns to the End game trigger. Pins focus return for a caller with no `subject`.
- Cancel and Escape on one of two open Remove confirmations (2 rows). Casey's and Blake's confirmations are both open. After dismissing Casey's, Blake's confirmation is still open and focus is on Casey's Remove. Pins focus return for a caller with a `subject`, that it lands on that row's trigger, and that Escape does not leak across instances.
- Confirming Remove removes that player from the list. Pins that Confirm still acts.
- Confirming End game ends the game, so the End game trigger is gone. Pins that Confirm still acts.

Criteria with no acceptance test, because the ticket's only callers pass no `children` or `question`:
- `children`
- `question`
- the host-controls remount no-focus case

Those are covered by the implementer's component tests. No page renders those props yet.

## Results

- `e2e/confirm-action-focus.spec.ts` plus `e2e/room-page.spec.ts`: 7 passed.
- `npx vitest run src/components/room`: 12 files, 252 tests passed.
- `npm run lint && npm run typecheck`: clean.

## Mutation checks

All breaks were made in the `mutate-052` scratch of the task branch and reset with `git checkout -- src`, then `git diff --exit-code` (`RESET_OK` each time). The scratch was provisioned with `npm ci && npx playwright install chromium`, run through run.sh. Line numbers are in `src/components/room/confirm-action.tsx`.

| Break | Item it fails |
|---|---|
| `:25` delete `triggerRef.current?.focus()` (the focus effect) | The four focus assertions fail (Cancel and Escape, End game and Remove): `toBeFocused` expected focused, received inactive. |
| `:25` focus the first `button[aria-label^="Remove"]` in the document instead of this trigger (wrong-element alternative) | All four focus rows fail. In the Remove rows, Casey's Remove is not focused, because the break focuses Avery's. |
| `:36` Escape handler calls `setOpen(false)` without `cancel()` (no focus mark) | Escape rows (End game and Remove) fail on `toBeFocused`. The Cancel rows pass. |
| `:66` Cancel button `onClick` calls `setOpen(false)` instead of `cancel` | Cancel rows (End game and Remove) fail on `toBeFocused`. The Escape rows pass. |
| Document-level Escape listener closes every open instance (the realistic leak) | Escape-on-Remove row fails at `expect(blakeConfirm).toBeVisible()` (line 47). I first ran it with the focus assertion ahead of that line, so it failed there instead, and I reordered. |
| `:56` delete `autoFocus` on Confirm | The "Confirm is focused while open" assertions (line 26 in the End game rows, line 43 in the Remove rows) fail, in all four rows. |
| `:62` delete `onConfirm()` in the Confirm `onClick` | "confirming Remove removes only that player" fails on `getByText("Avery")` `toHaveCount(0)`. "confirming End game…" fails on the End game `toHaveCount(0)`. |

Assertions I deleted because no break could fail them on their own check:
- the no-horizontal-overflow check
- "Confirm count 0" after dismiss
- "Blake still listed" after Remove
- "no other Remove focused" after Confirm

I found no break that fails the "Confirm count 0" and "Blake still listed" assertions. The "no other Remove focused" assertion passes regardless, because the confirmed trigger unmounts.

Task checkout `tree-record.sh` hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing, both when I recorded it before creating the scratch and after removing it. One caveat: the pre-scratch record was taken at commit `ef0c68c`, and I amended my own test commit afterward (tip `e5105d9`). The tracked diff is empty at both, so the hash is the same.

## Failures

None.

## Criteria not expressible in this harness

Same list as under Tests written: `children`, `question`, and the host-controls remount no-focus case. They are covered by the implementer's component tests.

## Verdict
verdict: PASS
tip: e5105d902f0acc3d128b48fec0775800ee41c2a6
