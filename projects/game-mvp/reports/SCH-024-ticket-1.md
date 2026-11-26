# SCH-024 ticket report

No ticket file written. The item is not a code-repo Docs ticket.

## Why

- Every stale statement in the item sits in factory state files: `CONTEXT.md` (Component model, Key surfaces, Design docs table) and `REPO.md` (App UI, "Design doc: none yet"). Both live in `/home/choin/git/schools/.claude/code-factory`, branch `code-factory-state`. A docs branch off `main` cannot contain them.
- Code-repo docs checked: only `README.md` and `AGENTS.md` are tracked markdown. `README.md` has a "Room store" section that already matches the env vars in the item (`KV_REST_API_URL`, `KV_REST_API_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) and the in-memory fallback. It makes no "no routes or UI" claim. `AGENTS.md` is the Next.js notice only. Nothing in the code repo is stale, so there is nothing to scope.

## Recommendation for the manager

Apply as a direct state-dir edit (a chore commit on `code-factory-state`), not a ticket and not a PR:

1. `CONTEXT.md` Component model (line ~9): remove "no routes or UI yet". Describe the current surfaces: `src/app/api/rooms/**` (`route.ts`, `[roomId]/{join,state,answer,advance}`), `src/app/r/[roomId]/page.tsx`, `src/lib/store/*` (RoomStore seam, env `KV_REST_API_URL`/`KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`), `src/lib/client/*`, `src/lib/game/service.ts`.
2. `CONTEXT.md` Key surfaces: the same correction (it says no session layer or data store).
3. `CONTEXT.md` Design docs table (line ~38): add a row for `projects/game-mvp/design/M1.md`.
4. `REPO.md` App UI (line ~102): replace "Design doc: none yet." with a pointer to `projects/game-mvp/design/M1.md`.

Risk if it ever were ticketed: n/a. CONTEXT.md is not a code-repo doc, and no code-repo doc is stale.

Not run: ticket-lint, scratch checkouts (no ticket written). Only line numbers from grep were used to locate the text; I did not read the full `CONTEXT.md` Key surfaces section.
