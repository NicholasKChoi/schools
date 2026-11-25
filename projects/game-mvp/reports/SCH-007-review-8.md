# SCH-007 review (8)

- Branch: `sch-007-room-rules-auth-helpers`, tip `9aeabcc487c867332a1478050bb8c51782dbe633` (one commit, unchanged since review-6).
- Base: `origin/main` (93a2e02).
- Mode: delta check of a rework on a tip this gate bounced (review-6). Rework 1 asked only for mutation-record entries and changed no code, so this review checks that each Required fix landed and that nothing else changed.
- Scratch: `worktrees/review-sch-007-room-rules-auth-helpers`, created at 9aeabcc4.

## Verdict: APPROVE

## Required fixes check (review-6 finding 1)

- The tip is unchanged. In the scratch, `git log origin/main..HEAD` shows only `9aeabcc`. `git diff --stat origin/main...HEAD` shows the same 4 files and 854 insertions that review-6 reviewed. No test or production file changed, so no other test on the branch could have been weakened.
- Fix (a), break at `auth.ts:53`: landed. Implementer-7 row M1 changes `return false` to `throw new RangeError(...)`. I confirmed in the scratch that line 53 is the `expected === null || expected.length !== KEY_BYTES` guard.
  - Both verifyPassword rows fail with `promise rejected "RangeError: bad stored key" instead of resolving` at `auth.test.ts:187:47`. That is the `resolves.toBe(false)` assertion.
  - The two verifyToken rows pass, as expected.
  - Reset: `git checkout --`, then `git diff --exit-code`, which was clean.
- Fix (b), break at `auth.ts:95`: landed. Implementer-7 row M2 makes the same change. I confirmed in the scratch that line 95 is the `expected.length !== digest.length` guard.
  - Both verifyToken rows fail at `auth.test.ts:187:47` with `RangeError: bad token hash`.
  - The two verifyPassword rows pass, as expected.
  - Reset as above.
- Both failures come from line 187 itself. Line 188 (`not.toHaveBeenCalled`) is never reached, so the failure belongs to the assertion that had no break.
- Together with the earlier breaks A16, A17, K4, and K7 (implementer-5), which fail on line 188, every assertion of the four rows now has a failing break, recorded against the unchanged tip.
- Before and after the mutation scratch, `tree-record.sh` gave an empty listing and the identical hash `6d9b3f28...`, so the task checkout was untouched.

## Blocking findings

None.

## Spec gaps

None.

## Acceptance criteria

All criteria keep their review-6 verdicts, because the code and tests are byte-identical at 9aeabcc4.

1. Exports, shapes, typecheck, lint, build, `server-only`: **pass**.
2. `startRound` table: **pass**.
3. `markRevealed` and `endGame` table: **pass**.
4. `shouldCloseRound` boundaries: **pass**.
5. `buildRoomView` visibility: **pass**.
6. `buildRoomView` per-phase table: **pass**.
7. `hashPassword`/`verifyPassword`: **pass**.
8. `hashToken`/`verifyToken`/`newToken`: **pass**.
9. `newRoomId`/`newPlayerId`: **pass**.
10. `timingSafeEqual` partial mock: **pass**. The mutation-record gap is now closed (M1 and M2).
11. No INVARIANTS.md regressions: **pass**.

## Invariants touched

Unchanged from review-6, and all hold:

- Prompts stay hidden until played.
- Room password gates the room.
- No answer shown before the reveal.
- One server-side matching function.

## Bot reconciliation

`REPO.md` has no `reviewBot` block, so this section was skipped.

## Non-blocking notes

Review-6 notes 1-6 still stand, and none blocks. Note 3 (`viewer` is passed by reference, so a host `Session` could echo its token in the view) is for the service ticket to watch.

## Coverage

- Checked:
  - branch commit list and diff stat against `origin/main`
  - `auth.ts:40-98` and `auth.test.ts:160-190` at the tip
  - implementer-7's Required fixes and its Mutation checks table
- Not re-run: lint, typecheck, build, and tests. The tree is identical to the one review-6 ran them on.
- No UI changed, so no UI inspection was needed.
