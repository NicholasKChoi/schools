# SCH-082 implementer report 5 (rework 1)

- Ticket: SCH-082; branch sch-082-free-removed-player-name; tip 308b847b81302370eca53acf459dc1c076ae8720 (on top of fffda7bb)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-082-free-removed-player-name
- checkout.sh task: reused; the checkout had no `origin/<branch>` ref, so no own-commit check applies.

## Files touched
- src/lib/store/room-store.contract.ts:302: the third `add` in "gives the nameKey to the new player, and keeps the removed record listed" now passes `50, ["p1"]` and expects `name_taken`. Test-only; no production change.

## Rework checklist
- [x] contract:302 pass the removed holder's id on the third add.
- [x] mutation rows for memory.test.ts:80, :110, :124 and redis.test.ts:284 (below).

## Tests
`npm test`: 66 files, 2116 passed, 68 skipped (Redis suites, environmental: REDIS_TEST_URL/TOKEN not set). Lint 0, typecheck 0.
No pre-existing test edited this pass. No acceptance spec added or edited. Doc claims: none added or changed.

## Mutation checks
`mutation-items.sh` at tip fffda7bb: `at fffda7bbf7454d8f1fe55bdb7131491168f13607 57cf9dd208b74ed4`. The only change this pass is in `room-store.contract.ts`, which the script does not list; the service.test.ts and redis.test.ts items are unchanged, so the earlier table (implementer-3) stands for them.

Ran in scratch `mutate-082` (contract file copied in and committed; `npm ci` via run.sh). `tree-record.sh` of the task checkout before and after: ` M src/lib/store/room-store.contract.ts`, `hash 22055206688bedf5bc53650b2ad09bd9fb374325` both times, match. Scratch removed.

| item | break | failing line |
|---|---|---|
| claim row, contract:296 "the new holder owns the name" (third add after takeover returns `name_taken`) | memory.ts:108-112 rewritten to check only the first stored holder of the nameKey (`find` first record with the key; `name_taken` only if it is not removed). The Redis equivalent is `HSETNX` at redis.ts:65 instead of rewriting the index, not runnable here. Before the fix the third add returned `name_taken` under this break; after, it returns `ok`. | room-store.contract.ts:302 (the only failure: 1 failed, 60 passed) |
| memory.test.ts:80 (`addPlayer` returns `ok` on a live room) | memory.ts:107 `roomPlayers.size >= maxPlayers` changed to `>= 0` (returns `room_full`) | memory.test.ts:80 |
| memory.test.ts:110 (both rows: never created, expired) | memory.ts:105 `if (!live(roomId)) return "ok"` changed to `return "room_full"` | memory.test.ts:110 (both rows fail) |
| memory.test.ts:124 (`addPlayer` returns `ok`, expiresAt ignored) | same `>= 0` break as :80 | memory.test.ts:124 |
| redis.test.ts:284 (`addPlayer` returns `ok` in the real-Redis "gives every key an expiry" test) | redis.ts `ADD_PLAYER` would return `name_taken` for an empty room (not run: the block is `describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)` and those env vars are unset here) | redis.test.ts:284 (reasoned, skipped here; CI runs it) |

## Codegen, build, lint
codegen not set. Build ran in the previous pass (no production change since). lint and typecheck: 0 issues.

## Invariant check
No production code changed; invariants as in report 3.

## Unverified assumptions
No additions; the Lua extra-ARGV assumption is already on the ticket.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 308b847b81302370eca53acf459dc1c076ae8720
