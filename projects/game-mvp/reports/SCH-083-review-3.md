# SCH-083 review 3

Tip reviewed: c2b416dca95edb1e6dea7d3ff0a108cffb66b12e (base origin/main, which holds SCH-082). Docs ticket: the diff is README.md only (+17 lines).

## Blocking findings

None.

## Acceptance criteria

1. Removed name reusable, case/spacing ignored: pass. `joinRoom` passes `removedIds(doc)` to `addPlayer` (service.ts:194); `types.ts:35` says a removed record does not hold its `nameKey`; `foldName` (schemas.ts:132-134) trims, collapses whitespace, NFKC, lowercases; `normalizeName` calls it.
2. New player, old token refused, second join gets `name_taken`: pass. New `newPlayerId()` and `newToken()` per join (service.ts:176,182); `player_removed` at service.ts:119-120; `name_taken` mapping at service.ts:197-198.
3. Removed records stay and count toward cap and color slots, names `MAX_PLAYERS`, no number: pass. `types.ts:35-36` ("still counts toward maxPlayers"); `limits.ts:2`; `room_full` at service.ts:200-201; `nextFishColor(listPlayers().length)` at service.ts:179 with the comment on line 178. The README quotes no number.
4. Claims match code on main, named symbols exist: pass. Every symbol was checked: `joinRoom`, `normalizeName`, `removedIds`, `RoomStore.addPlayer`, `nameKey`, `MAX_PLAYERS`, `nextFishColor`, and the error codes.
5. No source or test changes: pass (`git diff --stat` shows README.md only). The invariants listed (room password, hidden prompts, one matching function) are not touched by a docs-only change.

## Docs claims check

Each sentence in the implementer's Doc claims list was read against the cited code and holds. The docs report omits nothing the diff adds. Section placement follows the ticket's suggestion (after "Player name colors"). The README has no shipped-artifact hygiene problems (no ticket ids or process history).

## Linter / bot

Lint: not run. It does not check Markdown and the diff has no code. No `reviewBot` handling was needed for a README-only diff.

## Non-blocking notes

None.

## Coverage

Reviewed README.md diff and the code it cites (service.ts, schemas.ts, limits.ts, store/types.ts, memory.ts listPlayers). I did not read redis.ts. Scratch removed. No UI inspection (no UI change).

## Verdict
verdict: APPROVE
tip: c2b416dca95edb1e6dea7d3ff0a108cffb66b12e
