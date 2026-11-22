# SCH-004 spec gate (report 4)

Verdict: READY

ticket-lint (graph, spec repo, origin/main): no errors, no warnings.

## Gaps

None. The one gap in report 2 (the shared-module rule checked only by a reviewer reading the diff) is closed. Scope now adds an `eslint.config.mjs` entry for the five shared files. The criterion requires `npm run lint` to pass and a recorded mutation check for each of the three cases (`server-only` import, `node:` import, `"use client"` directive). It also requires that a `server-only` import elsewhere under `src/` does not fail lint.

## Checked

- Grounded scope: at origin/main, `eslint.config.mjs` has `globalIgnores` and a `defineConfig` array that accepts another entry. `vitest.config.mts` has both plugins and the jsdom default. `tsconfig.json` has `exclude: ["node_modules"]`. `src/components/harness-fixture.test.tsx` exists. `zod` 4.6.7 is in the lockfile as a transitive dependency, and the `server-only` package is absent from it, matching the ticket.
- ESLint approach is feasible. `no-restricted-imports` accepts a path and a pattern, and `no-restricted-syntax` can target `ExpressionStatement[directive='use client']`. Listing files rather than a `src/lib/game/**` glob keeps later server-only modules unaffected.
- Testable criteria: tables use the `limits.ts` constants and design samples. No criterion pins a match count or a stale list. The `.claude/` collection check is a one-time observable command outcome. The Existing tests line is now a rule.
- Contracts, dependencies, size (about 220 LOC), diagrams, decisions, On merge format, risk `standard`, docs, input validation (zod added, `schemaLibrary` set on merge) and unverified assumptions (`none`, since the alias and zod behaviour are exercised by real tests) are unchanged from report 2 and still hold.
- No rule exceptions are added. No overlap with another open ticket (SCH-003 edits only the scripts block).

## Notes

- Vitest is not installed in the main checkout, so I did not run `vitest list` to confirm its default excludes. The ticket's instruction to keep the defaults is correct either way.
- PROJECT.md Open questions still carries a stale timer TODO that the design has settled. This is manager housekeeping, not a ticket gap.
