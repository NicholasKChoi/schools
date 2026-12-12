# Suite report: batch SCH-084-SCH-084

Top-of-stack: `sch-084-reveal-late-joiner-note` at `87dcc7fd1ead8cc076ac8b807c0aeba629a038e0` (standalone, base `main`).
Scratch checkout: `suite-SCH-084-SCH-084` (created by `checkout.sh scratch`, removed after this report).
Log: `$TMPDIR/suite-SCH-084-SCH-084/unit.log` (verbose re-run: `unit-verbose.log` in the same directory).

## Commands run

1. `run.sh <scratch> "npm ci"`: 451 packages added, no errors (npm reported 2 advisories, 1 critical, which this gate does not act on).
2. `run.sh <scratch> "npx playwright install chromium && timeout 600 npm test"`. `commands.acceptanceSetup` is set, so its setup ran first. `commands.codegen` is empty, so no codegen step ran. `commands.unit` is `npm test` (`vitest run`), and that full command is the verdict.
3. `run.sh <scratch> "timeout 600 npx vitest run --reporter=verbose"`, a re-run only to list the skipped tests by name. It gave the same totals.

Summary line (both runs): `Test Files  66 passed (66)`, `Tests  2122 passed | 68 skipped (2190)`.

Clean-tree check: `git status --porcelain` in the scratch after the run printed nothing. The tree is clean.

## Environment

- The repo declares no runtime version. `package.json` has no `engines`, and there is no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`. The only `node` pin is `@types/node: ^20`, a type-package version rather than a runtime declaration.
- Installed through run.sh: Node v24.22.2. Nothing to compare, so no mismatch.
- `commands.shellSetup` loaded through run.sh (npm cache and Playwright browsers under `$TMPDIR`).

## Skipped tests (68)

Every skip is a Redis-backed contract or store test. Each file gates its block on `process.env.REDIS_TEST_URL` and `REDIS_TEST_TOKEN` (`redis.test.ts:221-222`, `draft-store.test.ts:223-224`). Neither variable is set by `commands.shellSetup` or `commands.acceptanceSetup`, and REPO.md `## Tooling gaps` names these tests as skipped in the factory environment and states that CI covers them. The skip cause is permitted, so the verdict stays PASS.

`src/lib/store/draft-store.test.ts` (5), prefix `createRedisDraftStore on Redis > `:
- `DraftStore contract > round-trips a draft with aliases and returns null for an absent key`
- `DraftStore contract > overwrites an existing key`
- `DraftStore contract > counts 1, 2, 3 for one client in one hour and counts clients separately`
- `gives a written draft a TTL of at most DRAFT_TTL_SECONDS`
- `gives a new counter key a TTL of at most 3600 s`

`src/lib/store/redis.test.ts` (63), prefix `createRedisRoomStore on Redis > `:
- `RoomStore contract > createRoom >` stores a new room's doc and prompts; returns id_taken for a live id and keeps the first room; lets exactly one of two concurrent creates of one id win; returns null for an unknown room or prompt index
- `RoomStore contract > swapRoom >` writes next when the version matches; returns false and writes nothing when expectedVersion is behind; returns false and writes nothing when expectedVersion is ahead; returns false for a room that was never created and does not create it; throws and writes nothing when next.version is equal to expectedVersion; throws and writes nothing when next.version is expectedVersion + 2; lets exactly one of two concurrent swaps from one version win; accepts a chain of swaps each from the version the previous wrote; keeps the room's expiry when next.expiresAt differs
- `RoomStore contract > addPlayer >` lists no players before the first join or for an unknown room; lists players by joinedAt, not insertion order; lists players with an equal joinedAt by playerId; returns room_full once maxPlayers players have joined; returns name_taken for a used nameKey with the same name; returns name_taken for a used nameKey with a different-case name; returns id_taken for a used playerId and leaves the new nameKey free; returns room_full before name_taken; returns name_taken before id_taken; lets a new player take the nameKey of a removed player; returns name_taken when the holder is not in the removed list but another id is; gives the nameKey to the new player, and keeps the removed record listed; counts a removed record toward maxPlayers; returns id_taken for a removed holder's own id, after the removed name check; lets exactly one of two concurrent joins with one nameKey win; admits exactly maxPlayers of three concurrent joins
- `RoomStore contract > answers >` stores the first answer; keeps the first answer of a player for a round; lets exactly one of two concurrent submits by one player win; keeps answers of different rounds and players apart; refuses answers after closeRound and keeps earlier ones; allows closeRound twice; returns empty answers for a round with none; closes only the round named
- `RoomStore contract > reveals >` stores the first reveal; keeps the first reveal of a round; returns one stored reveal to two concurrent writers; keeps reveals of different rounds apart
- `RoomStore contract > copies >` mutating a doc getRoom returned does not change the store; mutating the doc passed to createRoom does not change the store; mutating the doc passed to swapRoom does not change the store; mutating a prompt getPrompt returned does not change the store; mutating a player listPlayers returned does not change the store; mutating the player passed to addPlayer does not change the store; mutating an answers record listAnswers returned does not change the store; mutating a reveal putReveal returned does not change the store; mutating a reveal getReveal returned does not change the store; mutating the reveal passed to putReveal does not change the store; mutating the prompts passed to createRoom does not change the store
- `RoomStore contract > expiry >` treats a room created with a past expiresAt as gone; lets a past-expiry room id be created again with no old data
- `createRedisRoomStore on Redis >` (outside the contract block): returns id_taken over a key of another type and leaves it as it was; gives every key of a room an expiry; keeps the room key's expiry through a swap; returns the answer 123 as the exact text stored; returns the answer true as the exact text stored; returns the answer null as the exact text stored; returns the answer ["a"] as the exact text stored; returns the answer {"a":1} as the exact text stored; returns the answer s as the exact text stored

Note on the count: REPO.md says "about 63 skips". The run has 68: 63 in `redis.test.ts` and 5 in `draft-store.test.ts`. The `draft-store.test.ts` skips have the same cause and the same gate, so this changes nothing in the verdict.

## Failures

None.

## Verdict notes

The suite ran to completion. Every non-skipped test passed. All 68 skips are the permitted Redis-environment skips described above.

## Verdict

verdict: PASS
sha: 87dcc7fd1ead8cc076ac8b807c0aeba629a038e0
environment: ok
