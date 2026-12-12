# SCH-082: Free a removed player's name for new joins

- **Type**: Bug
- **Component**: web-app
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: Room password gates the room; Prompts stay hidden until played; One server-side matching function
- **Unverified assumptions**: A Redis Lua script given a variable-length extra argument list reads the stored name-index owner and rewrites the index entry atomically with the join; unit tests cannot run it, and the Redis contract run in `src/lib/store/redis.test.ts` executes against a real instance only when the test URL and token env are set
- **LOC estimate**: 40 (`RoomStore.addPlayer` signature and doc in `types.ts`, `memory.ts` name check, `redis.ts` `ADD_PLAYER` script and call, one `joinRoom` call site)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG item "if someone joins a room but the host removes them, that name cannot be chosen by a new entry" (owner via session, 2026-12-11)

## Context

After the host removes a player, a new join with that player's name is rejected with `name_taken`, so the name is lost for the rest of the room. The cause is that `removePlayer` only appends the id to `RoomDoc.removedPlayerIds`; the removed `PlayerRecord` stays in the store (deliberately, so its fish color slot is not reused), and `RoomStore.addPlayer` checks `nameKey` uniqueness against every stored record, in `src/lib/store/memory.ts` (loop over `roomPlayers`) and in `src/lib/store/redis.ts` (`ADD_PLAYER`, `HEXISTS` on the names index), neither of which knows who is removed. The existing test in `src/lib/game/service.test.ts` ("keeps a removed player's name taken, and another name joins as a new player") pins the old behavior, and no gate caught it because it was written as intended; no doc states the rule. The store contract is implemented by both the memory and Redis stores, so the fix lands in both.

### Cause

Name uniqueness lives in the store, which holds records of removed players, while "removed" lives only in the `RoomDoc` the service loads. `joinRoom` in `src/lib/game/service.ts` already holds that doc but passes nothing about it to `addPlayer`.

Docs: none, `Document that a removed player's name can be reused`

## Scope

- `src/lib/store/types.ts`: `RoomStore.addPlayer` takes the ids of the room's removed players, and its doc comment states the new rule: a stored record whose id is in that list does not hold its `nameKey`. The check order (`room_full`, then `name_taken`, then `id_taken`) is unchanged, and the `room_full` count still counts removed records (their seats and color slots stay used; see Out of scope).
- `src/lib/store/memory.ts` `addPlayer`: the name check skips records of removed players.
- `src/lib/store/redis.ts` `ADD_PLAYER` and the `addPlayer` call: the script reads who holds the `nameKey` in the names index; when the holder is a removed id it does not return `name_taken` and the index entry is rewritten to the new player. Removed ids reach the script as extra arguments. Both stores implement the same contract, so both change.
- `src/lib/game/service.ts` `joinRoom`: pass `removedIds(doc)` (the doc it already loaded) to `addPlayer`. The `// Removed players' records stay in the store` comment stays true; keep it.
- A join that loaded the doc before a removal commits still gets `name_taken`; the retry then succeeds. No new locking.
- Tests (rule, examples marked): the store contract suite `src/lib/store/room-store.contract.ts` gets the new cases and every existing `addPlayer` call in tests (contract `add` helper, `memory.test.ts`, `redis.test.ts` including its stubbed-eval row table, `service.test.ts` store wrappers that forward `addPlayer`) is updated to the new signature. The test in `service.test.ts` that pins a removed player's name as taken is a test of the changed behavior and gets the new expected value (examples: that test, any e2e or API test asserting `name_taken` after a removal, found by search: none beyond it at the base).
- Docs and comments made untrue: search of `README.md`, `docs/`, the design docs, and source comments found none that state the removed-name rule. The removed-player notice "You can join again with a new name." (rendered by the room screen component, asserted in `e2e/look-copy.spec.ts` and `e2e/voice-pass.spec.ts`) stays true and is left alone.

**Out of scope:** the removed record still counting toward `MAX_PLAYERS` (`room_full`) and toward the fish color slot count (a design decision in M5); the removed-player notice wording; a removed player rejoining under their own old name beyond what the new rule gives any joiner; deleting removed records from the store.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Store contract (runs for the memory store, and for the Redis store whenever its contract run executes): after a record is stored with a `nameKey` and its id is passed as removed, `addPlayer` with a different player id and the same `nameKey` returns `ok`; at the base it returns `name_taken`.
- [ ] Store contract: with the same `nameKey` held by a record whose id is not in the removed list (while some other id is), `addPlayer` still returns `name_taken`; a test fails if the check skips every record or ignores the list.
- [ ] Store contract: after a removed holder's name is taken over by a new player, a third `addPlayer` with that `nameKey`, with the removed holder's id passed as removed, returns `name_taken` (the new holder owns the name, in both the memory scan and the Redis index), and `listPlayers` still returns the removed record. (rework 1)
- [ ] Store contract: the check order `room_full`, `name_taken`, `id_taken` still holds with removed ids passed, and `room_full` still counts the removed record.
- [ ] Service test: a player is removed by the host, then `joinRoom` with the same name (and a differently-cased or spaced variant that normalizes to it) succeeds as a new player with a new `playerId`; the removed player's old token still gets `player_removed`; the room view lists the new player and not the removed one. The test replacing "keeps a removed player's name taken" fails at the base.
- [ ] Service test: removing a player, then two joins with that name: the second gets `name_taken`.
- [ ] Every test that calls or wraps `addPlayer` compiles and passes against the new signature; the typecheck passes.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-11 (review)

Source: reports/SCH-082-review-4.md; passed tips: none; bounced tip: fffda7bbf7454d8f1fe55bdb7131491168f13607

### Required fixes

- [ ] src/lib/store/room-store.contract.ts:302 - pass the removed holder's id on the third add: `expect(await add(roomId, makePlayer("p3", { nameKey: "bob" }), 50, ["p1"])).toBe("name_taken");`. It fails when memory.ts:108-112 checks only the first stored holder of the nameKey, or when redis.ts:65 writes the names index with HSETNX (before the break: `name_taken`, after: `ok`). Record the claim row (the new holder owns the name) with this break and the failing line.
- [ ] src/lib/store/memory.test.ts:80 - fill the mutation-record rows for memory.test.ts:80, :110, :124 and redis.test.ts:284 with a break and that assertion's own failing `file:line` (for redis.test.ts:284, the break plus a note that its block is skipped without REDIS_TEST_URL/TOKEN), replacing "n/a".
