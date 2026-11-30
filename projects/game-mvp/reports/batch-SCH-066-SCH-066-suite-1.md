# Suite report: batch SCH-066-SCH-066

Top-of-stack SHA: 1a12e2d9757ea0d0a6dc358c7c98597d7c072493 (branch sch-066-lint-acceptance-specs, base main)

## Run

- Scratch checkout: `suite-SCH-066-SCH-066` created at the SHA with `checkout.sh scratch`. Tree was clean before and after the run (`git status --porcelain` empty).
- Dependencies: `npm ci` through run.sh (451 packages, 0 vulnerabilities).
- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup`: not run. The unit suite is vitest and does not use the Playwright browser.
- `commands.unit` (`npm test`, full command): run through run.sh, output in `/tmp/claude-1000/scratchpad/suite-SCH-066-SCH-066/unit.log`.

## Result: PASS

Summary lines from the log:

`Test Files  61 passed (61)`
`Tests  1858 passed | 63 skipped (1921)`

Exit status of `npm test`: 0.

Note: the run reports 63 skipped tests. I did not check the base for these skips, so I have not classified them.

## Environment

- The repo declares no runtime version. `package.json` has no `engines` field, and there is no `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod`. There is nothing to compare against, so this is not a mismatch.
- Installed through run.sh (after `commands.shellSetup`): Node v24.22.2.
- Environment: ok.

## Failures

None.

## Verdict

verdict: PASS
sha: 1a12e2d9757ea0d0a6dc358c7c98597d7c072493
environment: ok
