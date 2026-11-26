# SCH-028 review 10

Verdict: **APPROVE**

Branch `sch-028-reveal-review-controls`, tip 5f80411be8347272abed198d840b75c282563caf, base `origin/main`. This is a delta review of rework 2: the change 264c986..5f80411, checked against the ticket's "## Rework 2" Required fixes (from review 8). The delta is one deleted line in `src/components/room/reveal-view.test.tsx`. No production code changed.

## Blocking findings

None.

## Rework 2 Required fixes, checked

| # | Fix | Landed | Evidence |
|---|-----|--------|----------|
| 1 | Delete line 230 (`not.toContain(neighbour.name)`) | yes | The delta removes exactly that line and nothing else (`git diff 264c986..HEAD`: 1 file, 1 deletion). |
| 2 | Record failing breaks for lines 228 and 229 | yes | Implementer report 9, breaks 1-3. At the tip, `reveal-view.tsx:51-52` is the name `<span>` and `<del>` in `RejectedSection`. Swapping them makes `sectionNames` read `["Spam"]`, so line 228 fails in both rows. `reveal-view.tsx:105` is the name `<span>` in `SchooledSection`, and dropping it fails line 229 for the schooled row only. `reveal-view.tsx:119` is the name `<span>` in `UnschooledRow`, and dropping it fails line 229 for the unschooled row only. Each break fails the asserted line on its own check. Line 227 still passes under breaks 2 and 3. |
| 3 | Record a failing break for the "Select" check before the click | yes | Implementer report 9, break 4. Making `review-controls.tsx:142` the constant "Selected" fails `reveal-view.test.tsx:335` (`expected 'Selected' to be 'Select'`). That is the check before the click; its line number moved from 336 because of the deletion. |

Each break targets the `file:line` named in the Required fix. I checked each cited line against the code at the tip. The tree-record hashes before and after the mutation scratch match, and the implementer ran no mutation in the task checkout.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

No criterion is tagged `(rework 2)`. The delta touches only a test this ticket added, so the criterion verdicts in review 8 still stand: 1-14 pass. Criterion 5 (Rejected section) now passes without the record gap noted in review 8. Lines 227-229 of its grouping table each have a recorded failing break, and the dead assertion is gone.

## Invariants touched

The delta is a single test-line deletion and affects no invariant. Review 8's verdicts still hold: one server-side matching function, no answer shown before the reveal, prompts stay hidden until played, and the room password gates the room.

## Whole-branch test check

The branch's test changes are all in `src/components/room/reveal-view.test.tsx`. Since review 8's full read at 264c986, the only change to that file is the deletion above. No other test was removed or weakened.

## Lint

I ran `npm ci`, then `npm run lint` (0 issues) and `npm run typecheck` (0 errors) in the review scratch. As a check only, I also ran `vitest run src/components/room/reveal-view.test.tsx`: 41 passed.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this step was skipped.

## UI inspection

Skipped. This is delta mode and the delta changes no UI.

## Non-blocking notes

- Review 8's note still applies: `PRESSED_CLASS` (`review-controls.tsx:128`) would sit better next to `BUTTON_CLASS` (`:12`).
- Commit 5f80411's message has no ticket ids, factory pointers or process history.

## Coverage

- Files reviewed: the delta in `reveal-view.test.tsx`; `reveal-view.tsx:45-56,100-122` and `review-controls.tsx:136-146` at the tip, to check the cited break lines; and `reveal-view.test.tsx:200-232,325-340`.
- Records checked: `reports/SCH-028-implementer-9.md` Mutation checks, against each Required fix.
- REPO.md review checklist: no production code changed, so "Every diff", "App UI" and "Shared code" have nothing new to check.
- `REVIEW.md` is absent, LESSONS.md has no entries, and `exemplars` is empty.
