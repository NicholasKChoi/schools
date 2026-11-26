# Suite report: batch SCH-031-SCH-031 (branch sch-031-rejoin-proof)

## Verdict: PASS

- Command run: `npm test` (`commands.unit`), run through `run.sh`, full suite.
- Summary line: `Test Files  35 passed (35)`, `Tests  1031 passed | 58 skipped (1089)`.
- Branch tip SHA tested: `4fb9b018a2dd810d11dc009e915e647914dd2a3d` (scratch checkout verified at this SHA).
- Log: `/tmp/claude-1000/suite-SCH-031-SCH-031/suite-SCH-031-SCH-031.unit.log`

## Steps

1. Scratch checkout created with `checkout.sh scratch` at `4fb9b018a2dd810d11dc009e915e647914dd2a3d`, top branch `sch-031-rejoin-proof`.
2. `commands.acceptanceSetup` is empty, so it was not run. `commands.codegen` is empty, so it was not run.
3. `npm ci` ran through `run.sh` (436 packages, 0 vulnerabilities).
4. `npm test` ran in full. `commands.build` and `commands.lint` were not run, since `commands.unit` is set.
5. `git status --porcelain` after the run was empty. The tree is clean.

## Environment

- Runtime: Node v24.22.2, npm 11.19.1. `REPO.md` declares no `engines`, `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`, and `commands.shellSetup` is empty. No version mismatch to report.
- Skipped tests: 58 skipped. The only skip guard in `src` is `src/lib/store/redis.test.ts:210`, `describe.skipIf(!testUrl || !testToken)("createRedisRoomStore on Redis")`. The suite ran without Redis test credentials, so the Redis-backed store tests did not run. This is environmental, not a failure. The verdict covers the non-Redis tests only. If the Redis-backed tests must gate this branch, run them with the Redis test service from `compose.redis-test.yaml` and its credentials.

## Failures

None.
