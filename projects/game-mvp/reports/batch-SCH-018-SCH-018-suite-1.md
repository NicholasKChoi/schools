# Suite report: batch SCH-018 (suite-1)

Verdict: PASS

- Branch: sch-018-local-font-offline-build
- Tip SHA: fa41f17be7e923b6be23480f0827bfa80b3d789d (base origin/main)
- Scratch: suite-SCH-018-SCH-018 (created at the tip SHA, removed after this report)
- Command run: `npm test` (commands.unit, the full command; verdict comes from it)
- Summary line: `Test Files  21 passed (21)` / `Tests  502 passed | 58 skipped (560)`, Duration 4.14s
- Log: /tmp/claude-1000/suite-SCH-018-SCH-018/suite-SCH-018-SCH-018.unit.log

## Steps

1. Scratch checkout created with `checkout.sh scratch` at fa41f17, top branch sch-018-local-font-offline-build. HEAD confirmed as the tip SHA.
2. Runtime: node v24.22.2, npm 11.19.1. package.json declares no `engines`; there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. No mismatch to report. REPO.md sets `commands.shellSetup` empty.
3. `commands.acceptanceSetup` empty, so skipped. `commands.codegen` empty, so skipped.
4. Dependencies: `npm ci` through run.sh. The first attempt failed with EROFS on the default npm cache (`/home/choin/.npm/_cacache`, outside the sandbox write allowance). The retry used `--cache /tmp/claude-1000/npm-cache-suite-SCH-018` and succeeded (436 packages, 0 vulnerabilities).
5. `npm test` run through run.sh with output teed to the log above. Result: 21 files passed, 502 tests passed, 58 skipped, 0 failed.
6. `git status --porcelain` in the scratch after the run: empty (clean tree).

## Failures

None.

## Environment

- No runtime version declared by the repo, so no mismatch.
- The 58 skipped tests are most likely the `describe.skipIf(!testUrl || !testToken)` block in `src/lib/store/redis.test.ts:210`, which needs `REDIS_TEST_URL` and `REDIS_TEST_TOKEN`. The scratch had neither set. This is environmental and not a failure. I inferred the source from the grep; I did not confirm the per-file count of 58.
- npm cache: the default cache path is read-only in this sandbox, so `npm ci` needs `--cache` pointed at a writable directory. This is a sandbox issue, not a repo issue.
- Deprecation warning from npm on `eslint@9.39.5` (no longer supported). Informational only.

## Cleanup

Scratch removal attempted with `checkout.sh remove "$PROJECT_DIR" suite-SCH-018-SCH-018` (see the handback for the result). No processes were started.
