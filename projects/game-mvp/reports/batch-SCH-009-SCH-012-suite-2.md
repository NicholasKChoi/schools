# Suite gate: sch-009-upstash-redis-store @ bee635738ff1264d10addbe81ae40f4573dde3be

Verdict: PASS

## Run

- Scratch checkout: `suite-SCH-009` at `bee635738ff1264d10addbe81ae40f4573dde3be`, with `sch-009-upstash-redis-store` listed as the top branch. Base `origin/main`. Detached HEAD.
- Install: `npm ci` through `run.sh`. The default npm cache under `/home/choin/.npm` is read-only in this sandbox (EROFS), so the install used `npm_config_cache=$TMPDIR/npm-cache-suite-SCH-009`. 436 packages, 0 vulnerabilities.
- Unit command (`commands.unit`, `npm test`): `set -o pipefail && timeout 540 npm test 2>&1 | tee /tmp/claude-1000/suite-SCH-009/suite-SCH-009.unit.log`. Exit 0.
- Summary line: `Test Files  15 passed (15)`, `Tests  391 passed | 58 skipped (449)`, Vitest v4.1.12.
- `commands.codegen`, `commands.acceptanceSetup`: empty, not run. `build` and `lint` not run because `commands.unit` is set.
- Post-run `git status --porcelain` in the scratch: clean.

## Skipped tests (not failures)

`src/lib/store/redis.test.ts:210` is `describe.skipIf(!testUrl || !testToken)("createRedisRoomStore on Redis")`, gated on `REDIS_TEST_URL` and `REDIS_TEST_TOKEN`. Those variables were not set, so the real-Redis contract suite did not execute. The 58 skipped tests are most likely that suite. The unit verdict above does not cover behavior against a live Redis. Running it needs a Redis REST endpoint (`npm run redis-test:up` uses `compose.redis-test.yaml`, which needs docker) and the two env vars set. I did not start one.

## Environment

- Runtime: node v24.22.2, npm 11.19.1. The repo declares no runtime version: no `engines` in `package.json`, no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. REPO.md says node v24 is the expected runtime, which matches. No mismatch.
- npm cache: the default `~/.npm` cache is read-only in the sandbox. Install needed `npm_config_cache` pointed at `$TMPDIR`. Environmental, not a code issue.

## Failures

None.
