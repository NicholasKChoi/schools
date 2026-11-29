# SCH-051 ticket report (3) - Re-spec 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-051-pack-format-and-unlock-endpoint.md

## Summary

"Add the prompt pack format, the password-gated POST /api/packs, and the pack validation test" (web-app, M4.2, Feature, risk high, ~90 business-logic LOC, no dependencies). Re-specced against origin/main to fold in all 4 spec gaps from reports/SCH-051-spec-gate-2.md:

1. `[mechanical]` errors.test.ts: Scope now lists `src/lib/game/errors.test.ts`, which gets `packs_unavailable: 503` in `designStatus`. The "Existing tests" paragraph names it as the one test that pins the whole error-code set and states the rule for the rest. The lint/typecheck/unit criterion names it. A re-search of the tests for `ErrorCode`, `ERROR_STATUS`, and sibling codes found no other set pin: the `api.test.ts`, `route.test.ts`, and `ClientErrorCode` component tables only index by code, and `ErrorBodySchema` derives its codes from `ERROR_STATUS`.
2. `[mechanical]` Dropped the code-search clause "no file under `src/lib/packs/` ... holds pack prompt content". The test that runs the route on the real list and gets `packs: []` stays.
3. Secrecy hotspot: Scope adds a pack-import boundary check in `server-only-boundary.test.ts`. It is a pure function over `[file, source]` pairs, table-tested like `clientImportersOfServerOnly` and run on the source tree. It flags any file outside `src/lib/packs/` and `src/app/api/packs/` that imports `src/lib/packs/index` or `src/lib/packs/unlock`, client or server. A new criterion names its cases (alias, relative path, type-only import, re-export, and the allowed importers not flagged) and the breaks it must catch: the check narrowed to `"use client"` files, and `schemas.ts` importing `PROMPT_PACKS`. Allowed importers are taken from design/M4.md's consumer table: `PROMPT_PACKS` is used by `getPacksDeps` and `packs.test.ts`, and `unlockPacks` by the route. The later pack, picker, and form tickets import only `types` or live under `src/lib/packs/`. The INVARIANTS criterion now points at this test rather than at reviewer reading.
4. `[mechanical]` Replaced the "typecheck and `npm run build` pass" proof for `types.ts`/`schemas.ts` with a test in `server-only-boundary.test.ts`. It fails when `types.ts` gains a `server-only` import, a `node:*` import, or an import of a `SERVER_ONLY_MODULES` module, or when `schemas.ts` imports any `src/lib/packs/*` module other than `types`. I found the same defect at a second site and fixed it there too: the `SERVER_ONLY_MODULES` criterion said "a client-side file that imports `types.ts` passes the build", which can never fail in this ticket. I removed that sentence; the new test covers it.

Changed criteria are tagged `(respec 1)`. I appended `## Re-spec 1 - 2026-11-28`.

Diagrams: the existing component flowchart is unchanged (the change crosses client, route, and server modules; it has no state machine).

Open questions: none. Overlap with other tickets: none found. SCH-053/054 add pack modules under `src/lib/packs/`, which the boundary allows. SCH-055 imports only `types`.

Self-check: skipped, because the ticket is `high` (spec-gate runs it). The searches behind items 2, 11, and 17 were run as described above: tests for the error-code set, README for packs docs (unchanged, none stale), and no rule exception added.

`ticket-lint.py --spec` against origin/main exits 0 with no errors or warnings. The first run flagged three new paths on the boundary sub-bullets; I fixed them by marking the paths as new.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-051-pack-format-and-unlock-endpoint.md
risk: high
questions: 0
