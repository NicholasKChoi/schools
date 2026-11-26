# SCH-021 implementer, report 7 (rework, re-spec 1)

Ticket SCH-021, branch `sch-021-no-answer-counts-as-schooled`, tip 153df98d7e37a392b444cb722e8d2098a378ce0d (on top of 28b8d5b), checkout `/home/choin/git/schools/.claude/code-factory/worktrees/sch-021-no-answer-counts-as-schooled`. `checkout.sh task` reused the checkout with no move (no own-commit check needed; tip unchanged by the call).

## Files touched (commit 153df98)
- `src/components/room/reveal-view.tsx`: the `groupRuns` doc comment moved, text unchanged, to sit directly above `groupRuns`; `sameRun` carries no comment.
- `src/components/room/reveal-view.test.tsx`: deleted `expect(rows).toHaveLength(2)` and `expect(rows[0]).not.toMatch(/schooled/i)` from "marks a lone no-answer entry as schooled" (review option: no recorded break for either; deleted rather than recorded).

## Tests
- `npm test` full suite: 31 files passed, 735 passed, 58 skipped, 0 failed.
- Invariants encoded: every no-answer entry schooled with group null (lone and several); no-answer entries last; neighbouring no-answer entries render as one group; lone no-answer row shows "Schooled!"; answered entries still group by server `group`.
- Pre-existing tests edited in this pass: none (earlier pass edits stand: match.test.ts rows, reveal-view Eve row, service.test.ts Bob, each pinning the old no-answer result per the ticket rule).

## Doc claims
- `reveal-view.tsx:groupRuns`: "Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, keeping the server's order." True: `groupRuns` pushes into the last run when `sameRun(last[0], entry)`, which compares `group` for answered entries and requires both `answer === null` otherwise; order is the input order.
- `types.ts:RevealEntry.schooled` (unchanged this pass): "True iff the answer is null, or another entry has the same group." Matches `match.ts` `group === null || groupSizes[group] > 1`.

## Bug regression at base (23a8d51, scratch `regress-sch-021`, three test files copied in, removed afterwards)
Command: `npx vitest run src/lib/game/match.test.ts src/lib/game/service.test.ts src/components/room/reveal-view.test.tsx` -> 6 failed, 129 passed.
- match.test.ts "a player without an answer" (lone): failed on the deep-equal, `true` expected for p2.
- match.test.ts "several players without answers": failed on the deep-equal.
- match.test.ts ordering test (`ada` last, schooled true): failed on the deep-equal.
- service.test.ts, two close-on-deadline tests (host's view, unanswered player's view): failed on `toMatchObject({ answer: null, group: null, schooled: true })`.
- reveal-view.test.tsx "shows neighbouring no-answer entries as one group": failed, received `[["Tom"],["Nia"],["Ned"]]`, expected `[["Tom"],["Nia","Ned"]]`.
- reveal-view.test.tsx "marks a lone no-answer entry as schooled" PASSES at the base. `RevealView` renders the marker from the supplied `entry.schooled`, and the fixture supplies `true`, so no base behaviour of the view can fail it. The lone-schooled rule at the base is failed by the match.test.ts lone row. The criterion's clause that the lone-row test fail at the base cannot be met for this view test; flagging it for the ticket owner (see Out-of-scope / spec note).

## Mutation checks
Run in scratch `mutate-sch-021` (branch tip 153df98, committed state identical to the task checkout, nothing to copy). Provisioning: `npm ci`. `tree-record.sh` on the task checkout before the scratch: clean status, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f; after removing the scratch: same hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f, empty status. Each break reset with `git checkout -- src` then `git diff --exit-code` (clean).
1. `match.ts:69` `schooled: group !== null && groupSizes[group] > 1` (the base rule, rejected alternative). Failed: match.test.ts "a player without an answer", "several players without answers", the ordering test (`ada` true), service.test.ts both Bob `schooled: true` expectations. 5 failed.
2. `match.ts:74` drop `&& entry.answer !== null` from the schooled filter. Failed: the ordering test (ada sorts among schooled), and also the two no-answer rows. 3 failed.
3. `reveal-view.tsx:23` base condition `entry.group !== null && last[0].group === entry.group` instead of `sameRun` (the base `groupRuns`). Failed: "shows neighbouring no-answer entries as one group" only (groups assertion).
4. `reveal-view.tsx:14-15` `sameRun` replaced by `a.answer?.toLowerCase() === b.answer?.toLowerCase()` (client-side text comparison, rejected alternative). Failed: "renders entries in server order, grouped and marked as sent" (groups `[["Zoe","Ann"],["Mia"],["Bob"],["Eve"]]`, Pizza/PIZZA merged).
5. `reveal-view.tsx:47` marker gated `entry.schooled && entry.group !== null`. Failed: "renders entries in server order..." (Eve row `schooled: true` assertion) and "marks a lone no-answer entry as schooled" (`rows[1]` received 'Niano answer', expected /no answer.*Schooled!/).
The two unbroken assertions from review finding 2 were deleted, so no matching break is needed. Every remaining assertion the change added or changed is matched: match.test.ts rows (1, 2), ordering (1, 2), service.test.ts Bob (1), reveal-view Eve row (5), groups (3, 4), no-answer group test (3), lone `rows[1]` (5).

## Codegen, build, lint
codegen: not set. `npm run lint && npm run typecheck`: zero issues. `npm run build`: succeeded. Unit: as above.

## Invariant check
No answer shown before reveal (reveal-view still returns null without `view.reveal`), one server-side matching function (client compares only `group` or `answer === null`), room password gate and prompt hiding untouched: all upheld.

## Unverified assumptions added
None.

## Out-of-scope findings / spec note
- Ticket acceptance criterion 4 and the Regression-tests scope line say the lone no-answer row test fails at the base; it cannot, because the view renders the supplied `schooled`. Suggest the ticket drop that clause for the view test (the lone rule is failed at base by match.test.ts).

## Status
`needs_review`
