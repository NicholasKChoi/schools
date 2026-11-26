# SCH-029 review (8)

- Branch: `sch-029-skip-prompt-end-game`, tip `2dd8d09cf6c6be0054f29393e251ffa05a5475cd`, base `origin/main`
- Mode: delta review after Rework 1. I was the gate that bounced tip `a79a615` (review-6). Delta: `a79a615..2dd8d09`, one commit that touches only `src/lib/game/service.test.ts` (10 lines added, 6 removed). I checked each Required fix, everything the delta touches, and the test changes across the branch.
- Verdict: **APPROVE**

## Blocking findings

None.

## Required fixes (Rework 1)

1. Re-check rows at `service.test.ts:2525-2543`: landed. `hook.before` now runs `between(r)` and then stores `mid = await snapshot(r)`. After `expectGameError`, the test asserts `expect(await snapshot(r)).toEqual(mid)`. `snapshot` (`:648`) captures the stored doc plus the reveal at the doc's round. `setupInterleaved` (`:1408`) clears `hook.before` before running it, so the hook's own `skip`/`end` swap is not intercepted again. `expect(hook.before).toBeNull()` proves the hook ran, so `mid` is set. If it were somehow undefined, the `toEqual` would fail rather than pass.
   - Mutation record (implementer-7): break v12 (the guard moved after the swap) in `skipPrompt` and in `endGameEarly`.
   - Each break fails the "already on the next round" row on the new assertion at `:2542`, version 4 vs 3. This matches the review-6 prediction: the break ends the room and bumps the version before it throws `stale_state`.
   - The "already ended" rows fail earlier, at `expectGameError`. Those rows were not changed in the delta, and the new assertion has its own failing break on the other two rows.
2. Rename at `:2262`: verbatim, `"starts the next round in one swap with the non-removed players, the drinks kept, and no reveal"`.
3. Rename at `:2393`: verbatim, `"closes the round, then ends with it discarded, keeping the drinks and storing no reveal"`.
4. `expectDiscardedViews` comment at `:2235`: verbatim, `"Every view of the ended room (host, and each player) keeps the discarded round with no answers and no reveal, and reads neither the answers nor the stored reveal, so no answer text can reach it."` All three facts survived: the host and each player; the discarded round kept with no answers and no reveal; neither the answers nor the stored reveal is read. I checked the comment against the function body: it loops over every viewer, asserts `reveal: null`, `answeredPlayerIds: []` and `myAnswer: null`, and checks that the `listAnswers` and `getReveal` counts do not change. It is now true for all four callers.

The delta touches nothing else. It changes no production code and no other test.

## Spec gaps

None.

## Acceptance criteria

The production code is unchanged since review-6, so every verdict from review-6 still holds. The only criterion that review-6 failed is now re-checked:

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1-10 | (as review-6) | pass | Unchanged code. The renames in criteria 1 and 5 now claim only what the tests assert. |
| 11 | Concurrency | pass | The re-check rows now assert "writes nothing more" (`:2542`), and v12 fails it. The SWAP_ATTEMPTS, lock-once and review-before/after rows are unchanged. |
| 12-19 | (as review-6) | pass | Unchanged code and tests. `vitest run` over `src/lib/game`, `src/app/api/rooms` and `src/lib/client`: 18 files, 861 passed. |

## Invariants touched

No production code changed. All four hold, as review-6 found:
- Room password gates the room
- No answer shown before the reveal
- Prompts stay hidden until played
- One server-side matching function

## Bot reconciliation

REPO.md has no `reviewBot` block. Skipped.

## Lint

`npm run lint && npm run typecheck`: clean.

## Non-blocking notes

The review-6 notes are unchanged, and none of them is addressed or affected by the delta:
- No break covers the retry line alone.
- "Never shows the reveal" is covered only indirectly in the skip race row.
- The `RoomDoc.review` doc names only `startRound`.
- The `skipRound` doc describes its caller.

## UI inspection

Not run: the delta and the branch change no UI that renders in a browser.

## Coverage

- Reviewed: the delta diff `a79a615..HEAD` (`service.test.ts` only), plus the helpers it relies on (`snapshot`, `setupInterleaved`) and the surrounding retry table.
- Whole-branch test diff: the only test change since review-6 is this delta, so no test outside the delta was weakened or deleted.
- Ran `npm ci`, lint, typecheck and targeted vitest. I ran no mutations, as the gate requires.
- No `LSP` tool was available. There is no REVIEW.md, LESSONS.md has no entries, and the exemplars list is empty.
