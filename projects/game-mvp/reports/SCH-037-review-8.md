# SCH-037 review 8

- Branch: `sch-037-remove-player-never-lands-on-a-due-round`, tip `6b14313`, base `origin/main` 9a0bb4c (the merge-base). This is a full first review, not delta mode.
- Scratch: `review-sch-037-remove-player-never-lands-on-a-due-round`. I ran `npm ci` there.
- Verdict: **REQUEST CHANGES** (one blocking `test` finding)

## Blocking findings

1. `src/lib/game/service.test.ts:1739-1749` - test - The test "finalizes a round that turned due during a lost swap before retrying the removal" never checks that the round is not due when the removal starts.
   - **What.** The test's name and criterion 4 say the round is not due at the removal's first due check and only turns due inside the hook. No assertion checks that starting state.
   - **Why it matters.** The test depends on the setup data. Ann alone has answered, and the clock (about T0+40 ms) is below `deadline + ROUND_GRACE_MS`. Suppose a data or tuning change makes the round already due at the call: a shorter timer, the clock moved, or another stored answer. Then the up-front finalize wins, Cy's and Bob's removals both land on the `revealed` doc, and every assertion at 1751-1754 still passes.
   - I traced this against the base `removePlayer` (finalize once before the loop). With the round already due, the base passes this test too. So the test would silently stop covering the retry path it exists for, which breaks common.md Tests: "a test whose meaning depends on the data first asserts that condition".
   - **Direction.** After `await storeAnswer(r, playerId(r.ann), "Utah");` (line 1743) and before `hook.before = ...`, add:
     ```ts
     expect((await view(r, r.host)).phase).toBe("answering");
     ```
     This is the same pattern as `removePlayer while answering` at service.test.ts:1483. `getRoomView` finalizes a due round, so `"answering"` here proves the round is not due at the call. The hook is still null at that point, so the view's path consumes nothing.
   - **What it fails on.**
     - Production: service.ts:291, `return shouldCloseRound(...)` changed to `return true`. The view then finalizes, and the phase goes from `"answering"` to `"revealed"`.
     - Data: moving `pastGrace(r)` above the hook. The phase is `"answering"` before and `"revealed"` after.
   - Record a failing break for the new assertion in the mutation record.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

1. **Pass.** Regression test, finalize loses the first `SWAP_ATTEMPTS` swaps, no winning swap writes `answering` with Bob removed, rejection allowed only as `stale_state`.
   - Covered by T1 (service.test.ts:1713). `arm(3)` loses the finalize's 3 swaps.
   - Fails at base on line 1721: the base's 4th swap writes the removal onto the due `answering` doc (implementer report, "Bug regression at base"; M1).
   - On the branch, the second attempt finalizes and then removes on `revealed`.
2. **Pass.** After a later request, the reveal has Bob's no-answer entry, and a repeat removal leaves `removedPlayerIds: [bob]` on `revealed`.
   - Covered by T1 lines 1722-1725 (breaks M7 and M8).
   - At base the T1 reveal assertion would still pass, because the finalize's lost swaps already stored the reveal with Bob in it. The "id dropped before the reveal" failure is caught by T3 (line 1753; at base no reveal is stored) and by the existing "round already due" rows.
3. **Pass.** Every swap lost gives `stale_state` and no removal write.
   - Covered by T2 (1728).
   - I accept the implementer's reading. With every swap lost, a check on the stored doc cannot fail. Checking every doc offered to `swapRoom` is strictly stronger: it fails at base (M1) and under M2.
   - `offered.length > 0` guards against a no-swap implementation (M6).
4. **Fail (test).** Retry path: the round turns due during a lost swap, and the retry finalizes before any removal swap.
   - The behaviour is correct and T3 fails at base at line 1753.
   - The "not due at the first due check" precondition is not asserted (blocking finding 1).
5. **Pass.** The "removePlayer while answering" tests are unchanged, and `npx vitest run src/lib/game/service.test.ts` gives 218 passed in the scratch.
6. **Pass.** The diff only adds tests; no pre-existing assertion is edited. The "as many lost swaps as advance" test (revealed room) still passes, since `finalizeRound` and `roundIsDue` return without a swap on `revealed`.
7. **Pass.** See Invariants below.

## Invariants touched

| Invariant | Holds? | Why |
|---|---|---|
| Room password gates the room | Holds | `authenticate` and the host-role check still run before the loop (service.ts:508-511). |
| One server-side matching function | Holds | The reveal is still built only by `storeReveal` through `computeReveal`. |
| Prompts stay hidden until played | Holds | Views still go through `buildView`, and there is no new payload. |
| No answer shown before the reveal | Not touched | Paths are `src/app/**` and `src/components/**`. |

## Contract and correctness

- **Data path.** Each attempt runs `finalizeRound` on the doc it holds (`room.doc` first, then the `loadRoom` doc after a lost removal swap). It then re-checks `roundIsDue` and `continue`s without a removal swap while the round is still due.
  - When `finalizeRound` gives up, it returns the doc reloaded after its last lost swap (service.ts:343), so `continue` retries on a fresh doc.
  - When attempts run out, the loop falls through to `throw staleState()` (535), which writes no removal.
  - This matches the ticket's Scope and diagram.
- **Guards.** Order is unchanged: ended, then not found, then already removed. A repeat removal still returns without a swap, and the guards are re-checked on every attempt.
- **Fix location.** The fix is in `removePlayer`, the cause the ticket's Context names.
- **Comments.** The comment at service.ts:515-516 holds.
  - "a round found due must close with this player still in it": no removal swap is offered while `roundIsDue` is true.
  - "A round that turns due without a version bump after this check is not caught by the swap": `swapRoom` compares only the version, and `submitAnswer` writes through `store.submitAnswer` without a bump.
  - It does not claim the residual window is covered.
- **Test helper doc comments.** Both hold.
  - `setupLosingLogged`: `arm` sets `left` and clears both logs.
  - `dueWithBobUnanswered`: Ann's answer is stored, `pastGrace` puts the clock at `deadline + ROUND_GRACE_MS`, and `shouldCloseRound` uses `>=`, so the round is due.
- **Other callers.** `advanceRoom`, `reviewRound`, `skipPrompt` and `endGameEarly` are unchanged, as Scope requires.
- **Scope.** No constants invented, and nothing out of scope is implemented.
- **Bug regression record.** Present: base 9a0bb4c, all three new tests fail on the assertions that name the bug (1721, 1736, 1753), and M1 replays the base on the final test file.
- **Mutation record coverage.** Every item has a failing break in implementer-7:
  - T1: conditional `stale_state` (M3), won-docs check (M1, M2), reveal entry (M7), repeat-removal doc (M8).
  - Helper round-players assertion: M10.
  - T2: instance (M4), code (M3, M5), `offered.length` (M6), offered-docs check (M1, M2).
  - T3: hook consumed (M9), doc (M1), reveal entry (M7).
- **Commit message.** No ticket ids, factory pointers or process history.

## Lint

`npm run lint && npm run typecheck` in the scratch: 0 issues.

## Bot reconciliation

There is no `reviewBot` block in REPO.md, so this section was skipped.

## Conventions

- New tests reuse the exemplar helpers: `setup`, `roundRoom`, `storeAnswer`, `pastGrace`, `snapshot`, `setupInterleaved`, `expectGameError`.
- The three new tests differ in setup and assertions, so a table would not fit.
- `entryOf` matches the inline `find` at service.test.ts:1552.
- No departures I would block on.

## Non-blocking notes

- **Mutation record timing.** M3, M4 and M5 were recorded before `arm` was changed to clear the logs. That change touches only the `offered` and `won` arrays, which the `stale_state` and instance assertions do not read, so I accept those breaks. Since the test file changes again for finding 1, re-run M3-M5 on the final file and record them with the new break.
- **T1 hardcodes the loss count.** `arm(3)` silently equals `SWAP_ATTEMPTS` (not exported). If the constant grows, the finalize wins on its own attempt and T1 no longer exercises the give-up path; it would still pass at base. The advance test at service.test.ts:1296 pins 3 and would flag the change, but not T1. Consider deriving the count the way service.test.ts:1656-1672 derives the advance swap count.
- **Extra store read.** On an `answering` doc each attempt now reads `listAnsweredIds` twice: once inside `finalizeRound` and once in the follow-up `roundIsDue`. Avoiding it would need `finalizeRound` to report whether it gave up, a shape change for its other callers. Acceptable as is.
- **Error code change.** On a due round where every finalize swap is lost, a removal of an unknown id now gives `stale_state` (retryable) rather than `player_not_found`, because the due check runs before the guards. This follows the ticket's diagram (DueCheck before Guards) and is harmless.
- **Helper overlap.** `setupLosingLogged` overlaps `setupLosing` in `advanceRoom swap retries` (service.test.ts:1266). That one is scoped to its own describe and cannot log, so a second helper is reasonable.

## Coverage

- **Files reviewed:** `src/lib/game/service.ts` (all of `removePlayer`, `finalizeRound`, `roundIsDue`, `storeReveal`, and the other host actions), `src/lib/game/service.test.ts` (the new tests plus the `removePlayer` describes at 1400-1801), `src/lib/game/rules.ts` (`removeFromRoom`, `shouldCloseRound`), and `src/lib/store/memory.ts` (`putReveal`).
- **Rules applied:** INVARIANTS.md, spec-checklist.md, CONTEXT.md, PROJECT.md, AGENTS.md (styleSources), and the `service.test.ts` exemplar.
- **Absent:** REVIEW.md, and LESSONS.md entries (the file is empty).
- **REPO.md Review checklist:**
  - "Every diff": no Next.js API use and no `"use client"` files in the diff.
  - "Shared code": the `next.config.ts` item does not apply.
  - "App UI": no `src/app/**` paths.
- **Not run:** UI inspection (no UI change) and acceptance tests (no harness; review does not run them). The unit run of `service.test.ts` was a read-only confirmation.
