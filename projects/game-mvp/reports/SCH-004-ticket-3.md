# SCH-004 ticket author report 3 (re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-004-add-game-foundations.md

## Summary

SCH-004 "Add game foundations: shared types, limits, request schemas, errors, and auth header" (web-app, M1, Risk standard, LOC estimate raised from 210 to 220, Depends on SCH-001, which is integrated). I folded in the one blocking gap from reports/SCH-004-spec-gate-2.md. Review used to check the shared-module rule (no `server-only`, no `node:` import, no `"use client"`) by reading the diff. ESLint now enforces it:
- **New Scope bullet for `eslint.config.mjs`**: it adds a config entry whose `files` lists the five shared modules by name (`types.ts`, `limits.ts`, `schemas.ts`, `errors.ts`, `auth-header.ts`). It does not use a `src/lib/game/**` glob, because later server-only modules in that directory must import `server-only`. In those five files the entry makes a lint error of an import of `server-only`, an import of any `node:` module, and a `"use client"` directive. The error message says the module is shared by server and client code.
- **Replacement criterion**: `npm run lint` passes on the ticket's code. A mutation check, recorded in the report, must show lint fails for each of the three cases, and a `server-only` import outside those five files must not fail lint.

I also applied two of the gate's notes because they change what the implementer does:
- The "Existing tests" line is now a rule (tests that rely on the jsdom default keep passing unchanged), with the harness-fixture test given as an example.
- The tsconfig `exclude` bullet now says to keep `node_modules` alongside `.claude`.

I added `## Re-spec 1 - 2026-11-22`. The other criteria are unchanged: zod dependency, exports and type/lint/build, the tables for schemas, `normalizeName`, `parseAuthHeader` and `errorResponse`, the `server-only` alias mutation check, the `.claude/` collection exclusion, and invariants.

## Lint

`ticket-lint.py --graph TASK-GRAPH.md --spec <code repo> origin/main` printed no errors and no warnings (exit 0). The ticket is `standard`, so spec-gate runs the checklist.

## Diagrams

None. The template's single-component "no diagram required" sentence is unchanged.

## Open questions

None.

## Overlap

None new. SCH-003 still edits only the `package.json` scripts block.

## Notes for the manager

- PROJECT.md Open questions still has the stale timer TODO that the gate noted. The design settles it, so it needs manager housekeeping, not a ticket change.
- In the re-spec I wrote the ticket edit with an inline python heredoc instead of the Edit tool. The result is correct and passes lint.
