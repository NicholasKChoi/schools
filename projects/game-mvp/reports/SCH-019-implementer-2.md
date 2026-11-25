# SCH-019 implementer report

- Ticket SCH-019, branch `sch-019-vitest-drop-tsconfig-paths`, tip `97f1a688e9a6290e6d7f312916292621c069321e`
- Checkout: `/home/choin/git/schools/.claude/code-factory/worktrees/sch-019-vitest-drop-tsconfig-paths` (base main 93a2e02)

## Files touched
- `vitest.config.mts`: removed the plugin import and `tsconfigPaths()` entry; added `resolve.tsconfigPaths: true` beside the `server-only` alias.
- `package.json`, `package-lock.json`: `npm uninstall vite-tsconfig-paths` (45 lockfile lines removed; no `tsconfck` or `vite-tsconfig-paths` entry remains).

## Tests
- Before change: `npm test` printed the "vite-tsconfig-paths is detected" warning; 104 tests passed.
- After change: `npm test` 5 files, 104 tests passed, no warning in output. `npm ci` succeeded, `npm run lint` clean, `npm run typecheck` clean, `npm run build` passes (needed network to fonts.googleapis.com, allowed).
- No tests added or edited. No pre-existing test edited.

## Mutation checks (in `mutate-sch-019` scratch, provisioned with `npm ci`)
- `vitest.config.mts` `resolve.tsconfigPaths` line deleted: `src/components/harness-fixture.test.tsx` failed with `Failed to resolve import "@/components/harness-fixture"`. Reset, `git diff --exit-code` clean.
- `server-only` alias key renamed: `src/test/server-only-alias.test.ts` failed. Reset, clean.
- tree-record of the task checkout before and after: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing. Scratch removed.

## Doc claims
None added.

## Other
- Codegen: not set. Invariant check: no invariant paths touched.
- Unverified assumption (resolve.tsconfigPaths resolves `@/*`) was exercised for real by the unit suite and the first mutation.
- Out-of-scope findings: none.

Status: needs_review
