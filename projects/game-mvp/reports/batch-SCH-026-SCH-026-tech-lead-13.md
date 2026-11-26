# Tech-lead report: batch SCH-026-SCH-026

## Decision

PASS: no blockers and no untested hotspots. I pushed the branch and opened a stacked draft PR.

## PRs (bottom to top)

- SCH-026: https://github.com/NicholasKChoi/schools/pull/24 (#24)
  - Base: main
  - Kind: new
  - Head pushed: 3bfccff35a6db70d0c10948084f2ee1a0c24d67c
  - Body set with `pr.sh body`, which printed "body #24 rewritten". The title was set by `pr.sh create`.

### Merge risk (verbatim)

**high** - changes the shared `authenticate` gate every room call goes through (security-relevant), and adds a new compare-and-swap write path that races with finalize and advance (concurrency)

### Review focus (verbatim)

- [`src/lib/game/service.ts:434-464`](https://github.com/NicholasKChoi/schools/pull/24/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR434-R464) - a guard read once outside the retry loop, or a swap built from the stale doc, would drop a concurrent removal or put a removed player back into the round advance just started - check that each attempt re-reads the doc and re-checks `ended`, `player_not_found`, and already-removed before swapping, and that finalize runs first - pinned by [`src/lib/game/service.test.ts`: removePlayer swap retries](https://github.com/NicholasKChoi/schools/pull/24/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R1641-R1716) and "on a round already due ... reveals the round with the player in it first"
- [`src/lib/game/service.ts:101-109`](https://github.com/NicholasKChoi/schools/pull/24/files#diff-1969cdbeff6edb4ca39959047cb6deee991ff4d44004353c13c587302ce0362dR101-R109) - if the removed check ran before the token check, anyone could tell from the error code which ids were removed, and a removed player could keep answering if the check were missing - check that the check comes after `verifyToken` and that only players reach it - pinned by [`src/lib/game/service.test.ts`: a removed player's token](https://github.com/NicholasKChoi/schools/pull/24/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R1613-R1639)
- [`src/lib/game/rules.ts:85-98`](https://github.com/NicholasKChoi/schools/pull/24/files#diff-948dd3c43863b4a97002fa4e5fd583cb8757f5e1669bf3f817c386f19c02c143R85-R98) - if the removed id is not dropped from `round.playerIds` during `answering`, the round waits for an answer that never comes, or the removed player's answer schools someone - check that only `answering` changes the round - pinned by [`src/lib/game/service.test.ts`: removePlayer while answering](https://github.com/NicholasKChoi/schools/pull/24/files#diff-a87cf852718c5c4aad3bb3903fe2079ffbcb5f0b89179862e24acc37b1988163R1474-R1506)

### Pinning tests

I read the assertions of each pinning test.

- **Swap retries**: the tests assert the final `removedPlayerIds` after concurrent removals. They assert that the number of lost swaps before `stale_state` equals advance's count, and that the count is greater than 1. They assert that a guard which became true between attempts is honored, and that both orders of the race with advance give a next round without the removed player.
- **Finalize first**: this test asserts the stored doc is `revealed` with the removed player's reveal entry still in it.
- **Token gate**: this test asserts a wrong token for a removed id gives `unauthorized`. That catches a removed check placed before the token check.
- **While answering**: these tests assert the round closes once the remaining players have answered, and that the reveal leaves out the removed player's answer so no one is schooled by it.

## What I reviewed

- **Commits**: 63ee338 (merge-base with origin/main) to 3bfccff, three commits: 3378c76, c85e690, 3bfccff. All three belong to SCH-026, so the stack check passed.
- **Files**: 13 files, +650/-14 in total. Reviewable production code is +112/-10, in these files:
  - `src/app/api/rooms/[roomId]/remove/route.ts`
  - `src/lib/client/api.ts`
  - `src/lib/game/errors.ts`
  - `src/lib/game/rules.ts`
  - `src/lib/game/schemas.ts`
  - `src/lib/game/service.ts`
  - `src/lib/game/types.ts`
- **Tests**: I read `service.test.ts` lines 1418-1774 in full.
- **Existing consumers**: `round-view.tsx` `ProgressList` renders only during `answering`, and there `round.playerIds` has already lost the removed id. `room-screen.tsx` maps any error code other than `unauthorized` to the "gone" gate, so `player_removed` gets a sensible screen.
- **Invariants**:
  - The room password still gates the room: the new endpoint goes through `authenticate` and the host check.
  - No answer or prompt is added to any payload.
  - Matching is unchanged.
- **Irreversibility**: `removedPlayerIds` is an optional field. Rooms stored without it are read as having none, and rooms expire after 1 day. A revert only lets removed players back in.

## Non-blocking notes

- A finalize running concurrently with a removal can put a reveal that includes the removed player into the store before the removal swap lands. `storeReveal` keeps the first stored reveal. The ticket marks this out of scope ("filtering a removed player out of a reveal that a concurrent finalize already stored").
- In `revealed`, the view's `round.playerIds` and `answeredPlayerIds` can still hold a removed id while `players` does not. No current component looks up names that way in that phase. SCH-032's UI should keep it that way.
- The ticket names no GitHub issue, so the PR body has no Fixes/Refs line.

## For the manager

- Record SCH-026 with PR #24 and head 3bfccff35a6db70d0c10948084f2ee1a0c24d67c.
- Then run `checkout.sh task` for this task.
