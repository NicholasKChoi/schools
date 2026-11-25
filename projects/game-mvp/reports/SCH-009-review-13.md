# SCH-009 review (13)

- Branch: `sch-009-upstash-redis-store`, tip `45e9ea0be297f81a3aa64d74b472c83b73e96fc7`, base `origin/main`
- Mode: delta. This gate bounced the previous tip `3f7785a` (review 11). I checked only `git diff 3f7785a..HEAD` against the two Required fixes in review 11.
- Verdict: **APPROVE**

## Blocking findings

None.

## Required fixes from review 11

1. **Timeout test's code assertion had no recorded break (`redis.test.ts:173`).** Fixed. This fix needed only the mutation record, with no code change. Implementer report 12 records T1: the timer at `redis.ts:141` rejects with `GameError("internal", …)`. The test fails at `redis.test.ts:173:41` with `expected 'internal' to be 'store_unavailable'`. Report 12 also re-ran S3b, and it fails at the same assertion. Both breaks ran against tip 45e9ea0. The delta does not touch that test or `redis.ts`.
2. **Repeated created-room setup in three Redis-gated blocks.** Fixed. `createdRoom(overrides: Partial<RoomDoc> = {})` now sits inside the gated describe at `redis.test.ts:234-239`. It builds the store with `newStore()` and makes the doc with `makeDoc(newRoomId(), overrides)`. It asserts that `createRoom(doc, prompts)` returns `"ok"` and returns `{ store, roomId, doc }`. Its shape matches `room-store.contract.ts:74-79`. Three blocks use it:
   - the expiry row passes `{ expiresAt }` (`:269`);
   - the swap row uses the returned `doc` (`:285`);
   - the exact-text table calls it (`:295`).

   The behaviour of each row is unchanged. The old inline code was `makeDoc(roomId, { expiresAt })` and `makeDoc(roomId)` with the same `prompts`, and the helper builds the same thing. Report 12 re-recorded the breaks against the new line numbers, and each fails on its own assertion:
   - R5a-c fail at `:289`; R16 fails at `:288`;
   - R12a-g fail at `:281`; R15 fails at `:276`;
   - R14a fails at `:297`, and at `:298` for row `s`; R14b fails at `:297` for row `s`.

The delta touches only `src/lib/store/redis.test.ts` (10 lines added, 10 removed). No production code, docs, or other test file changed. Review 11 checked every other test in the branch under the full Bar, and none of them changed.

## Spec gaps

None.

## Acceptance criteria

Criteria 1-5 and 7-11 keep their verdicts from review 11, because the delta touches no code or test those criteria rely on. Criterion 6 now passes: the timeout test's code assertion has a recorded failing break (T1, and S3b re-run). Criterion 2's CI part is still **unverified**. No CI run exists yet, and merge needs the CI log showing the Redis suite run with zero tests skipped.

## Invariants touched

Only a test changed, so the verdicts from review 11 stand:
- **Room password gates the room:** holds.
- **Prompts stay hidden until played:** holds.
- **One server-side matching function:** holds.
- **No answer shown before the reveal:** not touched.

## Linter

I ran `npm run lint && npm run typecheck` in the review scratch at 45e9ea0: 0 issues. `npm test` reported 15 files, 391 passed and 58 skipped. The Redis-gated suite was skipped because no `REDIS_TEST_*` names were set.

## Bot reconciliation

Skipped: REPO.md has no `reviewBot` block.

## Non-blocking notes

These carry over from review 11, unchanged:
- `byJoinOrder` is copied from `memory.ts`.
- The server-only regexes are copied from `server-only-boundary.test.ts`.
- No test pins the KV-over-UPSTASH precedence when both pairs are set.
- The CI health check depends on the image.

## Coverage

- Reviewed: `git diff 3f7785a..HEAD` (`src/lib/store/redis.test.ts`), compared against `src/lib/store/room-store.contract.ts:74-79`, and the Mutation checks in implementer report 12.
- Not run: the Redis-gated rows against a live Redis, because the sandbox denies the Docker socket. The evidence is the implementer's local run (92 passed, 0 skipped) and the CI run still to come.
- UI inspection: did not run, because the diff has no UI.
