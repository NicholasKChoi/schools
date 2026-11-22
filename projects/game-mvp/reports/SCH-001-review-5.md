# SCH-001 review (5)

Branch `sch-001-vitest-test-runner`, tip `7e1a131b3027e69037b4206a2c0bd6b8d43d2319`, base `origin/main` (d3731c5). Full review (not delta). Type: Chore.

## Verdict: APPROVE

## Blocking findings

None.

## Spec gaps

None.

## vitest@^4 pin deviation: justified

- `npm view vitest@latest` shows 5.1.1 with peer `@types/node: ^22.0.0 || >=24.0.0`; the repo pins `@types/node ^20` (installed 20.19.43), so `vitest@5` would ERESOLVE.
- The installed 4.1.12 has peer `@types/node: ^20.0.0 || ^22.0.0 || >=24.0.0`, and its `vite` peer (`^6 || ^7 || ^8`) is satisfied by the installed vite 8.3.8.
- The ticket names no vitest version. Bumping `@types/node` would change an existing dependency the ticket does not ask for. Pinning the major is the smaller change and stays in scope.
- Lockfile check (my script, comparing `packages` in `origin/main:package-lock.json` with the branch): 433 to 542 entries, 109 added, **0 existing package versions changed, 0 removed**, shared-key order unchanged. The root `devDependencies` differ only by the six added packages. The large diff is flag and metadata churn, not version drift.

## Acceptance criteria

1. `npm test` runs once, exits 0 on pass, non-zero on failure, and does not watch. **Pass.** The script is `vitest run`. I ran `npm test`: 1 file, 1 test passed, exit 0, process exited on its own. The implementer recorded exit 1 with a deliberately failing test. I also checked that `vitest run` with no matching file exits 1, which confirms the Scope's zero-test-files premise.
2. (respec 1) The fixture is imported through `@/`, rendered with Testing Library, and asserts on the fixture's text, with no `@/app/**` import, and the mutation checks fail. **Pass.** `src/components/harness-fixture.test.tsx:3` imports `@/components/harness-fixture`, and `:7` asserts `"Test harness fixture"`, the text the fixture defines at `harness-fixture.tsx:2`. Nothing is imported from `@/app`. The implementer's mutation record covers removing `tsconfigPaths()` ("Failed to resolve import"), removing `environment: "jsdom"` (`document is not defined`), and changing the fixture text (getByText fails). Each break was reset and the task-checkout hash matched before and after. The test can fail for a real reason, and its name ("through the @/ alias in jsdom") claims exactly the two cases the mutations break.
3. A deliberately failing test makes `npm test` exit non-zero. **Pass**, on the implementer's record (`zz-fail.test.tsx`, exit 1, file removed and not committed; the branch diff confirms it is absent).
4. Lint, tsc, build, and `npm ci` pass. **Pass.** In the review scratch: `npm ci` added 437 packages, `npm run lint` exited 0, and `npm run build` exited 0 (with Google Fonts hosts allowed). `npx tsc --noEmit` failed before route types existed with `src/app/layout.tsx(20,50) TS2304 LayoutProps`, which is pre-existing and unrelated to this diff because `LayoutProps` is generated into `.next/types`. After `npx next typegen` it exits 0, and its scope includes `vitest.config.mts` and both new `.tsx` files.
5. The README tells a reader how to run the tests and nothing contradicts `package.json`. **Pass.** The new sentence "Run the unit tests with `npm test`. It runs the suite once and exits, rather than watching for changes." matches the `vitest run` script. The README's existing `npm install` and `npm run dev` lines still match the scripts.
6. No INVARIANTS.md regressions. **Pass** (see below).

## Invariants touched

- **No answer shown before the reveal** (`src/components/**`): holds. The fixture renders static text and no route uses it.
- **One server-side matching function** (`src/**`): holds. The diff has no comparison logic.
- **Prompts stay hidden until played** (`src/**`): holds. The diff has no prompt data.
- **Room password gates the room**: not touched (no route, action, or `src/lib` change).

## Contract and Chore checks

- **No owner-visible behavior change:** `HarnessFixture` is imported only by its test, and the build's route table is unchanged (`/` and `/_not-found`). No pre-existing tests exist, so no assertion changed.
- **Matches the Next guide:** `vitest.config.mts` is identical to the guide's TypeScript manual setup (`node_modules/next/dist/docs/01-app/02-guides/testing/vitest.md:65-76`). The dependency list matches the guide's line 44.
- **Scope:** only the `test` script was added. There is no `typecheck` script, no CI, no e2e tooling, no coverage, and no REPO.md edit.
- **Checklist and context:** CONTEXT.md Key surfaces is empty, and no open question is answered with a constant. The naming is intent-based (`HarnessFixture`).
- **Shipped-artifact hygiene:** the commit message, test name, and README contain no ticket ids or factory pointers.
- **Doc claims:** the implementer's single README claim is true against `package.json`, and the diff adds no other doc or comment sentences.

## Linter

`npm run lint`: exit 0, no issues. `npx tsc --noEmit`: exit 0 once route types exist (pre-existing dependency described above).

## Bot reconciliation

REPO.md has no `reviewBot` block. Skipped.

## Conventions

- `exemplars` is empty and there are no prior tests or components to compare against; `src/components/` is new. The new files follow `src/app/page.tsx` and `layout.tsx` style: double quotes, semicolons, named function components.
- The imports use the `@/*` alias, as the REPO.md convention requires.
- Nothing hits the trust-boundary input-validation rule or the test-table rule (there is one test).

## Review checklist (REPO.md)

- **Every diff:** no Next.js API use, no `"use client"` file, no request-data reads. N/A.
- **Shared code** (`src/components/**` touched): its one item covers `next.config.ts`, which is unchanged. N/A.
- **App UI:** not touched.

## UI inspection

Not run. The diff changes no UI that renders in a browser: the fixture is mounted by no route.

## Non-blocking notes

1. **Test discovery reaches into factory checkouts in the owner's main checkout.** Vitest's default include is `**/*.{test,spec}.?(c|m)[jt]s?(x)` and its default exclude is only `**/node_modules/**, **/.git/**`. In the owner's main checkout, `.claude/code-factory/worktrees/*/` holds full clones; it is git-excluded via `.git/info/exclude` but still on disk. I reproduced it in the scratch: a copy of the test placed at `.claude/code-factory/worktrees/other/src/dup.test.tsx` was listed by `vitest list` next to the real test. So `npm test` run by the owner at `/home/choin/git/schools` would also run every in-progress branch's tests. Fresh clones and CI are unaffected, which is why this is not blocking. `tsconfig.json` `include: **/*.ts(x)` and ESLint flat config already reach the same directory, so the problem predates this diff for lint and tsc. Suggested follow-up for BACKLOG: exclude `.claude/**` in the vitest `test.exclude` (spread `configDefaults.exclude`), the tsconfig `exclude`, and the eslint `globalIgnores`.
2. **Testing Library auto-cleanup is not active between tests** because `globals` is not enabled and no setup file calls `cleanup`. This is harmless with one test. The first file with two or more renders will see DOM from earlier tests unless it adds `afterEach(cleanup)` or a setup file. This matches the Next guide, so it is not a finding.
3. Vitest 4.1.12 warns that `vite-tsconfig-paths` is redundant (`resolve.tsconfigPaths: true`), and `npm ci` warns `tsconfck@3.1.6` (a dependency of that plugin) is deprecated. The plugin was kept because the ticket and guide name it. Dropping it is a later cleanup.
4. `npx tsc --noEmit` (part of `commands.lint`) fails on a clean clone until `next typegen` or `next build` generates `.next/types`. This is pre-existing and was already noted by the implementer.

## Coverage

- **Reviewed:** `README.md`, `package.json`, `package-lock.json` (by structured comparison, not line by line), `vitest.config.mts`, `src/components/harness-fixture.tsx`, and `src/components/harness-fixture.test.tsx`.
- **Ran in the review scratch:** `npm ci`, `npm run lint`, `npx tsc --noEmit` (before and after `next typegen`), `npm test`, `vitest run` with no matching file, `vitest list` (discovery check, temporary file removed afterwards), and `npm run build`.
- **Not re-run:** the deliberately failing test and the mutation checks; these rely on the implementer's record.
- **Not applicable:** LSP (not available) and UI inspection (no rendered UI changed).
