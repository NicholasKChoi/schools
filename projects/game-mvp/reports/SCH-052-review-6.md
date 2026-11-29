# SCH-052 review 6

Branch `sch-052-confirm-action-question-and-focus`, tip `568d69a21254fe69e7233aac71f61c0f02c85b84`, base `origin/main` (49bb4b4). This is a re-review after Rework 1. I was the gate that bounced `477aba7` (review 4), and the finding was not text-only. So I checked each Required fix against the record and reviewed the delta `477aba7..568d69a`. I also checked the branch's test files across the whole branch against the Bar. Scratch: `review-sch-052-confirm-action-question-and-focus`.

The delta is one commit. It renames the test at `confirm-action.test.tsx:75` from "does not move focus when the caller unmounts or remounts an open confirmation" to "does not move focus when the caller remounts an open confirmation". It changes no code and no assertion. Production code (`confirm-action.tsx`) has not changed since `826f730`.

## Blocking findings

None.

## Required fix check (review 4)

- **Fix 1** (record rows for `:70`, `:71`, `:80` and re-runs of `:58`, `:62` at the tip): landed. Implementer report 5 records each row at the tip with tip line numbers, and each failure is at the item's own line:
  - `:70`: dropping `onConfirm()` (`confirm-action.tsx:67`) fails at `:70` ("called 1 times, but got 0 times").
  - `:71`: dropping `setOpen(false)` in the Confirm onClick (`:66`) fails at `:71` ("expected null not to be null").
  - `:80`: the open state is carried from the unmounted instance into the newly mounted one, and the failure is at `:80`.
    - The record explains why plain `useState(true)` was not used: it crashes at the `:77` setup click. That is correct, because with `useState(true)` no `Replace` button exists at `:77`.
    - The substitute is a working implementation of "a remount keeps it open", so it is a valid break of the precondition.
  - `:58`: dropping `autoFocus` fails at `:58` (all four rows).
  - `:62`: dropping `.focus()` (`:28`) fails at `:62` (all four rows).
  - The tree-record hash matched before and after the mutation run (`6d9b3f28...`).
- **Fix 2** (optional rename at `:75`): landed, and the new name matches the body.

## Mutation record vs `mutation-items.sh` (origin/main..HEAD)

Every item printed has a failing break at its own line in report 3 or report 5:

- `:26` (4 rows), `:33`, `:36`, `:39`, `:45`: report 3. The tests are unchanged since that record.
- `:58`, `:62`: report 5, at the tip.
- `:70`, `:71`: report 5.
- `:72`: report 3 (recorded as old `:73`). The Confirm test is unchanged since `4c0e709`/`b26ff8f`, and `477aba7` touched only the focus table.
- `:80`: report 5.
- `:81`: report 3 (recorded as old `:82`).
  - Since that record, the test was changed only by the name in this delta, and the assertions are byte-identical (`git diff 477aba7..HEAD`).
  - A name change cannot change whether a break fails at `:81`, so I still count the row.
- `:92`: report 3 (recorded as old `:93`).
- `host-controls.test.tsx:269` and `:282`, `player-list.test.tsx:160` and `:172`: report 3. The files are unchanged since then.
- The claimed cases of the tests at `:31`, `:42`, `:65`, `:75`, `:84` are covered by their assertions' rows.

## Acceptance criteria

1. **pass**: `confirm-action.tsx:37,47`. The table at `confirm-action.test.tsx:19-27` covers it, and rows 3 and 4 fail if the name becomes the children's text (report 3).
2. **pass**: the question renders only in the open branch (`confirm-action.tsx:59`). Covered by `:31-40`, and `:42-46` for the absent case.
3. **pass**: `cancel()` sets the flag for both Cancel and Escape, and the effect focuses the trigger (`confirm-action.tsx:25-34`). The table at `:50-63` covers both, with and without a subject, and fails at the base.
4. **pass**: Confirm does not set the flag. Covered by `:70`-`:72` and `:92`, each with a recorded break.
5. **pass**: a remounted instance starts with the flag false. Covered by `confirm-action.test.tsx:75-82` and the round-index close at `host-controls.test.tsx:282`.
6. **pass**: covered by rows in the existing tables at `host-controls.test.tsx:269` and `player-list.test.tsx:160`, plus the two-row Escape test at `player-list.test.tsx:172`.
7. **pass**: no pre-existing assertion changed. I ran these in the scratch at the tip: `npm run lint` (clean), `npm run typecheck` (clean), and `npm test` (45 files, 1580 passed, 63 skipped).
8. **pass**: no invariant regressions.

## Invariants touched

- **No answer shown before the reveal**: holds. No answer data is rendered, and the delta has no code change.
- **One server-side matching function**: holds. There is no comparison.
- **Prompts stay hidden until played**: holds. There is no payload change.
- **Room password gates the room**: not touched.
- spec-checklist Contracts, Scope, Naming, and Game rules: unchanged from review 4, and all hold. The prop names `children` and `question` match design/M4.md Contracts.

## Bot reconciliation

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

Skipped. The delta changes no UI, only a test name. Review 4 ran the inspection at 375 and 1280 px against the same production code and found no overflow, overlap, or mid-word wrap.

## Non-blocking notes

- The row for the `:81` record predates the rename at `:75`. I accepted it because the body did not change.
- The note from review 4 still stands: the `flex-wrap` on the open pair changes how `player-list.tsx`'s pair wraps at 375 px for long names. The change is an improvement, so mention it in the PR description.

## Coverage

- **Files reviewed:**
  - `src/components/room/confirm-action.test.tsx` (the delta, plus the whole file against the Bar)
  - `src/components/room/confirm-action.tsx`
  - the test diffs across the whole branch for `host-controls.test.tsx` and `player-list.test.tsx`
  - implementer reports 3 and 5
- **REPO.md Review checklist:** no Next.js API, no request data, and the `"use client"` file imports only `react`. The App UI and Shared code sections have no applicable items.
- **Not present:** REVIEW.md does not exist, LESSONS.md has no entries, and no LSP tool is available.
- **Not run:** no acceptance specs or browser tests, and no mutations.

## Verdict
verdict: APPROVE
tip: 568d69a21254fe69e7233aac71f61c0f02c85b84
