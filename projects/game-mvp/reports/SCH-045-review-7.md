# SCH-045 review 7 (Rework 1, delta mode)

- Branch `sch-045-draft-button-per-card`. Tip `57798eba78e72c0747cd77b6fb4aeec55dba9f32`.
- Delta `83bf394..57798eb` (the tip review-5 bounced). Everything outside the delta carries over from review-5.
- Scratch: `worktrees/review-sch-045-draft-button-per-card`.
- Delta: one test-only commit, `src/components/create-room-form.test.tsx` (+6/-4). No production file changed.

## Blocking findings

None.

## Required fix check (review-5)

- [x] `src/components/create-room-form.test.tsx:1002`: landed verbatim.
  - The title is now `"with %s prompt text: enabled is %s"`.
  - Old lines 1007-1009 became `if (enabled) { await pressCard(1); expect(drafts).toHaveLength(1); return; }` (now :1007-1011).
  - The disabled-row tail is unchanged: re-type "Name a city", expect enabled, press, expect `drafts[0].req` to equal `{ prompt: "Name a city", regenerate: false }`.
  - Nothing else in the file or branch changed. `git diff --stat 83bf394..HEAD` names only this file, 6 insertions and 4 deletions, all inside this table.
- Commit message: "React fires no click on a disabled button, so pressing it proved nothing." This is true. It carries no ids or process history.

## Acceptance criteria

The delta touches no `(rework N)` or `(respec N)` criterion. Criteria 1-14 carry over from review-5, all PASS. Criterion 5 (card button disabled for bad bounds) is still covered by :1006, now with no claim that cannot fail.

## Invariants touched

None. The delta is test-only, so review-5's invariant verdicts (all hold) carry over.

## Mutation record

- `mutation-items.sh <scratch> 83bf394` prints one item: `src/components/create-room-form.test.tsx:1009 assertion expect(drafts).toHaveLength(1);`.
- implementer-6 has a matching row: `:1009 (enabled rows)`, break M36 (request never sent), failing at :1009 in both enabled rows with "expected [] to have a length of 1 but got +0".
- That failing line is the item's own, so the item is covered.
- Test files across the branch: the only change since review-5 checked them is this delta. It removes the claim that could not fail, and weakens no other test.

## Linter

- In the scratch, after `npm ci`, I ran `npm run lint && npm run typecheck`. ESLint reports 0 issues, and `next typegen && tsc --noEmit` is clean.
- `npx vitest run src/components/create-room-form.test.tsx`: 72 passed.

## Review bot

REPO.md has no `reviewBot` block, so this section was skipped.

## UI inspection

Skipped: delta mode, and the delta changes no UI.

## Non-blocking notes

Review-5's notes still stand: the e2e :105 poll does not identify which prompt was requested, the commit-message wording on 83bf394 is loose, and the `isDraftTarget` `pending === null` clause cannot be observed through the UI.

## Coverage

- Reviewed: the delta `83bf394..57798eb` in full, and the surrounding table at `create-room-form.test.tsx:996-1017`.
- Read: review-5's Required fixes and implementer-6.
- Not run: e2e and acceptance specs (not permitted).

## Verdict
verdict: APPROVE
tip: 57798eba78e72c0747cd77b6fb4aeec55dba9f32
