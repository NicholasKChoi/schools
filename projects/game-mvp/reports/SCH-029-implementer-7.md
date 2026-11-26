# SCH-029 implementer (7): Rework 1

- Ticket: SCH-029 (rework pass, Rework 1 Required fixes only)
- Branch: `sch-029-skip-prompt-end-game`, base `origin/main`
- Tip: `2dd8d09cf6c6be0054f29393e251ffa05a5475cd` (previous tip a79a615b)
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-029-skip-prompt-end-game`
- Own-commit check: skipped. The checkout had no `origin/sch-029-skip-prompt-end-game` ref before the call. `checkout.sh task` reused it at a79a615b with the tip unchanged.

## Files touched

- `src/lib/game/service.test.ts`: the re-check table now snapshots the room after `between` runs and asserts the snapshot is unchanged after the op. Two tests renamed. The `expectDiscardedViews` doc comment corrected.

No production code changed.

## Required fixes (all ticked in the ticket)

1. "skip and end swap retries" table ("re-checks the guard after a lost swap: %s gives stale_state and writes nothing more"): `hook.before` now runs `between(r)` and then stores `mid = await snapshot(r)`. After `expectGameError`, the test asserts `expect(await snapshot(r)).toEqual(mid)`. The assertion applies to all four rows. The two "already on the next round" rows are the ones break v12 fails on it (see Mutation checks).
2. Renamed to `"starts the next round in one swap with the non-removed players, the drinks kept, and no reveal"`.
3. Renamed to `"closes the round, then ends with it discarded, keeping the drinks and storing no reveal"`.
4. The first sentence of the `expectDiscardedViews` comment is now the review's exact text: "Every view of the ended room (host, and each player) keeps the discarded round with no answers and no reveal, and reads neither the answers nor the stored reveal, so no answer text can reach it."

## Tests

- Targeted vitest run over the changed and adjacent tests: 16 passed.
- `npm test` (full suite): 34 files, 1125 passed, 58 skipped, 0 failed.
- Invariant encoded by the new assertion: once a swap is lost and the guard no longer holds, skip and end write nothing more.

## Pre-existing tests edited

All edits are in tests this ticket added on the same branch, as Rework 1 requires. No test from `origin/main` was edited.

## Doc claims

- "Every view of the ended room (host, and each player) keeps the discarded round with no answers and no reveal, and reads neither the answers nor the stored reveal, so no answer text can reach it."
  - Basis: `service.test.ts:expectDiscardedViews`. It loops over host, Ann, Bob and Cy, and asserts `reveal: null`, `answeredPlayerIds: []` and `myAnswer: null`. It also asserts that the `listAnswers` and `getReveal` call counts do not change.

## Mutation checks

All breaks ran in the `mutate-SCH-029` scratch, created with `checkout.sh scratch ... mutate-SCH-029 sch-029-skip-prompt-end-game sch-029-skip-prompt-end-game`. The modified test file was copied in and committed there. Provisioning: `npm ci --no-audit --no-fund`. The repo has no codegen or acceptanceSetup.

- **v12 (skip)**: in `src/lib/game/service.ts`, the `skipPrompt` guard (`if (doc.phase !== "answering" || doc.round?.index !== req.roundIndex) throw staleState();`, about line 553) was moved from the top of the attempt loop into the swap-success branch, ahead of `return buildView(...)`.
  - Row "skip, the room already on the next round" failed on the new assertion at `service.test.ts:2542`: `expected { doc: { version: 4, ... } } to deeply equal { doc: { version: 3, ... } }`. The room was ended and swapped before the stale throw.
  - Row "skip, the room already ended" failed earlier, at `expectGameError`, because `skipRound` throws a plain Error.
  - The scratch was reset with `git checkout -- src/lib/game/service.ts`, and `git diff --exit-code` was clean.
- **v12 (end)**: in `src/lib/game/service.ts`, the `endGameEarly` guard (`if (!matchesFrom(req.from, doc)) throw staleState();`, about line 590) was moved into the swap-success branch in the same way.
  - Row "end, the room already on the next round" failed on the new assertion at `service.test.ts:2542`: version 4 vs 3.
  - Row "end, the room already ended" failed at `expectGameError` (plain Error from `endEarly`).
  - The scratch was reset and `git diff --exit-code` was clean.
- Matching items to breaks:
  - The new `toEqual(mid)` assertion is failed on its own check by both breaks above.
  - The two "already ended" rows keep their earlier record. Under v12 they fail on `expectGameError`, not on the new assertion.
  - The renames and the comment change are text only and have no break.
- `tree-record.sh` on the task checkout, before creating the scratch and after removing it: ` M src/lib/game/service.test.ts`, hash `bd18a14e6db5f71a04eac837edec95c065caa654`. The two records are identical.
- The scratch was removed with `checkout.sh remove`, which succeeded.

## Codegen, build, lint

- codegen: not set in REPO.md.
- `npm run build`: succeeded.
- `npm run lint && npm run typecheck`: clean.
- `git diff --stat origin/main`: shows only the 12 ticket files. No stray tool changes.

## Invariant check

No production code changed, so the invariants stay as review-6 found them:
- Room password gates the room: upheld.
- No answer shown before the reveal: upheld.
- Prompts stay hidden until played: upheld.
- One server-side matching function: upheld.

## Unverified assumptions added

None.

## Out-of-scope findings

None new. The review-6 non-blocking notes still stand and were left untouched.

## Status

`needs_review`
