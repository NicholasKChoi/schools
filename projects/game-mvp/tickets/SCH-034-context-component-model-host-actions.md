# SCH-034: CONTEXT.md Component model: list the host-action service functions and routes

- **Type**: Docs
- **Component**: web-app
- **Milestone**: none
- **Priority**: low
- **Risk**: standard
- **Invariants**: No answer shown before the reveal; One server-side matching function; Room password gates the room; Prompts stay hidden until played
- **Unverified assumptions**: none
- **LOC estimate**: 10 (two bullets and one more bullet edited in CONTEXT.md; no code)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md docs item "CONTEXT.md Component model lists only part of the service functions and routes", discovery report discovery/docs-2026-11-26-1.md

## Context

`$FACTORY_DIR/CONTEXT.md` (`## Component model`) lists the game service as `createRoom`, `joinRoom`, `getRoomView`, `submitAnswer`, `advanceRoom`, `reviewRound`, and the HTTP routes as `{join,state,answer,advance,review}`. At `origin/main`, `src/lib/game/service.ts` also exports `removePlayer`, `skipPrompt`, and `endGameEarly`, and the `remove`, `skip`, and `end` route handlers exist under the room's API directory; the same file's `## Key surfaces` already names those routes, so the two sections disagree.

## Scope

Docs touched: only `$FACTORY_DIR/CONTEXT.md` (the state-dir, repo-wide context file). The repo-level and project-level docs were searched: there is no project-level CONTEXT.md; `README.md`, `AGENTS.md`, and `docs/` (absent) at `origin/main` name none of these functions or routes, so nothing else is untrue.

- `## Component model`, "HTTP API" bullet: the route set (join, state, answer, advance, review) omits the `remove`, `skip`, and `end` routes, whose handlers are `route.ts` files in sibling directories of the others. Make the bullet cover every route directory under `src/app/api/rooms/[roomId]/`.
- `## Component model`, "Game service" bullet (`src/lib/game/service.ts`): the function list omits `removePlayer`, `skipPrompt`, and `endGameEarly`. Make it cover every function `service.ts` exports (the six listed plus those three).
- `## Component model`, "Pages" bullet: it covers the room UI only as `src/components/room/*`. Name, as the room page's host-action and end-of-game views, `src/components/room/host-controls.tsx` (host remove, skip, end), `src/components/room/review-controls.tsx` (host reveal review), and `src/components/room/summary-view.tsx` (ended screen), and `src/components/how-to-play.tsx` (explainer on the home and room pages). Each file named exists at `origin/main`.
- Leave `## Key surfaces` as it is; it already matches the code.

**Out of scope:** any code change; the `## Key surfaces` and `## Design docs` sections; README.md; listing every file under `src/components/room/`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `$FACTORY_DIR/CONTEXT.md` `## Component model` names the `remove`, `skip`, and `end` routes alongside the other `src/app/api/rooms/[roomId]/` routes, and every route directory under that path at the base is named there.
- [ ] The same section's Game service bullet names `removePlayer`, `skipPrompt`, and `endGameEarly`, and every function exported by `src/lib/game/service.ts` at the base is named there.
- [ ] Every source path the section names exists at `origin/main` (checked with `git ls-tree`).
- [ ] `## Key surfaces` is unchanged, and no statement in `## Component model` contradicts it.
- [ ] No INVARIANTS.md regressions

## Open questions

none
