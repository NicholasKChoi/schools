# Tech-lead: batch SCH-005-SCH-008

## Decision

PASS: no blockers and no untested hotspots. I pushed four sibling branches and opened four draft PRs, each based on `main`. All four are new.

Stack check: each branch's merge-base with `origin/main` is 93a2e02cc30f98dca163d3f9890c165c1f0096fe, and each diff against main holds only its own task's commits. Before creating them, `gh pr view` found no existing PR for any of the branches.

## PRs (in batch order; all independent, base `main`)

### SCH-005: https://github.com/NicholasKChoi/schools/pull/6
- Base: main. Status: new. Head pushed: cd422cdfaee342abebd1a0c053712ae361f0305b

## Merge risk
**low** - new pure modules with no caller yet; a revert fully undoes it, no public surface, and table tests pin every normalization step and the reveal order.

## Review focus
No hotspots: pure functions with no production caller yet; each normalization rule, the key format, group numbering, and entry order are pinned by table tests in `normalize.test.ts` and `match.test.ts`, and the server-only boundary by `server-only-boundary.test.ts`.

### SCH-006: https://github.com/NicholasKChoi/schools/pull/7
- Base: main. Status: new. Head pushed: 3ca396329dc70f0a24711b35b3507be4ceac565e

## Merge risk
**high** - new concurrency: this defines the compare-and-swap, set-once, and join-precedence rules every concurrent game request will rely on (a revert does undo it, and nothing calls it yet).

## Review focus
- [`src/lib/store/memory.ts:80-90`](https://github.com/NicholasKChoi/schools/pull/7/files#diff-cc20de829c92b32384dccb6d5b10871f574f4b6aff9e21dbceac4555d0bc1546R80-R90) - a swap that writes on a stale version lets two simultaneous host actions both apply (a round started twice) - check the version compare precedes the write and the bad-`next.version` throw writes nothing - pinned by [`src/lib/store/room-store.contract.ts`: lets exactly one of two concurrent swaps from one version win](https://github.com/NicholasKChoi/schools/pull/7/files#diff-00e4c7a909a2494cd459502f19dee894be5bf2482a1490e9a4bca92284f36caaR131-R180)
- [`src/lib/store/memory.ts:104-114`](https://github.com/NicholasKChoi/schools/pull/7/files#diff-cc20de829c92b32384dccb6d5b10871f574f4b6aff9e21dbceac4555d0bc1546R104-R114) - a wrong check order or a partial write admits a player past the cap or claims a name on a failed join - check room full, then name, then id, and no write on any failure - pinned by [`src/lib/store/room-store.contract.ts`: returns room_full before name_taken, returns name_taken before id_taken, admits exactly maxPlayers of three concurrent joins](https://github.com/NicholasKChoi/schools/pull/7/files#diff-00e4c7a909a2494cd459502f19dee894be5bf2482a1490e9a4bca92284f36caaR248-R292)
- [`src/lib/store/memory.ts:144-151`](https://github.com/NicholasKChoi/schools/pull/7/files#diff-cc20de829c92b32384dccb6d5b10871f574f4b6aff9e21dbceac4555d0bc1546R144-R151) - an overwriting reveal lets two finalizing requests show different players different results for one round - check the stored reveal wins and is what both callers get - pinned by [`src/lib/store/room-store.contract.ts`: keeps the first reveal of a round, returns one stored reveal to two concurrent writers](https://github.com/NicholasKChoi/schools/pull/7/files#diff-00e4c7a909a2494cd459502f19dee894be5bf2482a1490e9a4bca92284f36caaR367-R384)

### SCH-007: https://github.com/NicholasKChoi/schools/pull/8
- Base: main. Status: new. Head pushed: 9aeabcc487c867332a1478050bb8c51782dbe633

## Merge risk
**high** - security-relevant code: password hashing and verification, token issue and verification, and id generation.

## Review focus
- [`src/lib/game/auth.ts:42-56`](https://github.com/NicholasKChoi/schools/pull/8/files#diff-1068a0d40fae2d2340ba4deaeff1f95bb801a013f9ede5337f1569a41ef4861cR42-R56) - a dropped length check makes `timingSafeEqual` throw a `RangeError` on a corrupted hash (a 500 instead of a wrong-password answer), and a non-constant-time compare leaks the hash - check the decoded-length guard and the trim-then-lowercase on both hash and verify - pinned by [`src/lib/game/auth.test.ts`: timingSafeEqual use](https://github.com/NicholasKChoi/schools/pull/8/files#diff-785181cc04cec27c584d77a190879c4eea9888143590efd72bbcb993ac3bede6R140-R190)
- [`src/lib/game/auth.ts:92-98`](https://github.com/NicholasKChoi/schools/pull/8/files#diff-1068a0d40fae2d2340ba4deaeff1f95bb801a013f9ede5337f1569a41ef4861cR92-R98) - a token check that throws or accepts a malformed hash would let a bad stored value break or bypass player auth - check the length and hex round-trip checks precede the compare - pinned by [`src/lib/game/auth.test.ts`: returns false when the hash %s](https://github.com/NicholasKChoi/schools/pull/8/files#diff-785181cc04cec27c584d77a190879c4eea9888143590efd72bbcb993ac3bede6R114-R127)
- [`src/lib/game/rules.ts:151-173`](https://github.com/NicholasKChoi/schools/pull/8/files#diff-948dd3c43863b4a97002fa4e5fd583cb8757f5e1669bf3f817c386f19c02c143R151-R173) - a spread of the doc or a player record would send hashes, later prompts, or accepted answers to every phone - check each field is copied by name - pinned by [`src/lib/game/rules.test.ts`: buildRoomView visibility](https://github.com/NicholasKChoi/schools/pull/8/files#diff-38f6521fc075581ed938f86c8de4fbdf4175f47c096daeecaef4860a7d13f024R216-R276)

### SCH-008: https://github.com/NicholasKChoi/schools/pull/9
- Base: main. Status: new. Head pushed: 3fab6c460db142695b7b26e1bef51baf0c202a7a

## Merge risk
**low** - new client modules with no caller yet; a revert fully undoes it, the HTTP contract it calls is unchanged, and tests pin every wrapper's method, path, header, and error mapping.

## Review focus
No hotspots: no caller yet, and the method, path, and header of each wrapper, the error-body mapping, and every session-parsing branch are pinned by table tests in `api.test.ts` and `session.test.ts`. Access is still decided only on the server.

## What I reviewed

All four branches are based on `origin/main` at 93a2e02. Each production-code count below excludes unit tests and the contract suite.

- SCH-005 (93a2e02..cd422cd, 2 commits): `src/lib/game/{normalize,match}.ts`, +115 production lines, plus 354 test lines.
- SCH-006 (93a2e02..3ca3963, 3 commits): `src/lib/store/{types,memory}.ts`, +232 production lines, plus 677 lines of contract suite and tests.
- SCH-007 (93a2e02..9aeabcc, 1 commit): `src/lib/game/{auth,rules}.ts`, +272 production lines, plus 582 test lines.
- SCH-008 (93a2e02..3fab6c4, 1 commit): `src/lib/client/{api,session}.ts`, +160 production lines, plus 348 test lines.

I read every production file in full, along with the test sections each Review focus entry cites. I checked each change against the four INVARIANTS.md entries and the M1 Safety and contracts section. No ticket's Source names a GitHub issue, so no PR body has a Fixes or Refs line. Each PR is alone in its stack: SCH-004 is integrated and no open PR depends on these branches.

PR #9 has a Preview checks section, one check per Unverified assumptions entry in the SCH-008 ticket. The checks are devtools console steps, because nothing in the UI calls these modules yet.

## Non-blocking notes

- `src/lib/store/memory.ts:116-127` returns `"ok"` from `submitAnswer` on a missing or expired room. The ticket specifies this, and the later service has to check the room before trusting the result. This is not a defect in this diff.
- `src/lib/game/auth.ts:96`: `verifyToken` rejects an uppercase hex `tokenHash`. `hashToken` always writes lowercase, so no production code can produce an uppercase value.
- The PR #7 merge risk is rated high under the new-concurrency factor. The memory store is not used in production, but the contract suite and the interface define the compare-and-swap and set-once rules the Redis store must meet.
