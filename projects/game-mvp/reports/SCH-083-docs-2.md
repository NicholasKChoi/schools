# SCH-083 docs report

- Ticket: SCH-083
- Branch: sch-083-document-removed-player-name-reuse (from origin/main, which holds SCH-082)
- Tip: c2b416dca95edb1e6dea7d3ff0a108cffb66b12e
- Checkout: /home/choin/git/schools/.claude/code-factory/worktrees/sch-083-document-removed-player-name-reuse

## Docs touched

- `README.md`: new section "Joining after a removal", placed after "Player name colors".

## Doc claims

- "a new join may use that player's name" / "does not hold its `nameKey`": `src/lib/store/types.ts:addPlayer` doc comment (a record whose id is in `removedIds` does not hold its `nameKey`); `joinRoom` passes `removedIds(doc)` at `service.ts` (the `addPlayer` call).
- "compares names by `nameKey` from `normalizeName` ... differs only in case or spacing": `schemas.ts:foldName` (trim, collapse whitespace, NFKC, lowercase), `normalizeName` calls it.
- "new player with its own id and token": `joinRoom` builds a record with `newPlayerId()` and `newToken()`.
- "old token still gets `player_removed`": `service.ts` auth check (`removedIds(doc).includes(player.playerId)` throws `player_removed`).
- "a further join with it gets `name_taken`": `joinRoom` maps the `name_taken` result to `GameError("name_taken")`; the new record holds its `nameKey` since its id is not removed.
- "A removed player still counts toward `MAX_PLAYERS` ... `room_full`": `addPlayer` doc comment ("still counts toward `maxPlayers`"); `limits.ts:MAX_PLAYERS`; `joinRoom` maps `room_full`. No number quoted.
- "still counts in the `nextFishColor` input ... slot is never reused": `joinRoom` passes `listPlayers(roomId).length` to `nextFishColor`, with the comment "Removed players' records stay in the store, so their slots are never reused."

## Removed claims

None.

## CONTEXT.md Design docs rows

None.

## Checks

- Lint/codegen: not run. `commands.lint` is eslint and typecheck, which do not check Markdown, and `commands.codegen` is empty.
- Links: the section adds no links; only code-path mentions.
- Only `README.md` changed; no source or test changes.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: c2b416dca95edb1e6dea7d3ff0a108cffb66b12e
