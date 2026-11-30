# SCH-060 implementer report 7 (Rework 1)

- Ticket: SCH-060, branch `sch-060-voice-pass`, tip `5da3a3751f26f38c34b05257ba57a55f4d539993` (one new commit on top of d46aebd)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-060-voice-pass
- Own-commit check: skipped (the checkout had no `origin/sch-060-voice-pass` ref); `checkout.sh task` reused it with the tip unchanged.

## Files touched (all four Required-fixes boxes done)

- `src/components/create-room-form.tsx`: the submit button's className gains `[&_i]:border-current`, so the three bubbles take the button's `text-bg` colour instead of `border-teal`. `BubbleLoader` and the button's DOM are unchanged. The compiled CSS has `.\[\&_i\]\:border-current i{border-color:currentColor}`, which has higher specificity than `.border-teal`. I did not use the span wrapper the fix suggested, because `create-room-form.test.tsx:349` asserts the loader is the button's first child (`aria-hidden`); with the wrapper that test failed.
- `src/components/room/host-controls.test.tsx`: restored `expect(named("Yes, end it")).toBeNull();` after `close();` (now :268).
- `src/components/room/confirm-action.test.tsx`: the `ConfirmAction focus` table now has 8 rows (Cancel and Escape, with and without a subject, each with default and custom labels `{ confirmLabel: "Yes", cancelLabel: "Never mind" }`). It queries `named(cancelLabel ?? "Cancel")`, `named(confirmLabel ?? "Confirm")`, and `/^Confirm/` for the subject Escape row. The separate "Cancel with a custom text..." test is deleted.
- `e2e/look-copy.spec.ts`: renamed the test at :52 to "the removed notice shows with the join form and fits both themes".

## Tests

- `npm test`: 55 files, 1760 passed, 63 skipped (the skips were not touched).
- Targeted run of the three edited unit files: 145 passed.
- Acceptance spec edited (rename only): `npx playwright test e2e/look-copy.spec.ts -g "removed notice"` (after `npx playwright install chromium`) passed at the tip, in the scratch.
- Invariants the tests encode: a closed confirmation leaves no Confirm button (`host-controls.test.tsx:268`); Cancel and Escape return focus to the trigger whatever the labels or subject; the removed notice and the join form show together.

## Pre-existing tests edited this pass

- `src/components/room/host-controls.test.tsx` "%s closes the confirmation and sends nothing": restored the assertion review found deleted; the query uses the new label as the string rule allows.
- `src/components/room/confirm-action.test.tsx` "ConfirmAction focus" table: added the labels column and rows (Required fix 3). The "Confirm calls onConfirm once" and the later focus tests are unchanged.

## Doc claims

None added or changed this pass.

## Pinned outputs

None.

## Mutation checks

Quoted: `at 5da3a3751f26f38c34b05257ba57a55f4d539993 fcf2cf55e1c98b30`; the same line at the final tip, so no rebuild is needed. The ticket's full list is long; this pass changed the items below. The earlier rows for unchanged items stand in report 5/6.

All breaks ran in the `mutate-sch-060` scratch. `tree-record.sh` on the task checkout before and after: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (clean status listing) both times, matching. Provisioning: `npm ci` and `npx playwright install chromium`, both through run.sh in the scratch. The scratch was removed.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| `host-controls.test.tsx:268` (Escape and Cancel rows) | `confirm-action.tsx` `cancel()`: dropped `setOpen(false)` | `host-controls.test.tsx:268` (both rows fail; :264 passed first) |
| `confirm-action.test.tsx:96`, rows "Cancel, no subject, default" and "Cancel, subject, default" | `cancel()` no longer sets `returnFocus.current = true` (all 8 rows fail) | `confirm-action.test.tsx:96` |
| `confirm-action.test.tsx:96`, rows "Cancel, custom labels" (no subject and subject) | Cancel button uses `cancel` only when `cancelLabel === "Cancel"`, otherwise just `setOpen(false)` (only these 2 rows fail) | `confirm-action.test.tsx:96` |
| `confirm-action.test.tsx:96`, rows "Escape, custom labels" (no subject and subject) | Escape handler ignores the key when `confirmLabel !== "Confirm"` (only these 2 rows fail) | `confirm-action.test.tsx:96` |
| `confirm-action.test.tsx:96`, the 4 subject rows | `returnFocus.current = subject === undefined` (only the 4 subject rows fail) | `confirm-action.test.tsx:96` |
| `confirm-action.test.tsx:96`, the 4 no-subject rows | the same break, run for the subject rows, leaves them passing; they fail under the "no focus return at all" break (`returnFocus.current = false`, 8 fail) | `confirm-action.test.tsx:96` |
| `look-copy.spec.ts:52` name claim "shows with the join form" (:68 notice) | `room-screen.tsx:74` `gate.removed &&` replaced by `false &&` | `look-copy.spec.ts:70` (the notice text expectation) |
| `look-copy.spec.ts:52` name claim "with the join form" (:71) | `room-screen.tsx` renders `<JoinForm>` only when `!gate.removed` | `look-copy.spec.ts:71` (Room password visible) |

I also tried dropping `<JoinForm>` entirely. That failed in setup at `look-copy.spec.ts:15` (`submitJoin`), not at the item's line, so I did not use it as a row.

The `[&_i]:border-current` class has no test. jsdom computes no Tailwind styles, and the ticket's fix named none. I checked the compiled CSS only.

## Codegen, build, lint

- codegen: not set.
- `npm run lint && npm run typecheck`: clean.
- `npm run build`: passed.
- `npm test`: passed (counts above).
- I did not run the whole `npm run test:e2e` suite (acceptance-test's), only the one spec file above.

## Invariant check

No answer, prompt, or password code touched. The change is a class, three test files' assertions, and a test name. The invariants hold.

## Unverified assumptions added

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 5da3a3751f26f38c34b05257ba57a55f4d539993
