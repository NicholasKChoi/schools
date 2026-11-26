# Suite report: batch-SCH-025-SCH-025 (suite-2)

## Verdict: PASS

- Branch: `sch-025-host-review-core`
- Tip SHA: `d43409f3bfde46ed5ab93b32e6ce010c253a8711`
- Base: `origin/main`
- Command: `npm test` (REPO.md `commands.unit`), run as `bash /home/choin/git/code-factory/scripts/run.sh <scratch> "npm test"`
- Log: `/tmp/claude-1000/suite-SCH-025-SCH-025/suite-SCH-025-SCH-025.unit.log`
- Summary line: `Test Files  34 passed (34)`, `Tests  930 passed | 58 skipped (988)`
- Scratch: `/home/choin/git/schools/.claude/code-factory/worktrees/suite-SCH-025-SCH-025`

No failures. `commands.acceptanceSetup` and `commands.codegen` are empty in REPO.md, so neither ran. `build` and `lint` were not run because `commands.unit` is set.

## Skipped tests

58 tests were skipped. The only skip gate in `src` is `src/lib/store/redis.test.ts:210`, `describe.skipIf(!testUrl || !testToken)("createRedisRoomStore on Redis", ...)`. The Redis-backed room store contract tests therefore did not run in this verdict. I did not break down the 58 per file. Running them needs a Redis test instance (`npm run redis-test:up` in REPO.md terms, plus the test URL and token env). That is not part of `commands.unit`, so it does not change the verdict. Classification if the owner wants it covered: environmental.

## Environment

- Runtime: node v24.22.2, npm 11.19.1.
- Declared: none. `package.json` has no `engines`, and there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. REPO.md says node v24 is on the default PATH. No mismatch.
- `commands.shellSetup` is empty.
- Install: `npm ci` in the scratch (436 packages, 0 vulnerabilities).

## Tree state

`git status --porcelain` in the scratch after the run was empty. The tree is clean.

## Cleanup

The scratch is removed after this report is written, with `checkout.sh remove`. The result is recorded in the hand-off.
