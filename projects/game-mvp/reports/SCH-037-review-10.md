# SCH-037 review 10

- Branch: `sch-037-remove-player-never-lands-on-a-due-round`, tip `bc68999`, base `origin/main` merge-base 9a0bb4c.
- Mode: re-review after Rework 1. This gate bounced tip 6b14313 (review 8). I checked the delta `6b14313..bc68999`, then went back over the whole branch diff.
- Scratch: `review-sch-037-remove-player-never-lands-on-a-due-round`. I ran `npm ci` there.
- Verdict: **APPROVE**

## Required fixes (Rework 1)

1. **Landed verbatim.** The assertion `expect((await view(r, r.host)).phase).toBe("answering");` is at `src/lib/game/service.test.ts:1744`.
   - It sits after `await storeAnswer(r, playerId(r.ann), "Utah");` and before `hook.before = ...`, as directed.
   - `hook.before` is still null when `view` runs. A round that is not due offers no swap, so the view consumes nothing from the interleaving.
2. **Landed.** implementer-9 records two failing breaks for the new assertion:
   - MA, a production break: `roundIsDue` at service.ts:291 changed to `return true || ...`. With it, `getRoomView` finalizes the round and the test fails at 1744 with 'revealed' vs 'answering'.
   - MB, a data break: `pastGrace` moved above the assertion. The test fails the same way.
   - I read `roundIsDue` at service.ts:280-292 and both breaks are plausible.
   - M3-M5 were re-run on the final test file, as review 8's note asked.
3. **Nothing else changed.** The delta is one added line in `service.test.ts` (`git diff 6b14313..HEAD --stat`: 1 file, 1 insertion). The commit message has no ticket ids, factory pointers or process history.

## Blocking findings

None.

## Spec gaps (NEEDS_SPEC)

None.

## Acceptance criteria

The ticket has no criteria tagged `(rework N)` or `(respec N)`. I re-checked them all against the whole diff.

| # | Verdict | Evidence |
|---|---|---|
| 1 | Pass | T1, service.test.ts:1713. Unchanged since review 8. |
| 2 | Pass | T1 reveal entry and repeat-removal assertions, and T3. Unchanged since review 8. |
| 3 | Pass | T2, service.test.ts:1728. Unchanged since review 8. |
| 4 | Pass | T3, service.test.ts:1738. Line 1744 now asserts that the round is not due before the hook. The retry path is the only one this test can exercise. |
| 5 | Pass | `npx vitest run src/lib/game/service.test.ts` in the scratch: 218 passed. |
| 6 | Pass | No pre-existing test assertion is edited; the test changed in the delta was added on this branch. |
| 7 | Pass | Invariants hold (table below). |

## Invariants touched

Production code is unchanged since review 8 (`service.ts` is not in the delta), so review 8's conclusions stand.

| Invariant | Holds? |
|---|---|
| Room password gates the room | Holds |
| One server-side matching function | Holds |
| Prompts stay hidden until played | Holds |
| No answer shown before the reveal | Not touched |

## Whole-diff recheck

- **service.ts.** The per-attempt flow is unchanged: `finalizeRound`, then `roundIsDue` (on `continue`), then the guards, then the removal swap, ending in `throw staleState()`. Both lines of the added comment still match the code.
- **The three new tests.** Each assertion has a failing break across implementer-7 and implementer-9. I checked the test files across the whole branch: only these additions, and nothing deleted or weakened.

## Lint

`npm run lint && npm run typecheck` in the scratch: 0 issues.

## Bot reconciliation

REPO.md has no `reviewBot` block, so I skipped this section.

## Non-blocking notes

Review 8's notes still apply and none of them block:

- T1 hardcodes `arm(3)` to match `SWAP_ATTEMPTS`.
- Each attempt on an `answering` doc reads `listAnsweredIds` twice.
- On a due round where every finalize swap is lost, an unknown id now gets `stale_state` instead of `player_not_found`.

## Coverage

- **Files reviewed:**
  - `src/lib/game/service.test.ts`: the delta, plus all three new tests.
  - `src/lib/game/service.ts`: `removePlayer` and `roundIsDue`.
- **Absent:** REVIEW.md, and any LESSONS.md entries.
- **Not run:**
  - UI inspection: the diff changes no UI.
  - Acceptance tests: review does not run them.
