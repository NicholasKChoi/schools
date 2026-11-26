# SCH-026 implementer-9 (Rework 1)

- Ticket SCH-026, branch sch-026-remove-player-server, tip c85e6906dbfc83126344cd21093ff2b2121dd3b1 (was 3378c76), checkout /home/choin/git/schools/.claude/code-factory/worktrees/sch-026-remove-player-server.
- checkout.sh task: reused, exit 0. The checkout had no origin/<branch> ref, so no own-commit check applies; tip was unchanged by the call.

## Files touched (one commit, test-only)
- src/lib/game/service.test.ts: renamed the test at line 1653 to "gives stale_state after as many lost swaps as advance"; renamed the test at line 1555 to "returns without a swap for a repeat removal".
- src/app/api/rooms/api.test.ts: renamed the test at line 404 to "returns 200 with a view without the removed player".

No assertion changed in any test; only titles. No production code touched.

## Required-fixes checklist
- [x] service.test.ts:1653 rename (exact text from the ticket).
- [x] service.test.ts:1555 rename (exact text).
- [x] api.test.ts:404 rename (exact text).
- [x] schemas.test.ts "no player id" row: break run, it fails; row kept (see Mutation checks).

## Mutation checks
- Break: src/lib/game/schemas.ts:54 `playerId: z.string().regex(PLAYER_ID_PATTERN)` changed to `... .optional()`. Run against src/lib/game/schemas.test.ts, RemovePlayerRequestSchema "no player id" row `{}` expected rejected. Result: `× no player id` failed (1 failed, 68 passed; the other rows passed). The row is therefore live and is kept. Scratch file reset with `git checkout -- src/lib/game/schemas.ts` and `git diff --exit-code` clean.
- The three renames change titles only, so no new assertion or row was added or changed.
- Ran in the `mutate-026` scratch (created from the branch at c85e690), provisioned with `npm ci`; no codegen set. Scratch removed with `checkout.sh remove`.
- tree-record.sh on the task checkout before the scratch and after: both `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing; they match.

## Clean-before-handoff
- lint (`npm run lint`): zero issues. `npm run typecheck`: pass. `npm run build`: pass.
- `npm test`: 33 files passed; 869 passed, 58 skipped (927).
- git status clean after the commit; no codegen configured.

## Other
- Pre-existing tests edited: only the three titles above, as the Rework 1 checklist directs.
- Doc claims added: none. Pinned outputs: none. Not a Bug ticket. No acceptance spec added or edited.
- Invariant check: no production change, so all adjacent invariants are unchanged.
- Unverified assumptions added: none.
- Out-of-scope findings: none.

Status: needs_review
