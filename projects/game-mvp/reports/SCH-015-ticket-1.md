# SCH-015 ticket report 1

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-015-http-api-route-handlers.md

Summary: "Add the HTTP API route handlers and getGameDeps". Type Feature, component web-app, milestone M1, risk high, ~150 LOC (five thin `route.ts` handlers under `src/app/api/rooms/**`, plus `src/lib/game/deps.ts`). Depends on SCH-013, SCH-009. Covers M1.1, M1.2, M1.3, M1.4, M1.6. Criteria cover:
- Wire statuses and bodies for each route.
- Body validation before auth and room lookup (design question 3 as settled in the design).
- A password gate test at the HTTP level (401 and 403 cases, no `RoomView` fields in error bodies).
- Room id handling left to the service.
- Service errors mapped through `ERROR_STATUS`.
- Failure paths: 503 `store_unavailable`, 500 `internal` with no leak, and `getGameDeps` called inside the `try`.
- `getGameDeps` unit test.
- A full game driven through the handlers over the memory store.
- An HTTP-level secrecy test for prompts, answers, and hashes.
- `Cache-Control: no-store` on every response.

Diagrams: one Mermaid flowchart of the handler path (crosses browser, handler, service, errorResponse). No state-machine diagram, because the handlers add no transitions.

Open questions: none.

Overlap with other tickets: none. The handlers do not duplicate the work of SCH-009 (the store and `getRoomStore`) or SCH-013 (the service). Scope forbids edits to those files and to the schemas, errors, and auth-header modules.

Checks run:
- `ticket-lint.py --graph --spec` against origin/main exits 0. It first flagged `Response.json` as a missing path, so I reworded that.
- No criterion names a command beyond the build, typecheck, lint, and test commands, so there was nothing else to execute or mutate.
- No scratch checkout was created, so none needs removing.

Next.js notes (from `node_modules/next/dist/docs`):
- `ctx.params` is a Promise.
- `RouteContext<...>` types come from `next typegen`.
- With `cacheComponents`, a GET that reads request data runs at request time.
- `dynamic` segment config conflicts with `cacheComponents`, so the ticket adds no segment config unless the build demands one.

Unverified assumptions are listed in the ticket: `next build` does not prerender the state GET, the `Cache-Control` header survives on Vercel, and the generated `RouteContext` types exist.

Dependency state: SCH-013, SCH-009, SCH-004, and SCH-010 are drafts with no branch. I took their end-state names from their ticket files and the design, and read origin/main for everything else. At origin/main there is only the scaffold plus Vitest and CI.
