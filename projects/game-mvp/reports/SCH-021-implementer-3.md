# SCH-021 implementer report 3

Status: needs_review
Branch: sch-021-no-answer-counts-as-schooled, tip 28b8d5b216a5e387725084679cc8e9bdd76dd658
Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-021-no-answer-counts-as-schooled
Base: origin/main (23a8d51)

## Files touched
- src/lib/game/match.ts: `schooled` is `group === null || groupSizes[group] > 1`; the schooled-part filter adds `entry.answer !== null` so no-answer entries stay last.
- src/components/room/reveal-view.tsx: `sameRun` helper; neighbouring no-answer entries form one run, answered entries group by `group`.
- src/lib/game/types.ts: `RevealEntry.schooled` comment.
- src/lib/game/match.test.ts: updated no-answer row and ordering test; new "several players without answers" row.
- src/components/room/reveal-view.test.tsx: Eve fixture/expectation now schooled; `makeView` takes optional entries; new describe for no-answer grouping (one group for 2 neighbours, lone entry shows "Schooled!").
- src/lib/game/service.test.ts: Bob no-answer `toMatchObject` now `schooled: true`.

## Tests
`npm test`: 31 files, 735 passed, 58 skipped (pre-existing skips), 0 failed. No acceptance harness; no acceptance spec added.
Invariants encoded: no-answer is schooled with group null (lone and several); answered lone stays unschooled and 2+ stays schooled; no-answer sorts after schooled groups; no-answer neighbours render as one group, lone one shows schooled text; Taco/tacos together and Pizza/PIZZA apart (existing test).

## Pre-existing tests edited
- match.test.ts "a player without an answer" row: p2 schooled false -> true (ticket Scope: tests pinning old behavior).
- match.test.ts ordering test: `ada` schooled false -> true.
- reveal-view.test.tsx fixture Eve and the "renders entries in server order" row: schooled false -> true; fixture const renamed `defaultEntries` (to allow an entries parameter), assertions otherwise unchanged.
- service.test.ts close-on-deadline test: Bob `schooled: false` -> `true`.

## Doc claims
- types.ts `RevealEntry.schooled`: "True iff the answer is null, or another entry has the same group." True per match.ts computeReveal.
- reveal-view.tsx `groupRuns`: "Splits entries into runs of neighbours that share a server-assigned group, or that all have no answer, keeping the server's order." True per `sameRun`.
- README.md, AGENTS.md, src comments searched for the old rule: none other found. (grep "school" over src; remaining hits are layout.tsx product description, which is still true.)

## Mutation checks
Run in `mutate-SCH-021` scratch (provisioned with `npm ci`), reset with `git checkout -- src` and `git diff --exit-code` after each; scratch removed. tree-record.sh on the task checkout before the scratch and after removal: empty status listing, hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f both times (match).
1. match.ts `schooled` back to base `group !== null && groupSizes[group] > 1` (reproduces old behavior; the rejected alternative): failed "a player without an answer", "several players without answers", the ordering test, and the service.test.ts close-on-deadline tests.
2. match.ts schooled filter without `entry.answer !== null`: failed the same three match.test.ts cases (no-answer row sorts among schooled).
3. reveal-view.tsx `sameRun` returns false when either entry has no answer (base behavior, each no-answer its own run): failed "shows neighbouring no-answer entries as one group".
4. `sameRun` returns true when either has no answer (joins answered with no-answer): failed "renders entries in server order..." and the new grouping test.
5. `sameRun` answered branch `return true` (ignore `group`): failed "renders entries in server order, grouped..." (Pizza/PIZZA apart).
6. Schooled marker gated with `entry.group !== null`: failed "marks a lone no-answer entry as schooled" and the server-order test.

## Build, lint
codegen: none. `npm run build`: passes. `npm run lint && npm run typecheck`: zero issues. `git status` clean after commit.
`npm ci` needed to run outside the sandbox (npm cache is read-only inside it).

## Invariant check
No answer shown before reveal: unchanged. One matching function: client only reads server `answer`/`group`/`schooled`, no sameness computed. Room password and prompt hiding: untouched.

## Unverified assumptions added
None.

## Out-of-scope findings
- The M1 design doc (state dir) still states the old rule at `design/*.md` (RevealEntry.schooled, computeReveal Behavior, the no-answer edge-case row, the RevealView row, M1.5 test row); manager updates it, per the ticket.
- Fixtures in `src/lib/game/service.test.ts` `revealPhaseRoom` and room-screen tests hold stored `schooled: false` for no-answer entries; left per ticket.
