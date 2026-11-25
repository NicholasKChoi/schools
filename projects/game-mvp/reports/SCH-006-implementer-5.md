# SCH-006 implementer report 5 (Rework 1)

- Ticket: SCH-006 (Rework 1, review report SCH-006-review-4.md)
- Branch: sch-006-roomstore-memory-store
- Tip: 44317efca95d9cb78a9ccfcf26ab96d85233f6d2 (previous tip e1820d94b025d7536b76e23a4eb81b60aa0b6e44)
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-006-roomstore-memory-store
- Base: origin/main

## Checkout
`checkout.sh task ... sch-006-roomstore-memory-store origin/main` printed `reused ... e1820d9`. The checkout held no
`origin/sch-006-roomstore-memory-store` ref before the call, so the own-commit check was skipped (common.md Skips); the
tip did not change either.

## Required fixes (both ticked in the ticket)
- [x] `expectRoomEmptyOnRecreate` now keeps `const doc = makeDoc(expiresAt)`, passes it to `createRoom`, and asserts
  `expect(await store.getRoom(roomId)).toEqual(doc)` right after the `"ok"` check.
- [x] The break was run and recorded (below).

## Files touched
- `src/lib/store/memory.test.ts`: the recreated-room `getRoom` check in `expectRoomEmptyOnRecreate` (+3/-1 lines).

## Tests
- `npx vitest run src/lib/store/memory.test.ts`: 56 passed.
- `npm test` (full suite): 6 files, 160 passed, 0 failed.
- Invariant encoded by the new assertion: after an expired room's id is recreated, the new doc is stored and readable
  (createRoom over an expired id actually writes).
- No acceptance spec added or edited. No pre-existing test edited outside this ticket's own file.

## Mutation check
Ran in scratch `mutate-SCH-006` (`checkout.sh scratch ... mutate-SCH-006 sch-006-roomstore-memory-store sch-006-roomstore-memory-store`),
with the modified `memory.test.ts` copied in and committed by explicit path. Provisioning: `npm ci` (no codegen, no
acceptanceSetup configured).

- Break: `src/lib/store/memory.ts:67` (`createRoom`), inserted before the `live` check:
  `const stale = rooms.get(doc.roomId); if (stale && now() > stale.expiresAt) return "ok";`
- Run against: `memory.test.ts` "createMemoryRoomStore expiry > drops every data kind of an expired room", via
  `expectRoomEmptyOnRecreate`.
- Failed on: `AssertionError: expected null to deeply equal { roomId: 'k3m7pq2xya', ... }` at
  `memory.test.ts:56:39`, the new `getRoom(roomId)).toEqual(doc)` assertion (1 failed, 55 passed).
- Reset: `git checkout -- src/lib/store/memory.ts` then `git diff --exit-code` clean.
- Scratch removed with `checkout.sh remove` (succeeded).
- `tree-record.sh` on the task checkout before: ` M src/lib/store/memory.test.ts`, `hash 775e7fce2bc31df7806fd0785390bf4dc0d94f2d`;
  after: identical listing and hash.

## Stages
- codegen: not configured.
- build (`npm run build`): pass.
- lint (`npm run lint && npm run typecheck`): pass, zero issues.
- unit (`npm test`): pass.
- `git diff --stat origin/main`: only the four ticket files under `src/lib/store/`; no tool-made stray changes.

## Doc claims
None added or changed.

## Invariant check
Unchanged by this pass (test-only edit): the store still holds hashes and decides no access; prompts are read back
only through `getPrompt(index)`; the store never compares or normalizes answer text.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Status
needs_review
