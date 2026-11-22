# Backlog

- Build an acceptance harness (e.g. Playwright with `webServer: npm run build && npm run start -- --port {port}`, specs under `e2e/`) and set `commands.acceptance` / `acceptanceHarness` in REPO.md. Evidence: no Playwright/Cypress/test deps in package.json, no test files in `git ls-files`; the acceptance gate reports SKIPPED on every ticket until this exists.
- Add a unit test runner (e.g. Vitest + Testing Library) with an `npm test` script, then set `commands.unit`. Evidence: package.json scripts are only dev/build/start/lint; implementers have nothing to validate with.
- Add GitHub Actions CI running `npm ci && npm run lint && npx tsc --noEmit && npm run build` (plus tests once they exist). Evidence: no `.github/workflows/`; with `autoMerge.requireChecks: true` no PR can auto-merge, and the babysitter has nothing to watch.
- Add a `typecheck` script (`tsc --noEmit`) to package.json so lint gates and CI call one named command. Evidence: type checking today only happens inside `next build`.
- (milestone) Replace placeholder metadata and the starter home page: `src/app/layout.tsx` metadata title is still "Create Next App" and `src/app/page.tsx` is the unmodified template, while README.md describes the drinking game. Recommended: standalone chore, Priority: low. Source: discovery standalone 2026-11-21, standard. Report: discovery/standalone-2026-11-21-1.md
