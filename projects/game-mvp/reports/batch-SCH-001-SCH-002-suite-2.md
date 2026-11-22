# Suite report: batch-SCH-001-SCH-002 (suite-2)

Branch: `sch-001-vitest-test-runner`
Tip SHA: `7e1a131b3027e69037b4206a2c0bd6b8d43d2319`
Scratch: `suite-SCH-001-SCH-002-a`, checked out at the tip with `sch-001-vitest-test-runner` listed as the top branch.
Suite: `npm test` (the branch adds it; REPO.md `commands.unit` is still empty on main), plus REPO.md `commands.lint` and `commands.build`.

## Verdict: PASS

| Step | Command | Result |
|------|---------|--------|
| Unit | `npm test` (`vitest run`) | PASS, exit 0. `Test Files 1 passed (1)`, `Tests 1 passed (1)`. |
| Lint | `npm run lint` | PASS, exit 0, no findings. |
| Typecheck | `npx tsc --noEmit` | PASS, exit 0 (see Environment note on ordering). |
| Build | `npm run build` | PASS, exit 0. Routes `/` and `/_not-found` prerendered. |

Log for the unit run: `/tmp/claude-1000/suite-SCH-001-SCH-002/suite-batch-SCH-001-SCH-002.unit.log`
(the `$TMPDIR` scratchpad; not under worktreeRoot or the scratch checkout).

## Failures

None.

## Post-suite tree

`git status --porcelain` in the scratch is empty. The tree is clean after install, unit, lint, typecheck, and build.

## Environment

- Runtime: node v24.22.2, npm 11.19.1. No `engines`, `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod` declares a version. REPO.md `commands.shellSetup` is empty and says node v24 is on the default PATH. No mismatch.
- `npm ci` in the scratch failed first with EROFS on `/home/choin/.npm/_cacache`, which the sandbox mounts read-only. The install was rerun with `npm_config_cache=$TMPDIR/npm-cache-suite-SCH-001-SCH-002`, and it succeeded (437 packages). The `npm ci` command in use is therefore `npm_config_cache=<scratch-local dir> npm ci`. Not a code problem, but CI-like runs in this sandbox need that override.
- `npm run build` needs fonts.googleapis.com and fonts.gstatic.com (`next/font/google` for Geist and Geist Mono). The first build attempt failed on the sandbox network block. The retry, with those two hosts allowed, passed. Build depends on network access to Google Fonts; a fully offline build fails.
- Typecheck ordering: a `tsc --noEmit` run before any `next build` or `next dev` failed with `src/app/layout.tsx(20,50): error TS2304: Cannot find name 'LayoutProps'`. `LayoutProps` comes from Next's generated types, which only exist after a build or dev run. After `npm run build`, `npx tsc --noEmit` passes. `layout.tsx` is not in the branch diff. Classified environmental; the repo's `lint` command runs tsc directly, so a fresh checkout that never built will fail it on main too. Worth a REPO.md note or a `typegen` step in `commands.lint`, but not a blocker for this branch.
- Vitest reports v4.1.12 and prints a notice that `vite-tsconfig-paths` is redundant with Vite's native `resolve.tsconfigPaths`. Informational only.
- Package-lock warning from Next during build: it ignores `/home/choin/git/schools/package-lock.json` because it sits outside the Git repo. Informational only; the scratch's own lockfile is used.

## Scratch removal

The scratch is removed after this report is written, with `checkout.sh remove`. Any failure is deferred cleanup. No processes were started.
