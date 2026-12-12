# Suite report: batch SCH-082 (suite-1)

Scope: batch SCH-082 only. Branch `sch-082-free-removed-player-name`, base `main`.
Ticket: `projects/game-mvp/tickets/SCH-082-free-removed-player-name.md`.

## Checkout

- Scratch checkout `suite-SCH-082-SCH-082` created with `checkout.sh scratch` at SHA `64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07`, with `sch-082-free-removed-player-name` listed so the SHA resolved.
- Scratch HEAD confirmed as `64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07`.
- `npm ci` ran through `run.sh` (451 packages, no errors; npm reported 2 audit vulnerabilities, 1 critical, which are outside this suite's scope).

## Environment

- Runtime installed: node v24.22.2, npm 11.19.1 (through `run.sh`, so `commands.shellSetup` loaded).
- Declared runtime: none found. `package.json` has no `engines` field, and there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. No mismatch.
- `environment: ok`

## Commands run

- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` plus `commands.unit`, in one `run.sh` call: `npx playwright install chromium && timeout 580 npm test`. Setup completed and the unit command ran. Full log at `$TMPDIR/suite-SCH-082-SCH-082/unit.log` (`/tmp/claude-1000/suite-SCH-082-SCH-082/unit.log`).
- Verbose re-run (`npx vitest run --reporter=verbose`) used only to list the skipped tests. Log at `/tmp/claude-1000/suite-SCH-082-SCH-082/unit-verbose.log`.

Summary line (`npm test`):
`Test Files  66 passed (66)`
`Tests  2116 passed | 68 skipped (2184)`

## Skipped tests

All 68 skips are in two files, both gated by `describe.skipIf` on `REDIS_TEST_URL` / `REDIS_TEST_TOKEN`:

- `src/lib/store/redis.test.ts`: `createRedisRoomStore on Redis`, 64 tests (the TTL, swap, reveal, answers, createRoom, copies, addPlayer, and RoomStore contract cases).
- `src/lib/store/draft-store.test.ts`: `createRedisDraftStore on Redis`, 4 tests (TTL and DraftStore contract cases).

Cause: the factory never sets the Redis test variables. `REPO.md` `## Tooling gaps` names this as unavailable in the factory environment and states that these tests skip there and CI covers them. This is a permitted, stated skip (common.md, Tests). The verdict stays PASS.

None of the skips comes from a missing `commands.acceptanceSetup` or `commands.shellSetup` value.

## Tree state

`git status --porcelain` after the run is empty. No codegen ran, and the tree is clean.

## Verdict notes

- No failures.
- `commands.unit` was run in full, so the verdict comes from the full command.

## Verdict

verdict: PASS
sha: 64f97bf1964f7db7d04a1d6fbe8a2a27b96bea07
environment: ok
