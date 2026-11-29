# SCH-052 implementer report 5 (Rework 1)

- Ticket: SCH-052; branch `sch-052-confirm-action-question-and-focus`; tip `568d69a21254fe69e7233aac71f61c0f02c85b84`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-052-confirm-action-question-and-focus`

## Files touched

- `src/components/room/confirm-action.test.tsx`: renamed the test at :75 to "does not move focus when the caller remounts an open confirmation" (the optional non-blocking fix). No production change, no assertion change.

## Rework checklist

- [x] Mutation rows for `:70`, `:71`, `:80`, and re-run of `:58`, `:62`, all at the tip. No assertion deleted: each fails at its own line.
- [x] (optional) test rename.

## Mutation checks

Run in the `mutate-052` scratch at the tip (`checkout.sh scratch ... mutate-052`), provisioned with `npm ci` through run.sh. The scratch was removed afterward. `tree-record.sh` on the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Command per break: `npx vitest run src/components/room/confirm-action.test.tsx`.

| Item (file:line) | Break | Failing assertion |
|---|---|---|
| confirm-action.test.tsx:70 `expect(onConfirm).toHaveBeenCalledTimes(1)` | confirm-action.tsx:67 drop `onConfirm()` | :70 "expected vi.fn() to be called 1 times, but got 0 times" |
| confirm-action.test.tsx:71 `expect(named("Replace")).not.toBeNull()` | confirm-action.tsx:66 drop `setOpen(false)` in the Confirm onClick | :71 "expected null not to be null" |
| confirm-action.test.tsx:80 `expect(named("Replace")).not.toBeNull()` (remount) | `useState(false)` at confirm-action.tsx:20 replaced by an open flag carried from an unmounted instance to the instance mounted in the same synchronous turn (module variable cleared by `queueMicrotask`). Plain `useState(true)` fails at :77 setup, not :80, so it was not used. | :80 "expected null not to be null" |
| confirm-action.test.tsx:58 `not.toBe(document.body)` after opening | confirm-action.tsx:62 drop `autoFocus` on Confirm | :58 (4 focus rows) |
| confirm-action.test.tsx:62 trigger is focused after close | confirm-action.tsx:28 drop `triggerRef.current?.focus()` | :62 (Cancel and Escape rows, with and without subject) |

Each break was reset with `git checkout -- src` and `git diff --exit-code` before the next one.

## Checks

- `npx vitest run src/components/room`: 12 files, 252 tests passed.
- `npm run lint && npm run typecheck`: lint and typecheck passed (typecheck output ends "Types generated successfully"; no errors).
- Build and the full `npm test` were not re-run: only a test name changed since the previous passing pass.

## Other sections

- Pre-existing tests edited: none. Doc claims: none added. Pinned outputs: none. Unverified assumptions added: none. Out-of-scope findings: none. Bug-ticket steps: not applicable (Feature).
- Invariant check: no production change in this pass; invariants unchanged.

## Verdict
verdict: needs_review
tip: 568d69a21254fe69e7233aac71f61c0f02c85b84
