# SCH-004 spec gate (report 2)

Verdict: NEEDS_SPEC (one small gap; everything else checked out)

ticket-lint (graph, spec repo, origin/main): no errors, no warnings.

## Gaps

1. Acceptance criteria, "No module this ticket adds under `src/lib/game/` imports `server-only`, a `node:` module, or is marked `"use client"` (checked by review against the diff)" - this is a search over code, and only a reviewer reading the diff confirms it. A search is allowed only for doc and comment wording; code properties are proven by a test or the typecheck/lint. An implementer cannot tell whether a test is expected. Proposed fix: either drop the criterion (Scope already states the rule and the design Modules table says "shared") or make it automatic, for example an ESLint `no-restricted-imports` override in `eslint.config.mjs` for `src/lib/game/{types,limits,schemas,errors,auth-header}.ts` forbidding `server-only` and `node:*` (with `npm run lint` as the check, plus a mutation check that adding the import fails lint). A Vitest import test cannot catch it, because the `server-only` alias this ticket adds makes the import resolve silently.

## Checked and fine

- Grounded scope: base has `vitest.config.mts` (jsdom default, both plugins), `tsconfig.json` (`include` has `**/*.ts`, `exclude: ["node_modules"]`), `eslint.config.mjs` (`globalIgnores` present), `src/components/harness-fixture.test.tsx` (jsdom render). `zod` 4.6.7 is already in `package-lock.json` as a dev transitive dependency, so promoting it to a direct dependency matches the ticket. The BACKLOG item quoted in On merge exists verbatim.
- Contracts: the 15 type names, 16 error codes, limits values, schema rules, Name rule, and auth-header rules match design/M1.md. Names in Modules and Contracts agree.
- Testable criteria: tables are rule-based and use constants from `limits.ts`. Samples come from the design. The only existing test depends on the jsdom default, which is kept. The one-time `.claude/` collection check is an observable command outcome.
- Dependencies: SCH-001 is integrated. SCH-003 touches only the scripts block (no overlap). No other open ticket replaces this work.
- Risk `standard` is right: design-specified new contracts, 210 LOC under 250, no invariant-guarded behavior changed, `criticalPaths` empty.
- Input validation: nested schemas use zod, and `schemaLibrary` is set under On merge. On merge is well formed.
- Docs: README has no statement made untrue.
- No rule exceptions added. Unverified assumptions `none` is fine (zod and Vitest alias behaviour are exercised by real tests, not faked).

## Notes

- The Scope "Existing tests" line lists today's one test rather than a rule; harmless here since the change does not alter that test's dependencies, but a rule ("tests under `src/` that rely on the jsdom default keep passing unchanged") is sturdier.
- tsconfig `exclude` is overridden when set; the implementer must keep `node_modules` alongside `.claude`.
- PROJECT.md Open questions still carries a stale TODO ("timer length, and whether the host sets it per room") that the design has settled (`TIMER_OPTIONS`, `DEFAULT_TIMER_SECONDS`); manager housekeeping, not a ticket gap.
- The Vitest default-exclude claim (only `node_modules` and `.git`) could not be confirmed locally because Vitest is not installed in the main checkout; the ticket's instruction to keep the defaults is correct either way.
