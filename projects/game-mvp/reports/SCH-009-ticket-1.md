# SCH-009 ticket report (1)

File: /home/choin/git/schools/.claude/code-factory/projects/game-mvp/tickets/SCH-009-upstash-redis-store-and-env-store-selection.md

Summary: "Add the Upstash Redis room store and env-based store selection". Feature, web-app, M1, Risk high (concurrency and atomic scripts; guards the password invariant), Priority high, about 260 LOC business logic (`src/lib/store/redis.ts` ~200, `index.ts` ~60). Depends on SCH-006 (the `RoomStore` seam and `runRoomStoreContract`; SCH-004 contracts reached through it). Covers M1.6 (Redis store, key layout, env selection). Adds `@upstash/redis`. Criteria: type and build gates; contract suite wired and skipped without `KV_REST_API_URL` (report must say whether it ran against a real database); key layout with literal hash tags across every method; `swapRoom` bad-version plain `Error` with no client call; failure wrapping to `store_unavailable` including timeout at `STORE_TIMEOUT_MS`; `getRoomStore` env table (fallback names, half-configured pair, production no-env throws every call with one `console.error`, dev memory singleton on `globalThis`, no client at import); `server-only` placement; mutation list; README note.

Diagrams: one Mermaid flowchart of `getRoomStore()` selection.

Open questions: none.

Decisions I pinned that the design leaves implicit (for spec-gate to check):
- A URL without a token (or the reverse) counts as env absent, so production fails loudly with 503.
- Lookup is per variable (URL from `KV_REST_API_URL` else `UPSTASH_REDIS_REST_URL`; token likewise).
- `listPlayers` in Redis sorts by `joinedAt`, then `playerId` client-side, matching SCH-006's memory store (a hash has no insertion order).
- A swap with a bad `next.version` throws a plain `Error` before any Redis call.
- `getGameDeps()` stays with the route-handler ticket (plans/M1.md outline G), though the design's Criteria map row M1.6 lists `deps.ts`; `rules.endGame` and the ended view belong to other tickets.
- README gets a short env note (the ticket adds a doc section; no existing statement becomes untrue).
- `vercel env ls` name confirmation is a non-blocking step: if the integration is not installed yet, the fallback list stands and the report says so.

Verification I did: read `@upstash/redis` 1.41.0 (npm pack into scratch) type declarations: `retry?: false | {...}`, `signal?: AbortSignal | (() => AbortSignal)`, `automaticDeserialization`, `eval(script, keys, args)`, `fromEnv` falls back between the two env name pairs. Version is not pinned by me; the installed one decides. Auto JSON deserialization is a real hazard and is listed under Unverified assumptions. Everything about script atomicity and `PEXPIREAT` in the past rests on the real-database contract run, which cannot be done here (no database, integration not installed).

Overlap with other tickets: none. Does not touch SCH-006's files; a Redis-only contract gap would be a finding against SCH-006.

Lint: `ticket-lint.py --graph --spec` against origin/main printed no errors or warnings. Not a `low` ticket, so no spec-gate item list. No scratch checkout was made; the mutation criteria target code that does not exist yet.
