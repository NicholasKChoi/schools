# SCH-023 implementer 14 (Rework 1)

Branch sch-023-fun-phrase-per-schooled-group, tip a18874f1fa5f57379c738f5630f0e17d80d24ed2 (was 6c84668), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-023-fun-phrase-per-schooled-group.

## Files touched
- src/lib/game/match.test.ts: replaced "differs between rooms and between rounds for some input" with a two-row `it.each` ("differs between %ss for the group phrase and for the no-answer phrase": room, round). Each row runs 20 values and asserts the schooled entry's phrase and the no-answer entry's phrase each take more than one value. Reason: the old test only compared the joined phrases, so a fixed room id or round at match.ts:95 (group pick) was masked by the still-varying no-answer pick at :104.
- Ticket Rework 1 checkboxes ticked. No source change.

## Tests
`npm test`: 33 files passed, 802 passed, 58 skipped. match.test.ts 36 passed, phrases.test.ts 16 passed.

## Mutation checks
All ran in the `mutate-sch-023` scratch (provisioned with `npm ci` via run.sh; the changed test file committed there), each break reset with `git checkout --` and `git diff --exit-code` clean. The scratch was removed. `tree-record.sh` on the task checkout before the edit gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status). After committing, it gave the identical output (empty status, same hash). The tracked diff was empty both times, since the edit is committed.

match.test.ts (the `phrase` describe):
- "is identical across calls": phrases.ts:55 changed to `list[Math.floor(Math.random() * list.length)]`. It failed with a toEqual mismatch of compute() vs compute().
- "differs between rooms ..." row room, group pick: match.ts:95 `input.roomId` changed to `"fixed-room"`. It failed with `expected 1 to be greater than 1`.
- Row round, group pick: match.ts:95 `input.roundIndex` changed to `0`. It failed with `expected 1 to be greater than 1`.
- Row room, no-answer pick: match.ts:104 `input.roomId` changed to `"fixed-room"`. It failed with `expected 1 to be greater than 1`.
- Row round, no-answer pick: match.ts:104 `input.roundIndex` changed to `0`. It failed with `expected 1 to be greater than 1`.
- The "differs" test was run against the pre-rewrite form as well: the :95 breaks did not fail it, so I rewrote it.

phrases.test.ts (the break's line number names the list: SCHOOLED_PHRASES entries are lines 4-15, REJECTED_PHRASES entries are lines 19-26):
- "rejects an empty list": phrases.ts:54 throw deleted. It failed.
- "has several entries, each non-blank and unique", per list:
  - SCHOOLED single entry (lines 5-15 deleted): failed.
  - SCHOOLED blank entry: failed.
  - SCHOOLED duplicate entry: failed.
  - REJECTED single entry (lines 20-26 deleted): failed.
  - REJECTED blank entry: failed.
  - REJECTED duplicate entry: failed.
- "has no entry containing %s", per list and row (an entry containing the leak string was added):
  - SCHOOLED with K2, Lhotse, and a:0: each failed its own row.
  - REJECTED with K2, Lhotse, and a:0: each failed its own row.
- The single-entry SCHOOLED break also fails the "depends on the room id", "round index", and "group" rows, as an extra effect.

## Clean
- lint and typecheck: clean.
- build: passed.
- codegen: not set.

## Doc claims, pinned outputs
- Doc claims: none added.
- Pinned outputs: none added.

## Status
needs_review
