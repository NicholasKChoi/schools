# SCH-082 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-082-free-removed-player-name.md

## Summary

"Free a removed player's name for new joins": Bug, web-app, standalone, medium, Risk standard, about 40 lines of business logic, Depends on none (all graph rows integrated; lint with --graph is clean, no sibling-overlap warning).

Cause confirmed in code. `removePlayer` (`src/lib/game/service.ts`) only appends the id to `RoomDoc.removedPlayerIds`, so the removed `PlayerRecord` stays in the store. `RoomStore.addPlayer` checks `nameKey` uniqueness against every stored record, in `memory.ts` (scan of the room's players) and `redis.ts` (`ADD_PLAYER`, `HEXISTS` on the names index). The store cannot see who is removed, and `joinRoom` does not tell it. The fix is in the store contract, which both memory and Redis implement, so Scope names both. `addPlayer` gets the removed ids, `joinRoom` passes `removedIds(doc)`, and a removed holder's name no longer blocks a join. The new player then owns the name, which in Redis means rewriting the names index entry.

The base pins the old behavior on purpose: `service.test.ts` "keeps a removed player's name taken, and another name joins as a new player". Scope has that test take the new expected value. Criteria cover store contract cases (the memory store always, the Redis store when its contract run executes), service-level cases and the signature change. No acceptance spec is needed.

Explicitly out of scope, flagged for the owner:
- Removed records still count toward `MAX_PLAYERS` (`room_full`) and the fish-color slot count. The slot rule is an M5 decision. If the owner wants seats freed too, that is a separate item.
- The removed-player notice "You can join again with a new name." stays true, so it is untouched. `e2e/look-copy.spec.ts` and `e2e/voice-pass.spec.ts` assert it.

Diagrams: none (single component, no core loop change). Open questions: none. Overlap with existing tickets: none. Lint: clean (exit 0). Invariants listed: Room password gates the room; Prompts stay hidden until played; One server-side matching function. No scratch checkout was made.

## Proposed docs item

Title: `Document that a removed player's name can be reused`
- Code: `src/lib/game/service.ts` `joinRoom` and `removePlayer`, and `src/lib/store/types.ts` `RoomStore.addPlayer`.
- Claim the doc must add: after the host removes a player, that name is free for a new join. Removed records stay stored and still count toward the room's player cap and fish colors.
- The ticket's `Docs:` line is `none`, because no README, docs, or design text states the rule.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-082-free-removed-player-name.md
risk: standard
questions: 0
