# SCH-019: Replace vite-tsconfig-paths with Vite's built-in tsconfig paths option

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: none
- **Unverified assumptions**: Vite's `resolve.tsconfigPaths` option resolves the `@/*` alias from `tsconfig.json` `paths` in Vitest's resolver, so tests that import through `@/` still resolve; the unit tests exercise this for real
- **LOC estimate**: 3 (`vitest.config.mts`: remove one import and one plugin entry, add one option; `package.json` and `package-lock.json` dependency removal)
- **Depends on**: none
- **On merge**: none
- **Source**: follow-up from SCH-005 (Vitest warns that `vite-tsconfig-paths` is redundant with `resolve.tsconfigPaths`)

## Context

Vitest prints a warning that the `vite-tsconfig-paths` plugin in `vitest.config.mts` is redundant, because the installed Vite has a built-in `resolve.tsconfigPaths` option that does the same job. Using the built-in option removes the warning and one dev dependency; no behavior the owner sees changes.

## Scope

This Chore changes no behavior the owner sees; only test-runner configuration and a dev dependency change.

- `vitest.config.mts`: remove the `vite-tsconfig-paths` import and its `tsconfigPaths()` entry in `plugins` (the React plugin stays), and enable `resolve.tsconfigPaths` in the existing `resolve` block next to the `server-only` alias, which stays.
- `package.json` and `package-lock.json`: remove the `vite-tsconfig-paths` devDependency through the package manager so the lockfile is regenerated, not hand-edited. A search at the base found no other user of it (only `vitest.config.mts`, `package.json`, and the lockfile name it). Its transitive dependency `tsconfck` is listed in the lockfile only for it and should leave with it; the other `tsconfig-paths` package belongs to ESLint and stays.
- Docs: a search of `README.md` and `docs/` at the base found no mention of the plugin; nothing to update.

**Out of scope:** changing `tsconfig.json` `paths`, other Vitest options, upgrading Vite or Vitest, Next.js config.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Pre-existing tests keep their assertions; the full unit suite (`npm test`) passes, including every test that imports through the `@/` alias.
- [ ] `npm test` output contains no warning about `vite-tsconfig-paths` or `tsconfigPaths` being redundant.
- [ ] `vite-tsconfig-paths` is not a dependency in `package.json` or `package-lock.json`, and `vitest.config.mts` does not import it; `npm ci` succeeds and `npm run lint` and `npm run build` still pass.
- [ ] The `server-only` alias in the Vitest config still resolves to the test stub (a test that imports a `server-only` module still runs).
- [ ] No INVARIANTS.md regressions

## Open questions

none
