# Tech-lead report: SCH-082

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR
- https://github.com/NicholasKChoi/schools/pull/78, base main, new, head 64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07

### Merge risk
**medium** - changes the `RoomStore.addPlayer` contract (new required argument) and the Redis join script; backward-compatible for players and a revert undoes it.

### Review focus
- `src/lib/store/redis.ts:55-62` - Lua script reads the names-index holder and scans ARGV from index 6; wrong offset or nil holder handling would double-assign a live name or block the freed one - pinned by room-store.contract.ts "lets a new player take the nameKey of a removed player" and "gives the nameKey to the new player" (Redis run only with test URL/token set).
- `src/lib/store/memory.ts:108-112` - scan returns name_taken for any non-removed holder; a taken-over name must still block a third join - pinned by room-store.contract.ts "gives the nameKey to the new player, and keeps the removed record listed".

## Reviewed
origin/main...sch-082-free-removed-player-name (3 commits, 9 files, +178/-24). Stack check: single standalone task, only its own change. Invariants (room password gate, prompts hidden, one matching function) not touched.

## Notes
- The Redis Lua path is exercised in CI only when REDIS_TEST_URL/TOKEN are set; the PR carries a preview check for it.
- Redis keeps the stale removed record in the players hash; intended (seat and color slot stay used).

## Verdict
verdict: OPENED
pr: SCH-082 78 64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07 new
