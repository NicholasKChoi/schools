# SCH-083: Document that a removed player's name can be reused

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: Room password gates the room; Prompts stay hidden until played; One server-side matching function
- **Unverified assumptions**: none
- **LOC estimate**: 0 business logic (one README section, about 10 lines of prose)
- **Depends on**: SCH-082
- **On merge**: none
- **Source**: BACKLOG item "Document that a removed player's name can be reused" (docs), follow-up of SCH-082

## Context

SCH-082 lets a new join take the name of a player the host removed, while the removed record stays stored. No doc states the rule, so a reader cannot tell that the name is free again, or that the removed record still takes a seat and a fish color slot.

## Scope

Docs only; no code changes. Edit `README.md` only: add a short section (suggested place: next to "Player name colors", whose fish-color rules it touches) on joining and removal. A search of `README.md`, the milestone designs under `$PROJECT_DIR/design/`, and the source comments found no statement of the removed-name rule, and none that SCH-082 makes untrue (README names "Remove" only in the accessible-label paragraph; `design/M5.md` says removed players keep their `PlayerRecord`, which stays true; the notice "You can join again with a new name." stays true). There is no `docs/` directory. Claims the section must make, each read against the code at the SCH-082 tip:

- After the host removes a player, a new join may use that player's name. Names are compared by `normalizeName` (`src/lib/game/schemas.ts`), so a differently cased or spaced variant counts as the same name. Code: `joinRoom` in `src/lib/game/service.ts` passes `removedIds(doc)` to `RoomStore.addPlayer` (`src/lib/store/types.ts`), whose doc comment states that a stored record whose id is in the removed list does not hold its `nameKey`; implemented in `src/lib/store/memory.ts` and `src/lib/store/redis.ts` (`ADD_PLAYER`).
- The new player is a new player (new id and token); the removed player's old token still gets `player_removed`.
- Once the name is taken over, it is held by the new player: a further join with it gets `name_taken`.
- Removed records stay in the store: a removed player still counts toward `MAX_PLAYERS` (`src/lib/game/limits.ts`; the room can report `room_full`) and toward the fish color slot count, so their slot is never reused (`nextFishColor` input in `joinRoom`).

Before writing, re-read the SCH-082 tip (or `origin/main` if it has merged) and keep only claims the code supports; the implementer states the doc's wording. Do not quote the numeric value of `MAX_PLAYERS`; name the constant.

**Out of scope:** any code or test change; changing the player cap or color rules; the removed-player notice wording.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `README.md` states that a removed player's name can be used by a new join, and that name matching ignores case and spacing as for any join (review checks against `joinRoom` and `normalizeName`).
- [ ] `README.md` states that the new join is a new player, that the removed player's old token is still refused, and that a second join with the taken-over name gets `name_taken`.
- [ ] `README.md` states that removed records stay stored and still count toward the player cap and the fish color slots, naming `MAX_PLAYERS` rather than a number.
- [ ] Every claim added matches the code on the SCH-082 branch tip or `origin/main` once SCH-082 has merged, and every code symbol it names exists there (review checks).
- [ ] No source file or test changes; no INVARIANTS.md regressions.

## Open questions

none
