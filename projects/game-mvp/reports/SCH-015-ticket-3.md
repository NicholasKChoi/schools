# SCH-015 ticket author (report 3, re-spec 1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-015-http-api-route-handlers.md

## Summary

SCH-015 "Add the HTTP API route handlers and getGameDeps" (web-app, M1, Risk high, about 150 business-logic LOC, Depends on SCH-013 and SCH-009). I re-specced it from spec-gate report 2 (NEEDS_SPEC):

- Gap 1 (RouteContext needs generated types): I took option (a). Scope now has each `[roomId]` handler type its context inline as `{ params: Promise<{ roomId: string }> }`, the form the Next `route` file-convention reference shows. It says why `RouteContext` is not used: `.next/types` is gitignored, and `REPO.md` `commands.lint` has no codegen step. A local type alias next to the handlers is allowed. The third Unverified assumption (the generated `RouteContext` type) is removed. REPO.md is unchanged and On merge stays `none`.
- Gap 2 (the build "proves" claim had no observable outcome): I split the first criterion in two (respec 1). The first now requires `npm run lint && npx tsc --noEmit` to pass in a checkout with no `.next` directory, which fails if a handler depends on a generated type. It also keeps `npm run build` with no store env set, and `npm test`. A new criterion requires the build route table to mark `/api/rooms/[roomId]/state` as `ƒ` (dynamic, rendered on demand), and the implementer quotes that line in its report. That legend is in `node_modules/next/dist/docs/01-app/02-guides/building.md`, which says request-dependent Route Handlers use `ƒ`. The first Unverified assumption now says the route table shows how the route was classified.
- Note folded in: the secrecy criterion (respec 1) now says that in `ended`, "current round" means the last round, which the design keeps in the view (design/M1.md RoomView).
- The note that the title differs from TASK-GRAPH does not change what the implementer does, so I left it out.

I appended a `## Re-spec 1 - 2026-11-22` section. It has three bullets. No branch work exists yet.

## Diagrams

The existing Mermaid flowchart of the handler path is unchanged.

## Lint

`ticket-lint.py --graph ... --spec <code repo> origin/main <ticket>` printed no errors or warnings. It is a `high` ticket, so spec-gate runs and I skipped the self-check.

## Open questions

none

## Overlap

none
