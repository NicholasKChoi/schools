# SCH-001: Add a Vitest unit test runner with an npm test script

- **Type**: Chore
- **Component**: web-app
- **Milestone**: none
- **Priority**: high
- **Risk**: standard
- **Invariants**: One server-side matching function; Prompts stay hidden until played (their `src/**` paths match the new fixture and test, which touch no answer or prompt logic)
- **Unverified assumptions**: `vitest run` exits non-zero when it finds no test files and exits 0 when all tests pass; `vite-tsconfig-paths` resolves the `@/*` alias from `tsconfig.json` `paths` inside Vitest; Testing Library's `render` works under Vitest's `jsdom` environment with React 19.3
- **LOC estimate**: 25 (`vitest.config.mts`, `package.json` script, one smoke test; no application logic)
- **Depends on**: none
- **On merge**: REPO.md commands.unit: npm test
- **Source**: BACKLOG.md item "Add a unit test runner (e.g. Vitest + Testing Library)"

## Context

`package.json` scripts are only `dev`, `build`, `start`, and `lint`, so implementers have no way to run or write unit tests, and `REPO.md` `commands.unit` is empty. Next's own guide (`node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md`) documents Vitest with Testing Library for this stack; it notes Vitest cannot render `async` Server Components, so those need end-to-end tests, not this runner. This change adds the tooling only and changes no behavior the owner sees.

## Scope

This is a Chore: it changes no behavior the owner sees, and no existing test exists whose assertions could change.

- `package.json`: add dev dependencies per the Next guide's manual setup for TypeScript (`vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `vite-tsconfig-paths`) and update `package-lock.json` with the repo's npm. Add a `test` script that runs the suite once and exits (the guide's bare `vitest` watches, which would hang the factory's `commands.unit` and CI). Add no other script (a `typecheck` script is a separate ticket that edits the same file).
- New `vitest.config.mts` at the repo root following the guide: `jsdom` environment, the React plugin, and tsconfig path resolution so `@/*` imports work in tests.
- One smoke test that proves the harness, plus one new small fixture component it renders. The fixture lives under `src/` beside the test (new file, defines its own visible text), is imported by the test through the `@/` alias, is used by no app route, and the test asserts on the text the fixture defines. The test imports nothing from `@/app/**`, because the starter page is placeholder a backlog item replaces. Place the test where the config's default test discovery finds it. Because the runner exits non-zero with zero test files, this test is also what keeps `npm test` green today.
- Confirm `npm run lint` and `npx tsc --noEmit` (`REPO.md` `commands.lint`) still pass with the new files, adding a lint or tsconfig adjustment only if they fail.
- `README.md` Development section: it lists only `npm install` and `npm run dev`; add how to run the tests, stating the command and that it runs once rather than watching.

**Out of scope:** CI workflow changes (separate ticket; its test step runs a `test` script once one exists); a `typecheck` script; acceptance or end-to-end tooling (Playwright or Cypress); coverage thresholds; tests for application code; editing `REPO.md` (done by the manager on merge per On merge).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `npm test` runs every test file once and exits with status 0 when all pass and non-zero when any fails; it does not enter watch mode.
- [ ] (respec 1) A test that imports the fixture component through the `@/` alias, renders it with Testing Library, and asserts on text the fixture defines passes, and the test imports nothing from `@/app/**`; a mutation check shows it fails when the alias plugin is removed from the config and when the `jsdom` environment is removed.
- [ ] A deliberately failing test makes `npm test` exit non-zero (checked once by the implementer and recorded in the report, then removed).
- [ ] `npm run lint`, `npx tsc --noEmit`, and `npm run build` still pass, and `npm ci` from the updated `package-lock.json` succeeds.
- [ ] `README.md` Development section tells a reader how to run the tests, and no README statement contradicts the scripts `package.json` defines.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-11-21

- Underspecified: the smoke test named no module to import through `@/`, so the alias mutation check had nothing real to fail on.
- Changed: Scope adds a new fixture component under `src/` beside the test (no app route uses it, no `@/app/**` import), and the smoke-test criterion names it and is tagged `(respec 1)`; the Invariants field now names the two `src/**` entries.
- Still stands: all other Scope (dependencies, config, script, README) and criteria are unchanged; no branch work existed yet.
