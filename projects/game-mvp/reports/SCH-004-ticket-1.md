# SCH-004 ticket author report 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-004-add-game-foundations.md
Base read: origin/main ebfea87 (scratch checkout `ticket-SCH-004`, `npm ci` with a local cache because ~/.npm is read-only in the sandbox).

## Summary

"SCH-004: Add game foundations: shared types, limits, request schemas, errors, and auth header" (Feature, M1, web-app, Risk standard, ~210 LOC business logic, Depends on SCH-001 (integrated)). Adds `zod` 4 as a direct dependency; new shared modules `src/lib/game/{types,limits,schemas,errors,auth-header}.ts` with the design's exact export names (including `normalizeName` in `schemas.ts`, and `errorResponse` setting `Cache-Control: no-store` per the design's "all responses" rule); Vitest `server-only` alias to `src/test/server-only-stub.ts` with `jsdom` kept as default. Folds in the BACKLOG follow-up to exclude `.claude/**` from Vitest collection, `tsconfig.json` `exclude`, and ESLint `globalIgnores` (On merge deletes that BACKLOG item; also sets `REPO.md schemaLibrary: zod`). Criteria: dependency + `npm ci`; exports/typecheck/lint/build; schema accept/reject table (bounds from limits at and past the limit, trim-before-measure, strip unknown keys, advance union); `normalizeName` table; `parseAuthHeader` table + round trip; `errorResponse` mapping table; server-only alias test with mutation check; `.claude/` exclusion check; shared modules import no server-only/node code. Covers M1.1-M1.4 at the contract level only.

## Checks run

- `import "server-only"` in a node-env test fails to resolve at the base (verified in scratch), so the alias mutation criterion can fail.
- `npx vitest list --filesOnly` at the base lists a test placed under `.claude/` (verified, then removed), so the exclusion criterion discriminates.
- zod 4.6.7 `z.object` strips unknown keys by default (`node_modules/zod/v4/classic/schemas.d.ts`); `server-only` is aliased by Next's compiler (`next/dist/build/create-compiler-aliases.js`) and the Next guide says no package install is needed.
- ticket-lint with `--graph` and `--spec origin/main`: clean (after adding "No answer shown before the reveal" to Invariants, which the unchanged harness test path in Scope triggered).

## Risk

Standard confirmed against PROJECT.md strongModelTriggers: new contracts the design specifies with exact names (not a change to an existing contract), no control loop or state machine, no concurrency, ~210 LOC (< 250), and no guarded behavior changes because nothing calls the new modules yet. `criticalPaths` is empty.

## Diagrams

None (single component, outside the core control loop).

## Open questions

none. One interpretation recorded in Scope rather than asked: the design's "trimmed 1..N" is read as "bound measured after trim and the parsed value is the trimmed string".

## Overlap

SCH-003 (ready) edits the `package.json` scripts block; this ticket edits the dependencies block. Textual rebase only, no dependency set. No other ticket deletes or replaces anything this one adds.

## Lint/spec-gate self-check

Skipped (Risk standard: spec-gate runs).

## Cleanup

Scratch checkout `ticket-SCH-004` removed after this report (see handback for result).
