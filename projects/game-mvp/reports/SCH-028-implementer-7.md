# SCH-028 implementer 7 (Rework 1)

- Ticket SCH-028, branch sch-028-reveal-review-controls, tip 264c986b72c2a7369641bac91004a809d6a39b8d (one new commit on a1fa237), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-028-reveal-review-controls. Not pushed.
- No `checkout.sh task` call was made (checkout reused as is), so no own-commit check was needed.

## Files touched
- src/components/room/review-controls.tsx: SelectToggle shows "Selected" when selected, "Select" otherwise; PRESSED_CLASS adds `aria-pressed:` Tailwind styles (filled background, inverted text, dark variants).
- src/components/room/reveal-view.test.tsx: fixes below.
- Ticket Required-fixes boxes ticked (state dir).

## Required fixes
1. Pressed style and "Selected" text: done; test "enables Merge from two selected groups..." asserts "Select" then "Selected". Style itself is not assertable in jsdom (no stylesheet).
2. Review fixture groups now 3/5/8 (taco/cake/Mia); the Merge, Split and drop tests expect [3,8], group 3, [3,5].
3. New table test "does not group a rejected entry into %s that has the same group" (rows: schooled section Sue group 4, unschooled row Uma group 4, each followed by rejected Ray group 4); asserts one Rejected section holding only Ray.
4. Unmutated assertions: each now fails under a break (below). Also deleted the network_error test's `Schooled!` count assertion (no break fails it independent of the earlier Reject-button lookup, which already proves the reveal is still rendered). Next prompt checks now use `matches(":disabled")` (so a disabled-fieldset ancestor counts) instead of the `.disabled` property; helper `nextPromptDisabled`.
5. `not.toThrow()` check deleted from the Escape-unmount test.
6. Helper `renderWithTwoSelected` used by the five tests (disable/pending, success, per-code table, network_error, Escape).

## Pre-existing tests edited
All in reveal-view.test.tsx within the review-controls describe added by this ticket (no tests from before the ticket edited this pass).

## Tests and checks
- reveal-view.test.tsx: 41 passed. `npm test`: 959 passed, 58 skipped (34 files). lint, typecheck, build clean. No codegen command.
- No acceptance spec added or edited. Not a Bug ticket.

## Mutation checks
Run in scratch `mutate-SCH-028` (committed branch state, `npm ci` in the scratch), each reset with `git checkout -- src` plus `git diff --exit-code`; scratch removed. tree-record on the task checkout before and after: empty status listing, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f both times (matches).
1. review-controls.tsx SelectToggle text forced to "Select": "enables Merge..." fails `expected 'Select' to be 'Selected'`.
2. Run-index alternative for Merge (`groups: [...selected].map(g => [...selectable].indexOf(g))`): "enables Merge..." and "drops a selected group..." fail on groups [0,2] / [0,1] vs [3,8] / [3,5]. Run-index groups in reveal-view.tsx `groupRuns` (run position as group): "Split taco sends the split op" fails on called-with group 0 vs 3 (other tests also failed because selection dropped).
3. reveal-view.tsx `sameRun` line 15 replaced with `if (a.rejected && b.rejected) return true;`: both rows of the new grouping table fail (`expected [] to have a length of 1`). Rejected alternative: rejected entries compared by group like others.
4. Wrapping HostControls in a `<fieldset disabled={busy}>` (HostControls moved into HostReview children): "keeps Next prompt enabled during a review request" fails (line 411). With `disabled={busy || error !== null}`: the network_error test fails at its Next prompt check (line 469).
5. Non-host branch filters rejected entries: the gating test fails at its player Rejected-heading check (line 320, no heading "Rejected"); also the player rows of the rejected tests.
6. Escape-unmount remove assertion and the existing mutations from the prior pass are unchanged by this rework.

## Doc claims
None added.

## Invariant check
Upheld: client still sends server group numbers and player ids unchanged, no comparison or normalization, no server-only import (import test passes).

## Unverified assumptions
None added.

## Out-of-scope findings
None.

Status: needs_review
