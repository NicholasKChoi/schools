# SCH-039 ticket report

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-039-playwright-acceptance-harness.md

Summary: Chore, web-app, Milestone none, Priority medium, Risk standard (new devDependency, config and scripts; no criticalPaths, no src change). About 70 lines, no business logic. No dependencies. It adds `@playwright/test`, a root `playwright.config.ts` (Chromium, `webServer` on the existing `dev` script with the store env blanked so the in-memory store is used), and one spec that POSTs `/api/rooms`, opens `/r/<id>` at 375x667, and asserts the join form shows (not "Room not found") with no horizontal overflow. The README documents the browser install (with the CI system-dependency variant) and the run command; the `ci` workflow is left unchanged. Criteria cover a real run, a spec that can fail, the viewport, the store isolation, Vitest not collecting the spec, lint/typecheck/build, and the README. On merge lists REPO.md `commands.acceptance`, `commands.acceptanceSetup`, and `acceptanceHarness`.

Found while exploring: Vitest's default include matches `*.spec.ts`, so the new spec would load under jsdom unless `vitest.config.mts` excludes the spec directory. This is in Scope as a required change.

Diagrams: none (single-component, one-line sentence).
Open questions: none.
Overlap with existing tickets: none.
Lint: ticket-lint with `--spec` exits 0 after listing three store-adjacent invariants in `Invariants`. The Check-criteria-you-can-run step has nothing to run, since no criterion names a search or mutation command. The `low` self-check does not apply.
Unverified: the dev-server in-memory store sharing, and the Chromium download. Both are listed in the ticket.
No scratch checkout was made.
