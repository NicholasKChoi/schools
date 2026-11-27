# SCH-034 ticket report 1

Ticket: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-034-context-component-model-host-actions.md

Title: CONTEXT.md Component model: list the host-action service functions and routes. Type Docs, component web-app, Milestone none, Risk standard, about 10 lines, no dependencies, On merge none.

Summary: the only doc touched is `$FACTORY_DIR/CONTEXT.md` `## Component model`. Three edits:
- The HTTP API bullet adds the `remove`, `skip` and `end` routes.
- The Game service bullet (`src/lib/game/service.ts`) adds `removePlayer` (service.ts:502), `skipPrompt` (540) and `endGameEarly` (577).
- The Pages bullet names `src/components/room/host-controls.tsx`, `review-controls.tsx`, `summary-view.tsx` and `src/components/how-to-play.tsx`, all present at `origin/main`.

Criteria cover route and function completeness against the base, existing paths, and `## Key surfaces` left unchanged.

Search: there is no project-level CONTEXT.md. README.md and AGENTS.md at origin/main name none of these functions or routes. `docs/` does not exist.

Diagrams: none (one-line statement).

Open questions: none. Overlap with other tickets: none (no open rows in TASK-GRAPH.md).

Lint: `ticket-lint.py --spec` exits 0. It first demanded all four invariants because the route and service paths appear in Scope, so the Invariants field lists all four even though no code changes.

No scratch checkout was created.
