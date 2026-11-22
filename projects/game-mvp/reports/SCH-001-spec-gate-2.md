# SCH-001 spec-gate report 2

Verdict: NEEDS_SPEC (one small gap; everything else checks out)

Lint: ticket-lint.py printed no errors or warnings.

## Gaps

1. Scope / Acceptance criterion 2 - the smoke test names no module to import through `@/` and no component to render. At origin/main `src/` holds only `app/layout.tsx`, `app/page.tsx`, `app/globals.css` and `app/favicon.ico`. The only importable component is the starter `Home` page (uses `next/image`), and the ticket forbids asserting on its copy because a backlog item replaces it. The alias-removed mutation can fail only if the test imports a real module under `src/` through `@/`. An implementer must therefore guess between (a) importing the starter page, which couples the harness to code about to be replaced and may break once the page is replaced, (b) adding a throwaway production component, or (c) adding a test-only fixture. Proposed fix: state that the smoke test imports a small fixture component that lives next to the test under `src/` (for example `src/test/` or beside the test file), is imported as `@/...`, is referenced by no app route, and is rendered with Testing Library, asserting on text the fixture itself defines. Add that this fixture file is new. Optionally state that the test must not import `@/app/**`.

## Checked and fine

- Grounded scope: `package.json`, `package-lock.json`, `README.md` (Development lists only `npm install` and `npm run dev`), `tsconfig.json` (`paths` `@/*` -> `./src/*`, `**/*.mts` already included) all exist; `vitest.config.mts` is new. The Next guide at `node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md` exists and its npm install line matches the ticket's dependency list. The guide's `"test": "vitest"` does watch, as the ticket says.
- Existing tests: none exist at base, so the Chore claim holds. There is no pinned script list.
- Unverified assumptions are listed and cover the happy path. Zero-files non-zero exit is true of `vitest run` by default.
- Dependencies: none. SCH-003 depends on this ticket and edits the same script block, and the ticket keeps to one script. SCH-002 is unaffected. No throwaway overlap.
- Risk standard is right: no `strongModelTriggers` hit and `criticalPaths` is empty. Invariants none is right, since no path is touched under `src/app/**`. Inputs: no trust-boundary input.
- On merge `REPO.md commands.unit: npm test` is a valid single item. Docs: README is in Scope. No exception clauses are added. No diagram triggers fire.

## Notes

- The `npm ci` criterion is good, since `package-lock.json` is committed. The implementer needs a writable npm cache in the sandbox (the ticket agent used a temp cache).
- Consider a line in the README or test config noting that async Server Components are not unit-testable here, as the ticket Context already says. Optional.
