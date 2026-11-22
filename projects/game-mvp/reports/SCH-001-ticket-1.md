# SCH-001 ticket report 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-001-add-vitest-unit-test-runner.md

Summary: "Add a Vitest unit test runner with an npm test script". Chore, web-app, Milestone none, Priority high, Risk standard (adds config and a package.json script), about 25 lines, no dependencies. Scope: Vitest, Testing Library, jsdom, the React plugin and vite-tsconfig-paths as dev dependencies, per the repo's Next guide (node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md). A `vitest.config.mts`. A `test` script that runs once and does not watch. One smoke test of the harness. A README Development note. Criteria cover run-once exit codes, the smoke test with mutation checks (alias plugin removed, jsdom removed), a deliberate failing test, lint/tsc/build/`npm ci`, and the README.

On merge: `REPO.md commands.unit: npm test`.

Findings from exploring:
- The Next guide's bare `vitest` script watches. The ticket requires a run-once script so `commands.unit` and CI do not hang.
- Vitest exits non-zero with zero test files, so one smoke test is required. It must not assert on the starter page, which a backlog item replaces.
- The guide says Vitest cannot render async Server Components. The ticket notes that those need end-to-end tests.
- SCH-002 (CI) uses `npm run test --if-present`, so it works whichever of the two merges first.
- SCH-003 edits package.json after this ticket. Scope adds only the `test` script to limit conflicts.

Diagrams: none (single-component, no diagram required).
Open questions: none.
Overlap: none with SCH-002. package.json is shared with the upcoming SCH-003, which is ordered after this ticket.
Lint: ticket-lint.py printed no errors or warnings.
Environment notes: I made scratch checkout ticket-SCH-001 and ran `npm ci` with a temp npm cache, because ~/.npm is read-only in the sandbox. I removed the checkout afterward. I ran no unit tests (no runner exists).
