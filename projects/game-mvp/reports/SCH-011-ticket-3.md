# SCH-011 ticket re-spec (report 3)

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-011-create-room-home-page.md

## Summary

SCH-011, "Replace placeholder metadata and the starter home page with the create-room form" (web-app, M1.1, ~70 LOC business logic), re-spec'd from spec-gate report 2. Depends on SCH-004 and SCH-008. The criteria cover `parseAnswerLines`, the payload shape, form state and the prompt cap, inline validation and focus, the success ordering (`saveSession` before push), the failure and busy state (no second request), `initialPrompts`, metadata and starter removal, client-safe imports, and the gates. No diagram (single component, outside the core loop).

## Changes (Re-spec 1)

- Gap 1 (item 10): Risk changed from `standard` to `high`. Scope now says why: the result depends on the order of operations, which is a strongModelTriggers item. That covers validate before request, `saveSession` before `router.push`, and one create request in flight. Each already has its own criterion (2, 4, 5, 6), so item 16 is met.
- Gap 2 (item 2): the client-safe import criterion is rewritten and tagged `(respec 1)`. It now rests on `npm run build` passing with the home page importing the form, and on `parse-answer-lines.test.ts` running under `// @vitest-environment node` with no `server-only` stub or alias. The part saying the form reuses the shared schema, limits, and client wrappers is kept.
- Note folded in: Scope says that a test importing `src/app/layout.tsx` must `vi.mock("next/font/google")`. Verified: the base layout calls `Geist` and `Geist_Mono` at module load.
- Note folded in: Depends on now names `SCH-004, SCH-008`.
- Added `## Re-spec 1 - 2026-11-22`.

## Lint

ticket-lint (--graph, --spec, origin/main) prints one error:
`risk: Risk 'high' disagrees with the graph row ('standard')`.
It stands because only the manager writes TASK-GRAPH.md. **Manager action:** set the SCH-011 row's Risk to `high` and its Component to `web-app` (currently empty). If you want, also set its Depends on to `SCH-004,SCH-008` to match the ticket. No other errors or warnings.

Spec-gate self-check: skipped (ticket is `high`; spec-gate runs on it).

## Open questions

none

## Overlap

None. No other open ticket changes `page.tsx`, `layout.tsx`, or the form (spec-gate item 14).
