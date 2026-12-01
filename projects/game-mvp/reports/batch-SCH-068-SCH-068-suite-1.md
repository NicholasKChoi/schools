# Suite report: batch SCH-068-SCH-068 (suite-1)

Branch: sch-068-document-screen-awake, base main. Top-of-stack SHA c317f0465b5462f3999bb436a3337f3245d9859d.
Scratch checkout: suite-SCH-068-SCH-068 (created at that SHA, removed after this report).

## Commands run

- Setup and unit, one run.sh call: `npx playwright install chromium && npm test` (commands.acceptanceSetup, then commands.unit). commands.codegen is empty, so it was skipped.
- commands.unit is `npm test` (vitest run). Full command, not a subset.
- Dependencies: `npm ci` in the scratch via run.sh (451 packages, 0 vulnerabilities).
- Log: `${TMPDIR}/scratchpad/suite-SCH-068-SCH-068/unit.log`.

## Result

Summary line: `Test Files  61 passed (61)`, `Tests  1870 passed | 63 skipped (1933)`. Exit 0.

## Tree status

`git status --porcelain` after the run is empty. HEAD is still c317f04.

## Skipped tests

All 63 skips are the Redis contract suites. Each is gated by `describe.skipIf(!REDIS_TEST_URL || !REDIS_TEST_TOKEN)` (src/lib/store/redis.test.ts:210, src/lib/store/draft-store.test.ts:226). Cause: `REDIS_TEST_URL` and `REDIS_TEST_TOKEN` are never set in the factory environment. REPO.md `## Tooling gaps` names this as unavailable in the factory environment and says CI covers it. This is a permitted, stated cause, so the verdict stays PASS.

- src/lib/store/draft-store.test.ts (5), createRedisDraftStore on Redis:
  - DraftStore contract > round-trips a draft with aliases and returns null for an absent key
  - DraftStore contract > overwrites an existing key
  - DraftStore contract > counts 1, 2, 3 for one client in one hour and counts clients separately
  - gives a written draft a TTL of at most DRAFT_TTL_SECONDS
  - gives a new counter key a TTL of at most 3600 s
- src/lib/store/redis.test.ts (58), createRedisRoomStore on Redis (all are under the `createRedisRoomStore on Redis` describe):
  - RoomStore contract > createRoom (4): stores a new room's doc and prompts; returns id_taken for a live id and keeps the first room; lets exactly one of two concurrent creates of one id win; returns null for an unknown room or prompt index
  - RoomStore contract > swapRoom (9): writes next when the version matches; returns false and writes nothing when expectedVersion is behind; returns false and writes nothing when expectedVersion is ahead; returns false for a room that was never created and does not create it; throws and writes nothing when next.version is equal to expectedVersion; throws and writes nothing when next.version is expectedVersion + 2; lets exactly one of two concurrent swaps from one version win; accepts a chain of swaps each from the version the previous wrote; keeps the room's expiry when next.expiresAt differs
  - RoomStore contract > addPlayer (11): lists no players before the first join or for an unknown room; lists players by joinedAt, not insertion order; lists players with an equal joinedAt by playerId; returns room_full once maxPlayers players have joined; returns name_taken for a used nameKey with the same name; returns name_taken for a used nameKey with a different-case name; returns id_taken for a used playerId and leaves the new nameKey free; returns room_full before name_taken; returns name_taken before id_taken; lets exactly one of two concurrent joins with one nameKey win; admits exactly maxPlayers of three concurrent joins
  - RoomStore contract > answers (8): stores the first answer; keeps the first answer of a player for a round; lets exactly one of two concurrent submits by one player win; keeps answers of different rounds and players apart; refuses answers after closeRound and keeps earlier ones; allows closeRound twice; returns empty answers for a round with none; closes only the round named
  - RoomStore contract > reveals (4): stores the first reveal; keeps the first reveal of a round; returns one stored reveal to two concurrent writers; keeps reveals of different rounds apart
  - RoomStore contract > copies (11): mutating a doc getRoom returned does not change the store; mutating the doc passed to createRoom does not change the store; mutating the doc passed to swapRoom does not change the store; mutating a prompt getPrompt returned does not change the store; mutating a player listPlayers returned does not change the store; mutating the player passed to addPlayer does not change the store; mutating an answers record listAnswers returned does not change the store; mutating a reveal putReveal returned does not change the store; mutating a reveal getReveal returned does not change the store; mutating the reveal passed to putReveal does not change the store; mutating the prompts passed to createRoom does not change the store
  - RoomStore contract > expiry (2): treats a room created with a past expiresAt as gone; lets a past-expiry room id be created again with no old data
  - returns id_taken over a key of another type and leaves it as it was
  - gives every key of a room an expiry
  - keeps the room key's expiry through a swap
  - returns the answer 123 as the exact text stored
  - returns the answer true as the exact text stored
  - returns the answer null as the exact text stored
  - returns the answer ["a"] as the exact text stored
  - returns the answer {"a":1} as the exact text stored
  - returns the answer s as the exact text stored

Counts: 5 + 58 = 63. Full names are the vitest verbose `↓` lines for these two files.

## Environment

- Runtime: node v24.22.2, npm 11.19.1 (on the default PATH, loaded through run.sh).
- Declared versions: package.json has no `engines` field. No `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions` exists in the repo. Nothing to compare against, so no mismatch.
- The npm cache resolved to `/tmp/claude-1000/npm-cache` through commands.shellSetup, as configured.

## FAIL

None.

## Verdict

verdict: PASS
sha: c317f0465b5462f3999bb436a3337f3245d9859d
environment: ok
