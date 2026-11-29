# SCH-052 review 4

Branch `sch-052-confirm-action-question-and-focus`, tip `477aba73f6ffd5b3ffda7a61a8bac2954ca47f07`, base `origin/main` (49bb4b4). This is the first review, so it covers the whole branch. Scratch `review-sch-052-confirm-action-question-and-focus`.

The production change is correct and matches the contract (design/M4.md `ConfirmActionProps`, Behavior rules "pick"). Lint, typecheck, and `npm test` pass. The verdict is REQUEST_CHANGES on one ground only: three test items in `confirm-action.test.tsx` have no failing break of their own in the implementer's mutation record.

## Blocking findings

1. `src/components/room/confirm-action.test.tsx:70`, `:71`, `:80` - test - Mutation record gaps.
   - **What:** `mutation-items.sh` prints these items, and none has a failing break at its own line in any implementer report.
     - `:70` `expect(onConfirm).toHaveBeenCalledTimes(1)`: the record says no break was run ("Gap", "none for this line").
     - `:71` `expect(named("Replace")).not.toBeNull()` (after Confirm): row ":72/:73" records failures only at the focus assertion (old `:73`, now `:72`).
     - `:80` `expect(named("Replace")).not.toBeNull()` (after the remount): row ":83/:84" records a failure only at the focus assertion (old `:82`, now `:81`).
   - **Stale rows:** the record's line numbers past `:58` belong to `60bd658`, not the tip. The last commit `477aba7` changed the focus-table test (it deleted the old `:59`) after the record was taken, so the rows for `:58` and `:62` do not match the tip either.
   - **Why it matters:** `:71` and `:80` are the preconditions that stop `:72` and `:81` from passing vacuously. With no trigger rendered, `activeElement` is never the trigger. An unrecorded item can be a dead assertion.
   - **Direction:** in a `mutate-052` scratch at the tip, run one break per item and record it with tip line numbers:
     - `:70`: drop the `onConfirm()` call in the Confirm `onClick` (`confirm-action.tsx:67`).
     - `:71`: drop `setOpen(false)` from the Confirm `onClick` (`confirm-action.tsx:66`), so the trigger never returns.
     - `:80`: make the remounted instance start open, `useState(true)` at `confirm-action.tsx:20`.
     - Also re-run the existing breaks for `:58` and `:62` at the tip.
     - Delete any of these assertions that no break fails at its own line.

## Acceptance criteria

1. **pass**: children are the trigger content, and the name stays `label` (plus `subject`). `confirm-action.tsx:37,46`. The table at `confirm-action.test.tsx:19-27` covers the four combinations. In rows 3 and 4 the test fails if the name becomes the children's text, because `named("Replace")` / `named("Replace Ann")` returns null and the test crashes at `:26`.
2. **pass**: the question renders only in the open branch (`confirm-action.tsx:58`). `:31-40` checks it is absent, then present after opening, then absent after Cancel, using a substring matcher. `:42-46` checks that without `question` the open pair's text is exactly "ConfirmCancel".
3. **pass**: `cancel()` sets `returnFocus` for both Cancel and Escape, and the effect on `[open]` focuses `triggerRef` (`confirm-action.tsx:25-34`). The table at `:49-63` covers Cancel and Escape, each with and without a subject. It first checks that focus is not on body, and fails at the base, where focus falls to body after the swap.
4. **pass**: the Confirm `onClick` does not set the flag, so the effect returns early. `:72` fails when Confirm sets the flag or when the effect skips the flag check. (The `:70`/`:71` record gap is finding 1.)
5. **pass**: a remounted instance starts with `returnFocus` false. `confirm-action.test.tsx:75-82` covers this, and `host-controls.test.tsx:282` covers the round-index close (End game not focused).
6. **pass**: `host-controls.test.tsx:269` and `player-list.test.tsx:160` are added to the existing Escape/Cancel `it.each` tables. `player-list.test.tsx:172` checks that the Cy row's Remove has focus, while the existing assertion keeps Ann's confirmation open.
7. **pass**: no existing assertion changed; the diff only adds lines. I ran these in the scratch: `npm run lint` (clean), `npm run typecheck` (clean), and `npm test` (45 files, 1580 passed, 63 skipped).
8. **pass**: no invariant regressions (below).

## Invariants touched

- **No answer shown before the reveal**: holds. The change renders only the caller's `label`, `children`, and `question`. No caller passes answer data.
- **One server-side matching function**: holds. No answer comparison.
- **Prompts stay hidden until played**: holds. No payload change.
- **Room password gates the room**: not touched (no route, action, or `src/lib/**` change).
- spec-checklist:
  - Contracts: prop names `children` and `question` match design/M4.md Contracts exactly. The design's seam (`PromptPackPicker` passing `children`/`question`) stays open, and no ref prop was added.
  - Scope: nothing out of scope is implemented, and no constant answers an open question.
  - Game rules items: not applicable.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

I served the task checkout on port 3471 with an in-memory store. The setup was: a room created by API, three players joined ("Ann", "Bartholomew Longname", "Cy"), the round started, and the host session injected.

- **Loaded:** `/r/<id>` at 375 and 1280 px.
- **States:** closed; End game open; Escape; Remove (Bartholomew Longname) open; Cancel.
- **Overflow, overlap, mid-word wrap:** none found in any state, and no horizontal document scroll (375/375, 1280/1280).
- **Focus:** after Escape, focus is on "End game". After Cancel, it is on "Remove Bartholomew Longname".
- **Base comparison:** I swapped the open pair's class back to the base `flex gap-2` and saved the screenshots `375-remove-open.png` and `375-remove-open-baseclass.png`.
  - The End game pair is identical at both widths.
  - The Remove pair is identical at 1280.
  - At 375 with a long name, the base squeezes the buttons and breaks "Confir|m" and "Canc|el" mid-word. The branch's `flex-wrap` stacks Confirm above Cancel instead (68 px tall vs 50 px).
- **`question`:** no caller passes it, so it could not be rendered in the app. Judged from code: it is a plain flex item in a wrapping row, so a long question moves to its own line and is not clipped.

## Non-blocking notes

- `confirm-action.tsx:54`: the `flex flex-wrap items-center` change alters `player-list.tsx`'s open pair at 375 px for long names. The ticket says existing callers keep their look and lists caller styling as out of scope. However, the change replaces a pre-existing mid-word break with a clean wrap, and the ticket asks the shared open pair to stay readable at 375 px, so I count it as within scope. Mention it in the PR description.
- `confirm-action.test.tsx:75`: the test name says "unmounts or remounts", but the body only remounts. Removing the open instance during the remount is the unmount. A plain unmount of an open instance has no trigger that could be focused, so no break could fail it. "remounts" alone would be more precise.
- `confirm-action.test.tsx:76-78`: this test renders `ConfirmAction` with the full prop list twice instead of using `renderAction`. That is needed for the `key`. Fine as is.
- The test name at `:54` prints "subject undefined" for the rows without a subject. This is cosmetic.

## Coverage

- **Files reviewed:**
  - `src/components/room/confirm-action.tsx`
  - `src/components/room/confirm-action.test.tsx`
  - `src/components/room/host-controls.test.tsx`
  - `src/components/room/player-list.test.tsx`
  - the callers `host-controls.tsx` and `player-list.tsx`
- **Siblings compared:** `host-controls.test.tsx:257-283` and `player-list.test.tsx:150-174`, for the `named` helper and the `it.each` close tables. The new test follows the same shape.
- **REPO.md Review checklist:**
  - Every diff: no Next.js API is used, and no request data is read.
  - The only `"use client"` file changed, `confirm-action.tsx`, imports only `react`.
  - The App UI and Shared code sections have no matching items for this change (no game state, no matching, no `next.config.ts`).
- **Not present or empty:** REVIEW.md does not exist, LESSONS.md has no entries, and no LSP tool is available. I found callers by grep: only `host-controls.tsx` and `player-list.tsx`.
- **Not run:** no acceptance specs or browser tests (none touched), and no mutations run by me.

## Required fixes

- [ ] src/components/room/confirm-action.test.tsx:70 - In a `mutate-052` scratch at the tip, add a mutation row with tip line numbers for each of `:70`, `:71`, and `:80`, with a break that fails at that item's own line: drop `onConfirm()` in the Confirm onClick (confirm-action.tsx:67) for `:70`; drop `setOpen(false)` from the Confirm onClick (confirm-action.tsx:66) for `:71`; `useState(true)` (confirm-action.tsx:20) for `:80`. Re-run the `:58` and `:62` breaks at the tip, since `477aba7` changed that test after they were recorded. Delete any of these assertions that no break fails at its own line.

## Verdict
verdict: REQUEST_CHANGES
tip: 477aba73f6ffd5b3ffda7a61a8bac2954ca47f07
text-only: no
